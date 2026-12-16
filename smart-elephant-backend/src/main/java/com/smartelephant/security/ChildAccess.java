package com.smartelephant.security;

import com.smartelephant.exception.ResourceNotFoundException;
import com.smartelephant.model.entity.Child;
import com.smartelephant.repository.ChildRepository;
import com.smartelephant.repository.GameSessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * Owner check for every endpoint that works with a child.
 * A child is accessible to its own parent and, if it is a guest, to the session that started it.
 * Anything else answers 404 (not 403), so nobody can find out which ids exist by trying them.
 */
@Component
@RequiredArgsConstructor
public class ChildAccess {

    private final ChildRepository childRepository;
    private final GameSessionRepository gameSessionRepository;
    private final CurrentVisitor currentVisitor;

    /**
     * The child, if the current visitor may use it.
     *
     * @throws ResourceNotFoundException when the child does not exist or belongs to someone else
     */
    public Child requireChild(Long childId) {
        if (childId == null) {
            throw new ResourceNotFoundException("Child not found: null");
        }
        return childRepository.findById(childId)
                .filter(this::canAccess)
                .orElseThrow(() -> new ResourceNotFoundException("Child not found: " + childId));
    }

    /**
     * Checks that the game belongs to a child the current visitor may use.
     *
     * @throws ResourceNotFoundException when the game does not exist or belongs to someone else's child
     */
    public void requireGameSession(Long gameSessionId) {
        Long childId = gameSessionId == null ? null : gameSessionRepository.findChildIdById(gameSessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Game session not found: " + gameSessionId));
        try {
            requireChild(childId);
        } catch (ResourceNotFoundException e) {
            // Same answer as for a missing game: do not reveal that the game exists
            throw new ResourceNotFoundException("Game session not found: " + gameSessionId);
        }
    }

    boolean canAccess(Child child) {
        // getParent().getId() does not load the parent: the id is known to the lazy proxy
        boolean ownChild = child.getParent() != null && currentVisitor.parentId()
                .map(parentId -> parentId.equals(child.getParent().getId()))
                .orElse(false);
        boolean ownGuest = child.isGuest() && currentVisitor.guestChildId()
                .map(guestId -> guestId.equals(child.getId()))
                .orElse(false);
        return ownChild || ownGuest;
    }
}
