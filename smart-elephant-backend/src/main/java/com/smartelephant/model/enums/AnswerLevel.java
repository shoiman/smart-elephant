package com.smartelephant.model.enums;

import java.util.Arrays;
import java.util.Optional;

/**
 * Answer level chosen per child: ★ "I show", ★★ "With a hint", ★★★ "By myself".
 * The code is what the database (children.answer_level) and the frontend use.
 */
public enum AnswerLevel {
    TODDLER("toddler"),
    MIDDLE("middle"),
    OLDER("older");

    private final String code;

    AnswerLevel(String code) {
        this.code = code;
    }

    public String getCode() {
        return code;
    }

    /** "older" -> OLDER; empty for null or an unknown code. */
    public static Optional<AnswerLevel> fromCode(String code) {
        if (code == null) {
            return Optional.empty();
        }
        String trimmed = code.trim();
        return Arrays.stream(values()).filter(level -> level.code.equalsIgnoreCase(trimmed)).findFirst();
    }
}
