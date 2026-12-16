package com.smartelephant.model.dto;

import java.util.List;

/**
 * The logged-in parent and the family's child profiles (GET /api/auth/me, also returned by register and login).
 * Taken avatars for the picker are computed by the frontend from the children.
 */
public record MeResponse(String email, List<ChildResponse> children) {
}
