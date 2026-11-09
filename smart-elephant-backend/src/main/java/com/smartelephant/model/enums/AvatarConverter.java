package com.smartelephant.model.enums;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/**
 * Stores Avatar as its lower-case code ("fox") in children.avatar.
 */
@Converter(autoApply = true)
public class AvatarConverter implements AttributeConverter<Avatar, String> {

    @Override
    public String convertToDatabaseColumn(Avatar avatar) {
        return avatar == null ? null : avatar.getCode();
    }

    @Override
    public Avatar convertToEntityAttribute(String code) {
        if (code == null) {
            return null;
        }
        return Avatar.fromCode(code)
                .orElseThrow(() -> new IllegalStateException("Unknown avatar in database: " + code));
    }
}
