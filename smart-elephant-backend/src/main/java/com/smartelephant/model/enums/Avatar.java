package com.smartelephant.model.enums;

import com.smartelephant.exception.ApiException;
import com.smartelephant.exception.ErrorCode;

import java.util.Arrays;
import java.util.Optional;

/**
 * Child avatar: an animal portrait with its own circle color (the color lives in the frontend CSS).
 * Must match AVATAR_IDS in frontend/src/data/avatars/avatars.ts; the order is the order in the picker grid.
 * The elephant is not here on purpose: she is the host.
 */
public enum Avatar {
    FOX("fox"),
    WOLF("wolf"),
    CHIPMUNK("chipmunk"),
    BEAR("bear"),
    SNAIL("snail"),
    PANDA("panda"),
    COCKATOO("cockatoo"),
    RHINO("rhino"),
    CAMEL("camel"),
    MONKEY("monkey"),
    HEDGEHOG("hedgehog"),
    OWL("owl");

    private final String code;

    Avatar(String code) {
        this.code = code;
    }

    /** Code used in the API and stored in children.avatar, e.g. "fox". */
    public String getCode() {
        return code;
    }

    /** "fox" -> FOX; empty for null or an unknown code. */
    public static Optional<Avatar> fromCode(String code) {
        if (code == null) {
            return Optional.empty();
        }
        String trimmed = code.trim();
        return Arrays.stream(values()).filter(avatar -> avatar.code.equalsIgnoreCase(trimmed)).findFirst();
    }

    /** Like fromCode, but an unknown code from a client is a 400 INVALID_AVATAR. */
    public static Avatar parse(String code) {
        return fromCode(code).orElseThrow(
                () -> new ApiException(ErrorCode.INVALID_AVATAR, "Unknown avatar: " + code));
    }
}
