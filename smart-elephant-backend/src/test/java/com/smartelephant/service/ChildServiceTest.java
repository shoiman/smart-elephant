package com.smartelephant.service;

import com.smartelephant.exception.ApiException;
import com.smartelephant.exception.ErrorCode;
import com.smartelephant.exception.ResourceNotFoundException;
import com.smartelephant.model.dto.ChildProfileRequest;
import com.smartelephant.model.dto.ChildResponse;
import com.smartelephant.model.dto.ChildSettingsRequest;
import com.smartelephant.model.entity.Child;
import com.smartelephant.model.entity.Parent;
import com.smartelephant.model.enums.AnswerLevel;
import com.smartelephant.model.enums.Avatar;
import com.smartelephant.repository.ChildRepository;
import com.smartelephant.repository.GameSessionRepository;
import com.smartelephant.repository.ParentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class ChildServiceTest {

    private static final long PARENT = 7L;
    private static final long MASHA = 1L;

    /** Today is 26 November 2026 */
    private final Clock clock = Clock.fixed(Instant.parse("2026-11-26T10:00:00Z"), ZoneOffset.UTC);
    private final ChildRepository childRepository = mock(ChildRepository.class);
    private final ParentRepository parentRepository = mock(ParentRepository.class);
    private final GameSessionRepository gameSessionRepository = mock(GameSessionRepository.class);
    private final ChildService service = new ChildService(childRepository, parentRepository, gameSessionRepository, clock);

    @BeforeEach
    void setUp() {
        when(parentRepository.getReferenceById(PARENT)).thenReturn(Parent.builder().id(PARENT).build());
        when(childRepository.saveAndFlush(any())).thenAnswer(call -> {
            Child child = call.getArgument(0);
            if (child.getId() == null) {
                child.setId(100L);
            }
            return child;
        });
    }

    // ---- create ----

    @Test
    void createsAProfileWithTrimmedNameAndTheUiLanguage() {
        ChildResponse child = service.createChild(PARENT, null, form(" Маша ", "fox", 2022, 3, "ru"));

        assertThat(child.getName()).isEqualTo("Маша");
        assertThat(child.getAvatar()).isEqualTo("fox");
        assertThat(child.getBirthYear()).isEqualTo((short) 2022);
        assertThat(child.getBirthMonth()).isEqualTo((short) 3);
        assertThat(child.getLanguage()).isEqualTo("ru");
        assertThat(child.isGuest()).isFalse();
        assertThat(child.getAnswerLevel()).isEqualTo("toddler");
    }

    @Test
    void birthDateIsOptional() {
        ChildResponse child = service.createChild(PARENT, null, form("Маша", "fox", null, null, "ru"));

        assertThat(child.getBirthYear()).isNull();
        assertThat(child.getBirthMonth()).isNull();
    }

    @Test
    void theSessionsGuestBecomesTheNewChildAndKeepsItsStars() {
        Child guest = Child.builder().id(42L).guest(true).language("he").answerLevel(AnswerLevel.MIDDLE).build();
        when(childRepository.findById(42L)).thenReturn(Optional.of(guest));

        ChildResponse child = service.createChild(PARENT, 42L, form("Маша", "owl", null, null, null));

        // Same row: games, answers and stickers stay attached to id 42
        assertThat(child.getId()).isEqualTo(42L);
        assertThat(child.isGuest()).isFalse();
        assertThat(guest.getParent().getId()).isEqualTo(PARENT);
        assertThat(child.getLanguage()).isEqualTo("he");          // kept: the form sent no language
        assertThat(child.getAnswerLevel()).isEqualTo("middle");   // kept from the guest game
    }

    @Test
    void aGuestIdThatIsNoLongerAGuestCreatesANewChild() {
        Child alreadyProfile = Child.builder().id(42L).guest(false).language("he").build();
        when(childRepository.findById(42L)).thenReturn(Optional.of(alreadyProfile));

        ChildResponse child = service.createChild(PARENT, 42L, form("Петя", "wolf", null, null, "ru"));

        assertThat(child.getId()).isEqualTo(100L);
    }

    @Test
    void formIsCheckedFieldByField() {
        assertCode(() -> service.createChild(PARENT, null, form("  ", "fox", null, null, "ru")), ErrorCode.NAME_REQUIRED);
        assertCode(() -> service.createChild(PARENT, null, form(null, "fox", null, null, "ru")), ErrorCode.NAME_REQUIRED);
        assertCode(() -> service.createChild(PARENT, null, form("x".repeat(31), "fox", null, null, "ru")), ErrorCode.NAME_TOO_LONG);
        assertCode(() -> service.createChild(PARENT, null, form("Маша", "elephant", null, null, "ru")), ErrorCode.INVALID_AVATAR);
        assertCode(() -> service.createChild(PARENT, null, form("Маша", null, null, null, "ru")), ErrorCode.INVALID_AVATAR);
        verify(childRepository, never()).saveAndFlush(any());
    }

    @Test
    void birthDateRules() {
        assertCode(() -> service.createChild(PARENT, null, form("Маша", "fox", null, 5, "ru")), ErrorCode.INVALID_BIRTH_DATE);
        assertCode(() -> service.createChild(PARENT, null, form("Маша", "fox", 1999, null, "ru")), ErrorCode.INVALID_BIRTH_DATE);
        assertCode(() -> service.createChild(PARENT, null, form("Маша", "fox", 2027, null, "ru")), ErrorCode.INVALID_BIRTH_DATE);
        assertCode(() -> service.createChild(PARENT, null, form("Маша", "fox", 2026, 12, "ru")), ErrorCode.INVALID_BIRTH_DATE);
        assertCode(() -> service.createChild(PARENT, null, form("Маша", "fox", 2022, 13, "ru")), ErrorCode.INVALID_BIRTH_DATE);

        assertThatCode(() -> service.createChild(PARENT, null, form("Маша", "fox", 2026, 11, "ru")))
                .doesNotThrowAnyException();
    }

    @Test
    void sixChildrenIsTheLimit() {
        when(childRepository.countByParentId(PARENT)).thenReturn(6L);

        assertCode(() -> service.createChild(PARENT, null, form("Маша", "fox", null, null, "ru")), ErrorCode.TOO_MANY_CHILDREN);
    }

    @Test
    void theSixthChildIsStillAllowed() {
        when(childRepository.countByParentId(PARENT)).thenReturn(5L);

        assertThatCode(() -> service.createChild(PARENT, null, form("Маша", "fox", null, null, "ru")))
                .doesNotThrowAnyException();
    }

    // ---- language of the profile: strict, like the settings ----

    @Test
    void unknownLanguageOnCreateIsInvalidLanguageAndNothingIsSaved() {
        assertCode(() -> service.createChild(PARENT, null, form("Маша", "fox", null, null, "xx")), ErrorCode.INVALID_LANGUAGE);

        verify(childRepository, never()).saveAndFlush(any());
    }

    @Test
    void unknownLanguageOnEditIsInvalidLanguageAndTheProfileIsUntouched() {
        Child masha = ownChild();
        when(childRepository.findByIdAndParentId(MASHA, PARENT)).thenReturn(Optional.of(masha));

        assertCode(() -> service.updateChild(PARENT, MASHA, form("Маруся", "fox", null, null, "klingon")), ErrorCode.INVALID_LANGUAGE);

        assertThat(masha.getName()).isEqualTo("Маша");
        assertThat(masha.getLanguage()).isEqualTo("uk");
        verify(childRepository, never()).saveAndFlush(any());
    }

    @Test
    void anUnknownLanguageOnAGuestBecomingAProfileLeavesTheGuestAGuest() {
        Child guest = Child.builder().id(9L).guest(true).language("he").build();
        when(childRepository.findById(9L)).thenReturn(Optional.of(guest));

        assertCode(() -> service.createChild(PARENT, 9L, form("Маша", "fox", null, null, "xx")), ErrorCode.INVALID_LANGUAGE);

        assertThat(guest.isGuest()).isTrue();
        assertThat(guest.getParent()).isNull();
    }

    @Test
    void knownLanguagesAreAcceptedTrimmedAndInAnyCase() {
        assertThat(service.createChild(PARENT, null, form("Маша", "fox", null, null, " RU ")).getLanguage()).isEqualTo("ru");
        assertThat(service.createChild(PARENT, null, form("Маша", "wolf", null, null, "uk")).getLanguage()).isEqualTo("uk");
        assertThat(service.createChild(PARENT, null, form("Маша", "bear", null, null, "he")).getLanguage()).isEqualTo("he");
    }

    @Test
    void aMissingOrBlankLanguageStaysAsItWas() {
        Child masha = ownChild();
        when(childRepository.findByIdAndParentId(MASHA, PARENT)).thenReturn(Optional.of(masha));

        assertThat(service.updateChild(PARENT, MASHA, form("Маша", "fox", null, null, null)).getLanguage()).isEqualTo("uk");
        assertThat(service.updateChild(PARENT, MASHA, form("Маша", "fox", null, null, "  ")).getLanguage()).isEqualTo("uk");
        // A new profile without a language starts in Hebrew, as before
        assertThat(service.createChild(PARENT, null, form("Петя", "owl", null, null, null)).getLanguage()).isEqualTo("he");
    }

    // ---- stars ----

    @Test
    void familyListCarriesTheFinishedGamesOfEveryChildFromOneQuery() {
        Child masha = Child.builder().id(1L).name("Маша").avatar(Avatar.FOX).language("ru").build();
        Child petya = Child.builder().id(2L).name("Петя").avatar(Avatar.BEAR).language("ru").build();
        Child olya = Child.builder().id(3L).name("Оля").avatar(Avatar.OWL).language("ru").build();
        when(childRepository.findByParentIdOrderByCreatedAtAsc(PARENT)).thenReturn(List.of(masha, petya, olya));
        // Petya has no finished games: the grouped query has no row for him
        when(gameSessionRepository.countCompletedByChildIds(List.of(1L, 2L, 3L)))
                .thenReturn(List.of(gameCount(1L, 7), gameCount(3L, 2)));

        List<ChildResponse> children = service.listChildren(PARENT);

        assertThat(children).extracting(ChildResponse::getName).containsExactly("Маша", "Петя", "Оля");
        assertThat(children).extracting(ChildResponse::getStars).containsExactly(7L, 0L, 2L);
        verify(gameSessionRepository, times(1)).countCompletedByChildIds(any());
        verify(gameSessionRepository, never()).countCompletedGames(any());
    }

    @Test
    void emptyFamilyAsksNothing() {
        when(childRepository.findByParentIdOrderByCreatedAtAsc(PARENT)).thenReturn(List.of());

        assertThat(service.listChildren(PARENT)).isEmpty();
        verifyNoInteractions(gameSessionRepository);
    }

    @Test
    void editedChildKeepsItsStars() {
        when(childRepository.findByIdAndParentId(MASHA, PARENT)).thenReturn(Optional.of(ownChild()));
        when(gameSessionRepository.countCompletedGames(MASHA)).thenReturn(5L);

        assertThat(service.updateChild(PARENT, MASHA, form("Маруся", "fox", null, null, null)).getStars()).isEqualTo(5L);
    }

    @Test
    void guestBecomingAProfileBringsItsStars() {
        Child guest = Child.builder().id(9L).guest(true).language("he").build();
        when(childRepository.findById(9L)).thenReturn(Optional.of(guest));
        when(gameSessionRepository.countCompletedGames(9L)).thenReturn(3L);

        ChildResponse created = service.createChild(PARENT, 9L, form("Маша", "fox", null, null, "ru"));

        assertThat(created.getId()).isEqualTo(9L);
        assertThat(created.getStars()).isEqualTo(3L);
    }

    @Test
    void settingsAnswerCarriesStarsToo() {
        Child masha = ownChild();
        when(gameSessionRepository.countCompletedGames(MASHA)).thenReturn(4L);

        ChildResponse updated = service.updateSettings(masha, new ChildSettingsRequest("ru", null));

        assertThat(updated.getStars()).isEqualTo(4L);
    }

    private static GameSessionRepository.ChildGameCount gameCount(Long childId, long games) {
        return new GameSessionRepository.ChildGameCount() {
            @Override
            public Long getChildId() {
                return childId;
            }

            @Override
            public long getGames() {
                return games;
            }
        };
    }

    @Test
    void newChildCannotTakeASiblingsAvatar() {
        when(childRepository.existsByParentIdAndAvatar(PARENT, Avatar.FOX)).thenReturn(true);

        assertCode(() -> service.createChild(PARENT, null, form("Маша", "fox", null, null, "ru")), ErrorCode.AVATAR_TAKEN);
    }

    @Test
    void raceOnTheUniqueAvatarIndexIsAvatarTaken() {
        // doThrow: with when(...) Mockito would first call the setUp() answer with a null argument
        doThrow(new DataIntegrityViolationException("ux_children_parent_avatar")).when(childRepository).saveAndFlush(any());

        assertCode(() -> service.createChild(PARENT, null, form("Маша", "fox", null, null, "ru")), ErrorCode.AVATAR_TAKEN);
    }

    // ---- edit ----

    @Test
    void editedChildKeepsItsOwnAvatarAndLanguage() {
        Child masha = ownChild();
        when(childRepository.findByIdAndParentId(MASHA, PARENT)).thenReturn(Optional.of(masha));

        ChildResponse edited = service.updateChild(PARENT, MASHA, form("Маруся", "fox", null, null, null));

        assertThat(edited.getName()).isEqualTo("Маруся");
        assertThat(edited.getLanguage()).isEqualTo("uk");
        verify(childRepository).existsByParentIdAndAvatarAndIdNot(PARENT, Avatar.FOX, MASHA);
    }

    @Test
    void editedChildCannotTakeASiblingsAvatar() {
        when(childRepository.findByIdAndParentId(MASHA, PARENT)).thenReturn(Optional.of(ownChild()));
        when(childRepository.existsByParentIdAndAvatarAndIdNot(PARENT, Avatar.BEAR, MASHA)).thenReturn(true);

        assertCode(() -> service.updateChild(PARENT, MASHA, form("Маша", "bear", null, null, null)), ErrorCode.AVATAR_TAKEN);
    }

    @Test
    void someoneElsesChildCannotBeEditedOrDeleted() {
        when(childRepository.findByIdAndParentId(MASHA, PARENT)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.updateChild(PARENT, MASHA, form("Маша", "fox", null, null, null)))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> service.deleteChild(PARENT, MASHA))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(childRepository, never()).delete(any());
    }

    // ---- delete ----

    @Test
    void deletesOwnChild() {
        Child masha = ownChild();
        when(childRepository.findByIdAndParentId(MASHA, PARENT)).thenReturn(Optional.of(masha));

        service.deleteChild(PARENT, MASHA);

        ArgumentCaptor<Child> deleted = ArgumentCaptor.forClass(Child.class);
        verify(childRepository).delete(deleted.capture());
        assertThat(deleted.getValue()).isSameAs(masha);
    }

    // ---- settings (main screen) ----

    @Test
    void settingsChangeOnlyWhatIsSent() {
        Child masha = ownChild();

        ChildResponse afterLevel = service.updateSettings(masha, new ChildSettingsRequest(null, "older"));
        assertThat(afterLevel.getAnswerLevel()).isEqualTo("older");
        assertThat(afterLevel.getLanguage()).isEqualTo("uk");

        ChildResponse afterLanguage = service.updateSettings(masha, new ChildSettingsRequest(" HE ", null));
        assertThat(afterLanguage.getLanguage()).isEqualTo("he");
        assertThat(afterLanguage.getAnswerLevel()).isEqualTo("older");
    }

    @Test
    void unknownLanguageOrLevelIsRefusedInsteadOfGuessed() {
        Child masha = ownChild();

        assertCode(() -> service.updateSettings(masha, new ChildSettingsRequest("fr", null)), ErrorCode.INVALID_LANGUAGE);
        assertCode(() -> service.updateSettings(masha, new ChildSettingsRequest(null, "expert")), ErrorCode.INVALID_ANSWER_LEVEL);
        assertThat(masha.getLanguage()).isEqualTo("uk");
    }

    private static Child ownChild() {
        return Child.builder().id(MASHA).parent(Parent.builder().id(PARENT).build())
                .name("Маша").avatar(Avatar.FOX).language("uk").build();
    }

    private static ChildProfileRequest form(String name, String avatar, Integer year, Integer month, String language) {
        return new ChildProfileRequest(name, avatar, year, month, language);
    }

    private static void assertCode(Runnable call, ErrorCode code) {
        assertThatThrownBy(call::run)
                .isInstanceOf(ApiException.class)
                .extracting(ex -> ((ApiException) ex).getCode())
                .isEqualTo(code);
    }
}
