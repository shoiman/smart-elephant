package com.smartelephant.model.dto;

/**
 * POST /api/auth/guest - "Play now" without registration.
 *
 * @param language language picked on the welcome screen ("he", "ru", "uk")
 */
public record GuestRequest(String language) {
}
