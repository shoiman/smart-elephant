package com.smartelephant.service;

import com.smartelephant.exception.ApiException;
import com.smartelephant.exception.ErrorCode;
import com.smartelephant.model.dto.MeResponse;
import com.smartelephant.model.dto.RegisterRequest;
import com.smartelephant.model.entity.Parent;
import com.smartelephant.repository.ChildRepository;
import com.smartelephant.repository.ParentRepository;
import com.smartelephant.security.LoginAttemptLimiter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * Parent registration and login checks. The session itself is started by AuthController.
 * Logs contain only parent ids, never emails (privacy).
 */
@Service
@Slf4j
public class AuthService {

    static final int MIN_PASSWORD_LENGTH = 8;
    /** BCrypt uses only the first 72 bytes of a password */
    static final int MAX_PASSWORD_BYTES = 72;
    /** Max length of an email address; also the column size */
    static final int MAX_EMAIL_LENGTH = 254;
    /** Deliberately loose: something@something.something. The real check is the email in release 2. */
    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");

    private final ParentRepository parentRepository;
    private final ChildRepository childRepository;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;
    private final LoginAttemptLimiter loginAttemptLimiter;
    private final String privacyPolicyVersion;
    /** Checked when the email is unknown, so a wrong email takes as long as a wrong password */
    private final String dummyHash;

    public AuthService(ParentRepository parentRepository,
                       ChildRepository childRepository,
                       PasswordEncoder passwordEncoder,
                       Clock clock,
                       LoginAttemptLimiter loginAttemptLimiter,
                       @Value("${app.privacy-policy-version}") String privacyPolicyVersion) {
        this.parentRepository = parentRepository;
        this.childRepository = childRepository;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
        this.loginAttemptLimiter = loginAttemptLimiter;
        this.privacyPolicyVersion = privacyPolicyVersion;
        this.dummyHash = passwordEncoder.encode("timing-equalizer-not-a-real-password");
    }

    /**
     * Creates a parent account. Checks in the order of the form: email, password, consent.
     */
    @Transactional
    public Parent register(RegisterRequest request) {
        String email = normalizeEmail(request.getEmail());
        if (!EMAIL.matcher(email).matches() || email.length() > MAX_EMAIL_LENGTH) {
            throw new ApiException(ErrorCode.INVALID_EMAIL, "Not an email address");
        }
        checkPassword(request.getPassword());
        if (!request.isPrivacyConsent()) {
            throw new ApiException(ErrorCode.CONSENT_REQUIRED, "Privacy consent is required");
        }
        if (parentRepository.existsByEmail(email)) {
            throw new ApiException(ErrorCode.EMAIL_TAKEN, "Email is already registered");
        }

        Parent parent = Parent.builder()
                .email(email)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .privacyConsentAt(LocalDateTime.now(clock))
                .privacyPolicyVersion(privacyPolicyVersion)
                .build();
        try {
            parent = parentRepository.saveAndFlush(parent);
        } catch (DataIntegrityViolationException e) {
            // Two registrations with the same email at the same moment: ux_parents_email caught the second
            throw new ApiException(ErrorCode.EMAIL_TAKEN, "Email is already registered");
        }
        log.info("Parent registered: id={}", parent.getId());
        return parent;
    }

    /**
     * Checks email and password. Wrong email and wrong password give the same error.
     * After 5 failures for one email, that email is blocked for 15 minutes (429 TOO_MANY_ATTEMPTS).
     */
    public Parent authenticate(String rawEmail, String password) {
        String email = normalizeEmail(rawEmail);
        loginAttemptLimiter.checkAllowed(email);
        Optional<Parent> parent = parentRepository.findByEmail(email);
        String hash = parent.map(Parent::getPasswordHash).orElse(dummyHash);
        boolean matches = password != null && passwordEncoder.matches(password, hash);
        if (parent.isEmpty() || !matches) {
            loginAttemptLimiter.recordFailure(email);
            log.info("Login failed");
            throw new ApiException(ErrorCode.INVALID_CREDENTIALS, "Wrong email or password");
        }
        loginAttemptLimiter.reset(email);
        log.info("Parent logged in: id={}", parent.get().getId());
        return parent.get();
    }

    /**
     * Deletes the account for good, after checking the password: the parent row goes,
     * and the database cascade removes the children with their games, answers, progress and stickers.
     * Ending the sessions is up to the caller (AuthController).
     */
    @Transactional
    public void deleteAccount(long parentId, String password) {
        Parent parent = parentRepository.findById(parentId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_LOGGED_IN, "Account not found: " + parentId));
        if (password == null || !passwordEncoder.matches(password, parent.getPasswordHash())) {
            throw new ApiException(ErrorCode.WRONG_PASSWORD, "Password does not match");
        }
        parentRepository.delete(parent);
        log.info("Parent account deleted: id={}", parentId);
    }

    /**
     * The parent and the family's children, oldest child first.
     */
    @Transactional(readOnly = true)
    public MeResponse me(long parentId) {
        Parent parent = parentRepository.findById(parentId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_LOGGED_IN, "Account not found: " + parentId));
        return new MeResponse(
                parent.getEmail(),
                childRepository.findByParentIdOrderByCreatedAtAsc(parentId).stream()
                        .map(ChildService::toResponse)
                        .toList());
    }

    /** " Nata@Mail.com " -> "nata@mail.com": the same account however it is typed */
    static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    private static void checkPassword(String password) {
        if (password == null || password.codePointCount(0, password.length()) < MIN_PASSWORD_LENGTH) {
            throw new ApiException(ErrorCode.PASSWORD_TOO_SHORT, "Password is shorter than " + MIN_PASSWORD_LENGTH);
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES) {
            throw new ApiException(ErrorCode.PASSWORD_TOO_LONG, "Password is longer than " + MAX_PASSWORD_BYTES + " bytes");
        }
    }
}
