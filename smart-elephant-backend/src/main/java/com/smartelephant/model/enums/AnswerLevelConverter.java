package com.smartelephant.model.enums;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/**
 * Stores AnswerLevel as its lower-case code ("toddler"), matching the CHECK constraint in V5.
 * (@Enumerated(STRING) would write "TODDLER" and break the constraint.)
 */
@Converter(autoApply = true)
public class AnswerLevelConverter implements AttributeConverter<AnswerLevel, String> {

    @Override
    public String convertToDatabaseColumn(AnswerLevel level) {
        return level == null ? null : level.getCode();
    }

    @Override
    public AnswerLevel convertToEntityAttribute(String code) {
        if (code == null) {
            return null;
        }
        return AnswerLevel.fromCode(code)
                .orElseThrow(() -> new IllegalStateException("Unknown answer level in database: " + code));
    }
}
