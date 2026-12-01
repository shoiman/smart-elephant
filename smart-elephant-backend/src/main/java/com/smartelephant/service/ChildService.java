package com.smartelephant.service;

import com.smartelephant.exception.ApiException;
import com.smartelephant.exception.ErrorCode;
import com.smartelephant.exception.ResourceNotFoundException;
import com.smartelephant.i18n.GameLanguage;
import com.smartelephant.model.dto.ChildProfileRequest;
import com.smartelephant.model.dto.ChildResponse;
import com.smartelephant.model.dto.ChildSettingsRequest;
import com.smartelephant.model.entity.Child;
import com.smartelephant.model.enums.AnswerLevel;
import com.smartelephant.model.enums.Avatar;
import com.smartelephant.repository.ChildRepository;
import com.smartelephant.repository.GameSessionRepository;
import com.smartelephant.repository.ParentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Child profiles of the logged-in parent: list, create, edit, delete (the form is behind ParentGate).
 * Reading a single child for the game goes through ChildAccess (owner check).
 * Logs contain only ids, never names (privacy).
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class ChildService {

    /** "Who is playing?" is designed for up to 6 children; also a protection from junk */
    static final int MAX_CHILDREN = 6;
    static final int MAX_NAME_LENGTH = 30;
    /** Same lower bound as the CHECK constraint on children.birth_year */
    static final int MIN_BIRTH_YEAR = 2000;

    private final ChildRepository childRepository;
    private final ParentRepository parentRepository;
    private final GameSessionRepository gameSessionRepository;
    private final Clock clock;

    /** The family's children, oldest first */
    @Transactional(readOnly = true)
    public List<ChildResponse> listChildren(long parentId) {
        return toResponses(childRepository.findByParentIdOrderByCreatedAtAsc(parentId));
    }

    /**
     * The profiles with their stars. The stars of all the children come from one grouped query,
     * not one query per child.
     */
    @Transactional(readOnly = true)
    public List<ChildResponse> toResponses(List<Child> children) {
        if (children.isEmpty()) {
            return List.of();
        }
        Map<Long, Long> starsByChild = gameSessionRepository
                .countCompletedByChildIds(children.stream().map(Child::getId).toList()).stream()
                .collect(Collectors.toMap(GameSessionRepository.ChildGameCount::getChildId,
                        GameSessionRepository.ChildGameCount::getGames, Long::sum, java.util.HashMap::new));
        return children.stream()
                .map(child -> toResponse(child, starsByChild.getOrDefault(child.getId(), 0L)))
                .toList();
    }

    /** One profile with its stars (one count query); for a whole family use {@link #toResponses} */
    @Transactional(readOnly = true)
    public ChildResponse toResponse(Child child) {
        return toResponse(child, gameSessionRepository.countCompletedGames(child.getId()));
    }

    /**
     * Creates a child profile. If this session has a guest, the guest becomes this child
     * and keeps its games and stars (registration in the middle of a guest game).
     *
     * @param guestChildId the session's guest, may be null
     */
    @Transactional
    public ChildResponse createChild(long parentId, Long guestChildId, ChildProfileRequest request) {
        Profile profile = validate(request);
        if (childRepository.countByParentId(parentId) >= MAX_CHILDREN) {
            throw new ApiException(ErrorCode.TOO_MANY_CHILDREN, "Family " + parentId + " has " + MAX_CHILDREN + " children");
        }
        ensureAvatarFree(parentId, profile.avatar(), null);

        Optional<Child> guest = Optional.ofNullable(guestChildId)
                .flatMap(childRepository::findById)
                .filter(Child::isGuest);
        Child child = guest.orElseGet(() -> Child.builder().build());
        child.setParent(parentRepository.getReferenceById(parentId));
        child.setGuest(false);
        apply(child, profile);

        Child saved = save(child);
        if (guest.isPresent()) {
            log.info("Guest became child profile: id={}, parent={}", saved.getId(), parentId);
        } else {
            log.info("Child profile created: id={}, parent={}", saved.getId(), parentId);
        }
        return toResponse(saved);
    }

    /**
     * Edits name, avatar and birth date; the language changes only when given.
     */
    @Transactional
    public ChildResponse updateChild(long parentId, long childId, ChildProfileRequest request) {
        Child child = findOwnChild(parentId, childId);
        Profile profile = validate(request);
        ensureAvatarFree(parentId, profile.avatar(), childId);
        apply(child, profile);
        log.info("Child profile updated: id={}", childId);
        return toResponse(save(child));
    }

    /**
     * Deletes the child for good: games, answers, progress and stickers go with it (ON DELETE CASCADE).
     */
    @Transactional
    public void deleteChild(long parentId, long childId) {
        childRepository.delete(findOwnChild(parentId, childId));
        log.info("Child profile deleted: id={}, parent={}", childId, parentId);
    }

    /**
     * Language and level picked on the main screen; each child keeps its own.
     * The caller has already checked access (ChildAccess): own child or the session's guest.
     */
    @Transactional
    public ChildResponse updateSettings(Child child, ChildSettingsRequest request) {
        if (request.language() != null) {
            child.setLanguage(parseLanguage(request.language()));
        }
        if (request.answerLevel() != null) {
            child.setAnswerLevel(AnswerLevel.fromCode(request.answerLevel()).orElseThrow(
                    () -> new ApiException(ErrorCode.INVALID_ANSWER_LEVEL, "Unknown level: " + request.answerLevel())));
        }
        return toResponse(childRepository.saveAndFlush(child));
    }

    /**
     * Throws 409 AVATAR_TAKEN when a sibling already has this avatar.
     * The unique index ux_children_parent_avatar still guards against two requests at the same moment.
     *
     * @param editedChildId the child being edited (its own avatar is not "taken"); null when creating
     */
    void ensureAvatarFree(Long parentId, Avatar avatar, Long editedChildId) {
        boolean taken = editedChildId == null
                ? childRepository.existsByParentIdAndAvatar(parentId, avatar)
                : childRepository.existsByParentIdAndAvatarAndIdNot(parentId, avatar, editedChildId);
        if (taken) {
            throw new ApiException(ErrorCode.AVATAR_TAKEN,
                    "Avatar " + avatar.getCode() + " is already used in family " + parentId);
        }
    }

    private static ChildResponse toResponse(Child child, long stars) {
        return ChildResponse.builder()
                .id(child.getId())
                .name(child.getName())
                .avatar(child.getAvatar() == null ? null : child.getAvatar().getCode())
                .birthYear(child.getBirthYear())
                .birthMonth(child.getBirthMonth())
                .language(child.getLanguage())
                .answerLevel(child.getAnswerLevel().getCode())
                .guest(child.isGuest())
                .createdAt(child.getCreatedAt())
                .stars(stars)
                .build();
    }

    /** Only exact codes: GameLanguage.fromCode would quietly turn a typo into English */
    private static String parseLanguage(String code) {
        String normalized = code.trim().toLowerCase(Locale.ROOT);
        return Arrays.stream(GameLanguage.values())
                .map(GameLanguage::getCode)
                .filter(normalized::equals)
                .findFirst()
                .orElseThrow(() -> new ApiException(ErrorCode.INVALID_LANGUAGE, "Unknown language: " + code));
    }

    /** Someone else's child answers 404, like a missing one */
    private Child findOwnChild(long parentId, long childId) {
        return childRepository.findByIdAndParentId(childId, parentId)
                .orElseThrow(() -> new ResourceNotFoundException("Child not found: " + childId));
    }

    /** Checks the form in the order of its fields: name, avatar, birth date, language. */
    private Profile validate(ChildProfileRequest request) {
        String name = request.getName() == null ? "" : request.getName().trim();
        if (name.isEmpty()) {
            throw new ApiException(ErrorCode.NAME_REQUIRED, "Name is required");
        }
        if (name.codePointCount(0, name.length()) > MAX_NAME_LENGTH) {
            throw new ApiException(ErrorCode.NAME_TOO_LONG, "Name is longer than " + MAX_NAME_LENGTH);
        }
        Avatar avatar = Avatar.parse(request.getAvatar());
        checkBirthDate(request.getBirthYear(), request.getBirthMonth());
        // Strict, like the settings: a typo is a 400, never a quiet English profile. Checked before anything is changed
        String language = request.getLanguage() == null || request.getLanguage().isBlank()
                ? null : parseLanguage(request.getLanguage());
        return new Profile(name, avatar,
                request.getBirthYear() == null ? null : request.getBirthYear().shortValue(),
                request.getBirthMonth() == null ? null : request.getBirthMonth().shortValue(), language);
    }

    private void checkBirthDate(Integer year, Integer month) {
        if (year == null) {
            if (month != null) {
                throw new ApiException(ErrorCode.INVALID_BIRTH_DATE, "Birth month without a year");
            }
            return;
        }
        LocalDate today = LocalDate.now(clock);
        boolean badYear = year < MIN_BIRTH_YEAR || year > today.getYear();
        boolean badMonth = month != null && (month < 1 || month > 12
                || (year == today.getYear() && month > today.getMonthValue()));
        if (badYear || badMonth) {
            throw new ApiException(ErrorCode.INVALID_BIRTH_DATE, "Invalid birth date: " + month + "/" + year);
        }
    }

    private static void apply(Child child, Profile profile) {
        child.setName(profile.name());
        child.setAvatar(profile.avatar());
        child.setBirthYear(profile.birthYear());
        child.setBirthMonth(profile.birthMonth());
        if (profile.language() != null) {
            child.setLanguage(profile.language());
        } else if (child.getLanguage() == null) {
            child.setLanguage(GameLanguage.HE.getCode());
        }
    }

    /** saveAndFlush, so a race on ux_children_parent_avatar turns into 409 here and not after the response */
    private Child save(Child child) {
        try {
            return childRepository.saveAndFlush(child);
        } catch (DataIntegrityViolationException e) {
            throw new ApiException(ErrorCode.AVATAR_TAKEN, "Avatar was taken at the same moment");
        }
    }

    /** A checked profile form */
    private record Profile(String name, Avatar avatar, Short birthYear, Short birthMonth, String language) {
    }
}
