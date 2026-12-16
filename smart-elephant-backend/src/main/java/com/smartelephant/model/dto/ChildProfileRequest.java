package com.smartelephant.model.dto;

import lombok.*;

/**
 * POST /api/children (create) and PUT /api/children/{id} (edit) - the profile form behind ParentGate.
 * Checked in ChildService, so every problem comes back with its own error code.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChildProfileRequest {
    /** "Name or nickname", required, up to 30 characters */
    private String name;
    /** One of the 12 avatar codes ("fox"), required, unique in the family */
    private String avatar;
    /** Optional */
    private Integer birthYear;
    /** Optional, 1-12, only together with the year */
    private Integer birthMonth;
    /** "he", "ru", "uk"; optional (create: current UI language; edit: kept as is when missing) */
    private String language;
}
