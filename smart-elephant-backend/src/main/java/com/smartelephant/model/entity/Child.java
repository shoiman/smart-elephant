package com.smartelephant.model.entity;

import com.smartelephant.model.enums.AnswerLevel;
import com.smartelephant.model.enums.Avatar;
import lombok.*;
import jakarta.persistence.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Child profile. Either a registered child of a parent (name and avatar required),
 * or a temporary guest without a parent (see ck_children_owner in V5).
 */
@Entity
@Table(name = "children")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Child {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Null for a guest. Lazy: most game requests need only the child itself. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_id")
    private Parent parent;

    @Column(name = "is_guest", nullable = false)
    @Builder.Default
    private boolean guest = false;

    /** "Name or nickname"; null for a guest. */
    @Column(length = 100)
    private String name;

    /** Unique within the family (ux_children_parent_avatar); null for a guest. */
    @Column(length = 50)
    private Avatar avatar;

    @Column(name = "birth_year")
    private Short birthYear;

    /** 1-12; may be set only together with the year. */
    @Column(name = "birth_month")
    private Short birthMonth;

    /** Last language picked by this child: 'he', 'ru', 'uk'. */
    @Column(nullable = false, length = 10)
    private String language;

    @Column(name = "answer_level", nullable = false, length = 10)
    @Builder.Default
    private AnswerLevel answerLevel = AnswerLevel.TODDLER;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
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

    /**
     * Full years on the given day, from the optional birth month and year.
     * Without a month the age may be one year too high in the first months of the year.
     *
     * @return null when the birth year is unknown
     */
    public Integer ageInYears(LocalDate today) {
        if (birthYear == null) {
            return null;
        }
        int age = today.getYear() - birthYear;
        if (birthMonth != null && today.getMonthValue() < birthMonth) {
            age--;
        }
        return Math.max(age, 0);
    }
}
