package com.smartelephant.model.dto;

import lombok.*;
import java.time.LocalDateTime;

/**
 * Response payload representing a child profile
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChildResponse {
    private Long id;
    private String name;
    private String avatar;
    private Short birthYear;
    private Short birthMonth;
    private String language;
    /** "toddler", "middle" or "older" */
    private String answerLevel;
    private boolean guest;
    private LocalDateTime createdAt;
    /** Finished games of this child: one star each, the same count as on the "My stars" screen */
    private long stars;
}
