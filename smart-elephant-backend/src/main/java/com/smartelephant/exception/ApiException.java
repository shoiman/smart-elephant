package com.smartelephant.exception;

/**
 * An expected error with a stable code (see ErrorCode), turned into a JSON error by GlobalExceptionHandler.
 * The message is for logs and developers; the frontend uses the code.
 */
public class ApiException extends RuntimeException {

    private final ErrorCode code;

    public ApiException(ErrorCode code, String message) {
        super(message);
        this.code = code;
    }

    public ErrorCode getCode() {
        return code;
    }
}
