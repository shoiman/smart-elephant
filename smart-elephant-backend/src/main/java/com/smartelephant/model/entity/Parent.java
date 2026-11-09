package com.smartelephant.model.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * Parent account: one per family, owns the child profiles.
 * Stores only what login needs (email + BCrypt hash) and the privacy consent.
 */
@Entity
@Table(name = "parents")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Parent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Always stored lower-cased, so the unique index on LOWER(email) and lookups agree. */
    @Column(nullable = false, length = 254)
    private String email;

    /** BCrypt hash; the password itself is never stored. */
    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Column(name = "privacy_consent_at", nullable = false)
    private LocalDateTime privacyConsentAt;

    @Column(name = "privacy_policy_version", nullable = false, length = 20)
    private String privacyPolicyVersion;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
