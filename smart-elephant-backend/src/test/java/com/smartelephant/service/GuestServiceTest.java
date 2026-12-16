package com.smartelephant.service;

import com.smartelephant.model.dto.ChildResponse;
import com.smartelephant.model.entity.Child;
import com.smartelephant.model.entity.Parent;
import com.smartelephant.repository.ChildRepository;
import com.smartelephant.repository.GameSessionRepository;
import com.smartelephant.repository.ParentRepository;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class GuestServiceTest {

    private final Clock clock = Clock.fixed(Instant.parse("2026-11-11T10:00:00Z"), ZoneOffset.UTC);
    private final ChildRepository childRepository = mock(ChildRepository.class);
    private final GameSessionRepository gameSessionRepository = mock(GameSessionRepository.class);
    private final ChildService childService =
            new ChildService(childRepository, mock(ParentRepository.class), gameSessionRepository, clock);
    private final GuestService service = new GuestService(childRepository, childService, clock);

    @Test
    void firstCallCreatesAGuestInThePickedLanguage() {
        when(childRepository.save(any())).thenAnswer(call -> {
            Child child = call.getArgument(0);
            child.setId(42L);
            return child;
        });

        ChildResponse guest = service.resumeOrCreate(null, "he");

        assertThat(guest.getId()).isEqualTo(42L);
        assertThat(guest.isGuest()).isTrue();
        assertThat(guest.getLanguage()).isEqualTo("he");
        assertThat(guest.getName()).isNull();
        assertThat(guest.getAnswerLevel()).isEqualTo("toddler");
    }

    @Test
    void sameSessionGetsTheSameGuest() {
        when(childRepository.findById(42L)).thenReturn(Optional.of(guest(42L)));

        assertThat(service.resumeOrCreate(42L, "ru").getId()).isEqualTo(42L);
        verify(childRepository, never()).save(any());
    }

    @Test
    void cleanedUpGuestIsReplacedWithANewOne() {
        when(childRepository.findById(42L)).thenReturn(Optional.empty());
        when(childRepository.save(any())).thenAnswer(call -> call.getArgument(0));

        service.resumeOrCreate(42L, "ru");

        verify(childRepository).save(any());
    }

    @Test
    void aRegisteredChildIsNeverTakenAsTheGuest() {
        // The id in the session belongs to a child who already became a real profile
        Child registered = Child.builder().id(42L).guest(false).parent(new Parent()).language("ru").build();
        when(childRepository.findById(42L)).thenReturn(Optional.of(registered));
        when(childRepository.save(any())).thenAnswer(call -> call.getArgument(0));

        assertThat(service.resumeOrCreate(42L, "ru").isGuest()).isTrue();
    }

    @Test
    void cleanupRemovesGuestsOlderThanADay() {
        service.deleteExpiredGuests();

        verify(childRepository).deleteGuestsCreatedBefore(LocalDateTime.of(2026, 11, 10, 10, 0));
    }

    private static Child guest(Long id) {
        return Child.builder().id(id).guest(true).language("ru").build();
    }
}
