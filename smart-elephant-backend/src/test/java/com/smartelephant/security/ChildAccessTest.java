package com.smartelephant.security;

import com.smartelephant.exception.ResourceNotFoundException;
import com.smartelephant.model.entity.Child;
import com.smartelephant.model.entity.Parent;
import com.smartelephant.repository.ChildRepository;
import com.smartelephant.repository.GameSessionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ChildAccessTest {

    private static final long MY_FAMILY = 7L;
    private static final long OTHER_FAMILY = 8L;

    private final ChildRepository childRepository = mock(ChildRepository.class);
    private final GameSessionRepository gameSessionRepository = mock(GameSessionRepository.class);
    private final CurrentVisitor visitor = mock(CurrentVisitor.class);
    private final ChildAccess access = new ChildAccess(childRepository, gameSessionRepository, visitor);

    private final Child masha = child(1L, MY_FAMILY);
    private final Child neighbour = child(2L, OTHER_FAMILY);
    private final Child myGuest = guest(10L);
    private final Child otherGuest = guest(11L);

    @BeforeEach
    void setUp() {
        for (Child child : new Child[]{masha, neighbour, myGuest, otherGuest}) {
            when(childRepository.findById(child.getId())).thenReturn(Optional.of(child));
        }
        when(visitor.parentId()).thenReturn(Optional.empty());
        when(visitor.guestChildId()).thenReturn(Optional.empty());
    }

    @Test
    void parentSeesOwnChildOnly() {
        when(visitor.parentId()).thenReturn(Optional.of(MY_FAMILY));

        assertThat(access.requireChild(1L)).isSameAs(masha);
        assertThatThrownBy(() -> access.requireChild(2L)).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void guestSeesOnlyTheGuestOfItsSession() {
        when(visitor.guestChildId()).thenReturn(Optional.of(10L));

        assertThat(access.requireChild(10L)).isSameAs(myGuest);
        assertThatThrownBy(() -> access.requireChild(11L)).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> access.requireChild(1L)).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void anonymousVisitorSeesNobody() {
        assertThatThrownBy(() -> access.requireChild(1L)).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> access.requireChild(10L)).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> access.requireChild(null)).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void someoneElsesChildLooksLikeAMissingOne() {
        when(visitor.parentId()).thenReturn(Optional.of(MY_FAMILY));
        when(childRepository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> access.requireChild(2L)).hasMessage("Child not found: 2");
        assertThatThrownBy(() -> access.requireChild(999L)).hasMessage("Child not found: 999");
    }

    @Test
    void parentAfterRegistrationStillPlaysAsTheSessionsGuest() {
        // Registered in the middle of a guest game: the guest becomes a profile only in step 4b
        when(visitor.parentId()).thenReturn(Optional.of(MY_FAMILY));
        when(visitor.guestChildId()).thenReturn(Optional.of(10L));

        assertThat(access.requireChild(10L)).isSameAs(myGuest);
    }

    @Test
    void gameIsCheckedThroughItsChild() {
        when(visitor.parentId()).thenReturn(Optional.of(MY_FAMILY));
        when(gameSessionRepository.findChildIdById(100L)).thenReturn(Optional.of(1L));
        when(gameSessionRepository.findChildIdById(200L)).thenReturn(Optional.of(2L));
        when(gameSessionRepository.findChildIdById(300L)).thenReturn(Optional.empty());

        assertThatCode(() -> access.requireGameSession(100L)).doesNotThrowAnyException();
        assertThatThrownBy(() -> access.requireGameSession(200L)).hasMessage("Game session not found: 200");
        assertThatThrownBy(() -> access.requireGameSession(300L)).hasMessage("Game session not found: 300");
    }

    private static Child child(Long id, Long parentId) {
        Parent parent = Parent.builder().id(parentId).build();
        return Child.builder().id(id).parent(parent).guest(false).language("ru").build();
    }

    private static Child guest(Long id) {
        return Child.builder().id(id).guest(true).language("ru").build();
    }
}
