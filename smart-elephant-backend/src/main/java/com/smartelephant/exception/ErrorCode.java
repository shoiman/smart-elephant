package com.smartelephant.exception;

import org.springframework.http.HttpStatus;

/**
 * Stable error codes for the frontend: it shows a translated text by the code, never by the message.
 * Add new codes here together with their HTTP status.
 */
public enum ErrorCode {
    /** Avatar id is not one of the 12 known avatars */
    INVALID_AVATAR(HttpStatus.BAD_REQUEST),
    /** Another child of the same family already has this avatar */
    AVATAR_TAKEN(HttpStatus.CONFLICT),

    /** Registration: not an email address */
    INVALID_EMAIL(HttpStatus.BAD_REQUEST),
    /** Registration: fewer than 8 characters */
    PASSWORD_TOO_SHORT(HttpStatus.BAD_REQUEST),
    /** Registration: more than 72 bytes (BCrypt ignores the rest) */
    PASSWORD_TOO_LONG(HttpStatus.BAD_REQUEST),
    /** Registration: the "I am the parent or guardian and agree with the policy" box is not checked */
    CONSENT_REQUIRED(HttpStatus.BAD_REQUEST),
    /** Registration: an account with this email exists */
    EMAIL_TAKEN(HttpStatus.CONFLICT),
    /** Login: wrong email or password - one code for both, so nobody can probe which emails exist */
    INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED),
    /** The session points to an account that no longer exists */
    NOT_LOGGED_IN(HttpStatus.UNAUTHORIZED),
    /** Login: too many wrong passwords for this email, wait 15 minutes */
    TOO_MANY_ATTEMPTS(HttpStatus.TOO_MANY_REQUESTS),

    /** Child profile: "Name or nickname" is empty */
    NAME_REQUIRED(HttpStatus.BAD_REQUEST),
    /** Child profile: name longer than 30 characters */
    NAME_TOO_LONG(HttpStatus.BAD_REQUEST),
    /** Child profile: month without a year, a year in the future or before 2000, month outside 1-12 */
    INVALID_BIRTH_DATE(HttpStatus.BAD_REQUEST),
    /** Child profile: the family already has the maximum number of children (6) */
    TOO_MANY_CHILDREN(HttpStatus.CONFLICT),

    /** Child settings: language is not one of he / ru / uk / en */
    INVALID_LANGUAGE(HttpStatus.BAD_REQUEST),
    /** Child settings: level is not toddler / middle / older */
    INVALID_ANSWER_LEVEL(HttpStatus.BAD_REQUEST),

    /** Account deletion: the password does not match */
    WRONG_PASSWORD(HttpStatus.BAD_REQUEST);

    private final HttpStatus status;

    ErrorCode(HttpStatus status) {
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
