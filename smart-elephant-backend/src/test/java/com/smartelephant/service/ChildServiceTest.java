package com.smartelephant.service;

import com.smartelephant.exception.ApiException;
import com.smartelephant.exception.ErrorCode;
import com.smartelephant.model.enums.Avatar;
import com.smartelephant.repository.ChildRepository;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ChildServiceTest {

    private static final long PARENT = 7L;
    private static final long MASHA = 1L;

    private final ChildRepository childRepository = mock(ChildRepository.class);
    private final ChildService service = new ChildService(childRepository);

    @Test
    void newChildCannotTakeASiblingsAvatar() {
        when(childRepository.existsByParentIdAndAvatar(PARENT, Avatar.FOX)).thenReturn(true);

        assertThatThrownBy(() -> service.ensureAvatarFree(PARENT, Avatar.FOX, null))
                .isInstanceOf(ApiException.class)
                .extracting(ex -> ((ApiException) ex).getCode())
                .isEqualTo(ErrorCode.AVATAR_TAKEN);
    }

    @Test
    void newChildMayTakeAFreeAvatar() {
        when(childRepository.existsByParentIdAndAvatar(PARENT, Avatar.OWL)).thenReturn(false);

        assertThatCode(() -> service.ensureAvatarFree(PARENT, Avatar.OWL, null)).doesNotThrowAnyException();
    }

    @Test
    void editedChildKeepsItsOwnAvatar() {
        // Masha already has the fox; only other children of the family are checked
        when(childRepository.existsByParentIdAndAvatarAndIdNot(PARENT, Avatar.FOX, MASHA)).thenReturn(false);

        assertThatCode(() -> service.ensureAvatarFree(PARENT, Avatar.FOX, MASHA)).doesNotThrowAnyException();
    }

    @Test
    void editedChildCannotTakeASiblingsAvatar() {
        when(childRepository.existsByParentIdAndAvatarAndIdNot(PARENT, Avatar.BEAR, MASHA)).thenReturn(true);

        assertThatThrownBy(() -> service.ensureAvatarFree(PARENT, Avatar.BEAR, MASHA))
                .isInstanceOf(ApiException.class);
    }
}
