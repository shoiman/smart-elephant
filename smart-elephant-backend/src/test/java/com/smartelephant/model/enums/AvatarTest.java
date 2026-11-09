package com.smartelephant.model.enums;

import com.smartelephant.exception.ApiException;
import com.smartelephant.exception.ErrorCode;
import org.junit.jupiter.api.Test;

import java.util.Arrays;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class AvatarTest {

    @Test
    void twelveAvatarsInThePickerOrderWithoutTheElephant() {
        assertThat(Arrays.stream(Avatar.values()).map(Avatar::getCode)).containsExactly(
                "fox", "wolf", "chipmunk", "bear", "snail", "panda",
                "cockatoo", "rhino", "camel", "monkey", "hedgehog", "owl");
    }

    @Test
    void codeFitsTheDatabaseColumn() {
        assertThat(Avatar.values()).allSatisfy(avatar -> assertThat(avatar.getCode()).hasSizeLessThanOrEqualTo(50));
    }

    @Test
    void parsesCodesIgnoringCaseAndSpaces() {
        assertThat(Avatar.parse("fox")).isEqualTo(Avatar.FOX);
        assertThat(Avatar.parse(" Owl ")).isEqualTo(Avatar.OWL);
    }

    @Test
    void unknownCodeIsInvalidAvatar() {
        for (String code : new String[]{"elephant", "", null}) {
            assertThatThrownBy(() -> Avatar.parse(code))
                    .isInstanceOf(ApiException.class)
                    .extracting(ex -> ((ApiException) ex).getCode())
                    .isEqualTo(ErrorCode.INVALID_AVATAR);
        }
    }

    @Test
    void converterStoresTheCode() {
        AvatarConverter converter = new AvatarConverter();
        assertThat(converter.convertToDatabaseColumn(Avatar.CHIPMUNK)).isEqualTo("chipmunk");
        assertThat(converter.convertToEntityAttribute("chipmunk")).isEqualTo(Avatar.CHIPMUNK);
        assertThat(converter.convertToDatabaseColumn(null)).isNull();
        assertThat(converter.convertToEntityAttribute(null)).isNull();
    }
}
