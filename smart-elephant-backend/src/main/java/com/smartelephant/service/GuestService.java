package com.smartelephant.service;

import com.smartelephant.i18n.GameLanguage;
import com.smartelephant.model.dto.ChildResponse;
import com.smartelephant.model.entity.Child;
import com.smartelephant.repository.ChildRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;

/**
 * "Play now" without registration: a temporary child that lives in the visitor's session.
 * Its stars move to the first child profile if the visitor registers in the same session (auth step 4).
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class GuestService {

    /** Session attribute with the guest child's id */
    public static final String GUEST_CHILD_ATTRIBUTE = "guestChildId";
    /** A guest and its data are removed after this time */
    public static final Duration GUEST_LIFETIME = Duration.ofHours(24);

    private final ChildRepository childRepository;
    private final ChildService childService;
    private final Clock clock;

    /**
     * The guest of this session, or a new one when the session has none (or it was already cleaned up).
     *
     * @param guestChildId id from the session, may be null
     * @param language     language picked on the welcome screen
     */
    @Transactional
    public ChildResponse resumeOrCreate(Long guestChildId, String language) {
        Child guest = guestChildId == null ? null : childRepository.findById(guestChildId)
                .filter(Child::isGuest)
                .orElse(null);
        if (guest == null) {
            guest = childRepository.save(Child.builder()
                    .guest(true)
                    .language(GameLanguage.fromCode(language).getCode())
                    .build());
            log.info("Guest created: id={}", guest.getId());
        }
        return childService.toResponse(guest);
    }

    /** Every hour: removes guests older than 24 hours together with their games and stars. */
    @Scheduled(cron = "0 17 * * * *")
    @Transactional
    public void deleteExpiredGuests() {
        int removed = childRepository.deleteGuestsCreatedBefore(LocalDateTime.now(clock).minus(GUEST_LIFETIME));
        if (removed > 0) {
            log.info("Removed {} expired guests", removed);
        }
    }
}
