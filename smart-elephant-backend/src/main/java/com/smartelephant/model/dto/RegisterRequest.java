package com.smartelephant.model.dto;

import lombok.*;

/**
 * POST /api/auth/register.
 * Checked in AuthService (not with annotations), so every problem comes back with its own error code.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RegisterRequest {
    private String email;
    private String password;
    /** "I am the parent or guardian of the child and agree with the privacy policy" */
    private boolean privacyConsent;
}
