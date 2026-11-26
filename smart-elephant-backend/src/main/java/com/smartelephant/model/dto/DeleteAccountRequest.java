package com.smartelephant.model.dto;

/**
 * DELETE /api/auth/account - the parent confirms with the password: the deletion cannot be undone.
 */
public record DeleteAccountRequest(String password) {
}
