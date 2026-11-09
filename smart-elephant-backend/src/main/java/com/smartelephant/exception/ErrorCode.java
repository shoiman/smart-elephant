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
    AVATAR_TAKEN(HttpStatus.CONFLICT);

    private final HttpStatus status;

    ErrorCode(HttpStatus status) {
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
