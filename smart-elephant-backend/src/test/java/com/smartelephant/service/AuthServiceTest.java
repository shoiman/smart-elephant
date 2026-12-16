package com.smartelephant.service;

import com.smartelephant.exception.ApiException;
import com.smartelephant.exception.ErrorCode;
import com.smartelephant.model.dto.MeResponse;
import com.smartelephant.model.dto.RegisterRequest;
import com.smartelephant.model.entity.Child;
import com.smartelephant.model.entity.Parent;
import com.smartelephant.model.enums.Avatar;
import com.smartelephant.repository.ChildRepository;
import com.smartelephant.repository.GameSessionRepository;
import com.smartelephant.repository.ParentRepository;
import com.smartelephant.security.LoginAttemptLimiter;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AuthServiceTest {

    private static final String PASSWORD = "elephant1";

    private final Clock clock = Clock.fixed(Instant.parse("2026-11-09T10:00:00Z"), ZoneOffset.UTC);
    /** Strength 4 instead of 10: same algorithm, fast tests */
    private final PasswordEncoder encoder = new BCryptPasswordEncoder(4);
    private final ParentRepository parentRepository = mock(ParentRepository.class);
    private final ChildRepository childRepository = mock(ChildRepository.class);
    private final GameSessionRepository gameSessionRepository = mock(GameSessionRepository.class);
    private final ChildService childService =
            new ChildService(childRepository, parentRepository, gameSessionRepository, clock);
    private final AuthService service = new AuthService(
            parentRepository, childService, encoder, clock, new LoginAttemptLimiter(clock), "2026-11");

    @Test
    void meListsTheFamilyWithTheStarsOfEveryChild() {
        Parent parent = Parent.builder().id(7L).email("mom@example.com").build();
        when(parentRepository.findById(7L)).thenReturn(Optional.of(parent));
        Child masha = Child.builder().id(1L).name("Маша").avatar(Avatar.FOX).language("ru").build();
        Child petya = Child.builder().id(2L).name("Петя").avatar(Avatar.BEAR).language("ru").build();
        when(childRepository.findByParentIdOrderByCreatedAtAsc(7L)).thenReturn(List.of(masha, petya));
        GameSessionRepository.ChildGameCount mashaGames = mock(GameSessionRepository.ChildGameCount.class);
        when(mashaGames.getChildId()).thenReturn(1L);
        when(mashaGames.getGames()).thenReturn(4L);
        when(gameSessionRepository.countCompletedByChildIds(List.of(1L, 2L))).thenReturn(List.of(mashaGames));

        MeResponse me = service.me(7L);

        assertThat(me.email()).isEqualTo("mom@example.com");
        assertThat(me.children()).extracting("name", "stars").containsExactly(
                org.assertj.core.groups.Tuple.tuple("Маша", 4L), org.assertj.core.groups.Tuple.tuple("Петя", 0L));
        // One grouped query for the whole family, not one per child
        verify(gameSessionRepository, times(1)).countCompletedByChildIds(any());
    }

    @Test
    void registerStoresALowerCasedEmailAHashAndTheConsent() {
        when(parentRepository.saveAndFlush(any())).thenAnswer(call -> call.getArgument(0));

        service.register(request(" Nata@Mail.COM ", PASSWORD, true));

        ArgumentCaptor<Parent> saved = ArgumentCaptor.forClass(Parent.class);
        verify(parentRepository).saveAndFlush(saved.capture());
        assertThat(saved.getValue().getEmail()).isEqualTo("nata@mail.com");
        assertThat(saved.getValue().getPasswordHash()).isNotEqualTo(PASSWORD);
        assertThat(encoder.matches(PASSWORD, saved.getValue().getPasswordHash())).isTrue();
        assertThat(saved.getValue().getPrivacyConsentAt()).isEqualTo(LocalDateTime.of(2026, 11, 9, 10, 0));
        assertThat(saved.getValue().getPrivacyPolicyVersion()).isEqualTo("2026-11");
    }

    @Test
    void registerChecksEmailPasswordAndConsent() {
        assertCode(() -> service.register(request("not-an-email", PASSWORD, true)), ErrorCode.INVALID_EMAIL);
        assertCode(() -> service.register(request(null, PASSWORD, true)), ErrorCode.INVALID_EMAIL);
        assertCode(() -> service.register(request("a@b.co", "1234567", true)), ErrorCode.PASSWORD_TOO_SHORT);
        assertCode(() -> service.register(request("a@b.co", null, true)), ErrorCode.PASSWORD_TOO_SHORT);
        assertCode(() -> service.register(request("a@b.co", "x".repeat(73), true)), ErrorCode.PASSWORD_TOO_LONG);
        assertCode(() -> service.register(request("a@b.co", PASSWORD, false)), ErrorCode.CONSENT_REQUIRED);
        verify(parentRepository, never()).saveAndFlush(any());
    }

    @Test
    void eightCharactersAreEnoughWithoutDigitsOrCapitals() {
        when(parentRepository.saveAndFlush(any())).thenAnswer(call -> call.getArgument(0));

        service.register(request("a@b.co", "слонёнок", true)); // 8 Cyrillic letters = 16 bytes

        verify(parentRepository).saveAndFlush(any());
    }

    @Test
    void registerRefusesATakenEmail() {
        when(parentRepository.existsByEmail("nata@mail.com")).thenReturn(true);

        assertCode(() -> service.register(request("NATA@mail.com", PASSWORD, true)), ErrorCode.EMAIL_TAKEN);
    }

    @Test
    void registerTurnsARaceOnTheUniqueIndexIntoEmailTaken() {
        when(parentRepository.saveAndFlush(any())).thenThrow(new DataIntegrityViolationException("ux_parents_email"));

        assertCode(() -> service.register(request("a@b.co", PASSWORD, true)), ErrorCode.EMAIL_TAKEN);
    }

    @Test
    void loginWithTheRightPasswordIgnoresEmailCase() {
        Parent parent = parent();
        when(parentRepository.findByEmail("nata@mail.com")).thenReturn(Optional.of(parent));

        assertThat(service.authenticate(" Nata@Mail.com", PASSWORD)).isSameAs(parent);
    }

    @Test
    void wrongPasswordAndUnknownEmailGiveTheSameError() {
        when(parentRepository.findByEmail("nata@mail.com")).thenReturn(Optional.of(parent()));
        when(parentRepository.findByEmail("nobody@mail.com")).thenReturn(Optional.empty());

        assertCode(() -> service.authenticate("nata@mail.com", "wrong-password"), ErrorCode.INVALID_CREDENTIALS);
        assertCode(() -> service.authenticate("nobody@mail.com", PASSWORD), ErrorCode.INVALID_CREDENTIALS);
        assertCode(() -> service.authenticate("nata@mail.com", null), ErrorCode.INVALID_CREDENTIALS);
    }

    @Test
    void fiveWrongPasswordsBlockEvenTheRightOne() {
        when(parentRepository.findByEmail("nata@mail.com")).thenReturn(Optional.of(parent()));
        for (int i = 0; i < 5; i++) {
            assertCode(() -> service.authenticate("nata@mail.com", "wrong-password"), ErrorCode.INVALID_CREDENTIALS);
        }

        // Another spelling of the same email is the same account and is blocked too
        assertCode(() -> service.authenticate("NATA@mail.com", PASSWORD), ErrorCode.TOO_MANY_ATTEMPTS);
    }

    @Test
    void accountIsDeletedOnlyWithTheRightPassword() {
        Parent parent = parent();
        when(parentRepository.findById(7L)).thenReturn(Optional.of(parent));

        assertCode(() -> service.deleteAccount(7L, "wrong-password"), ErrorCode.WRONG_PASSWORD);
        assertCode(() -> service.deleteAccount(7L, null), ErrorCode.WRONG_PASSWORD);
        verify(parentRepository, never()).delete(any());

        service.deleteAccount(7L, PASSWORD);
        verify(parentRepository).delete(parent);
    }

    private Parent parent() {
        return Parent.builder().id(7L).email("nata@mail.com").passwordHash(encoder.encode(PASSWORD)).build();
    }

    private static RegisterRequest request(String email, String password, boolean consent) {
        return new RegisterRequest(email, password, consent);
    }

    private static void assertCode(Runnable call, ErrorCode code) {
        assertThatThrownBy(call::run)
                .isInstanceOf(ApiException.class)
                .extracting(ex -> ((ApiException) ex).getCode())
                .isEqualTo(code);
    }
}
