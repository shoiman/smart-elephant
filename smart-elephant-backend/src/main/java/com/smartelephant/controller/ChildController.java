package com.smartelephant.controller;

import com.smartelephant.model.dto.ChildProfileRequest;
import com.smartelephant.model.dto.ChildResponse;
import com.smartelephant.model.dto.ChildSettingsRequest;
import com.smartelephant.model.dto.StarsResponse;
import com.smartelephant.security.ChildAccess;
import com.smartelephant.security.CurrentVisitor;
import com.smartelephant.security.ParentPrincipal;
import com.smartelephant.service.ChildService;
import com.smartelephant.service.GuestService;
import com.smartelephant.service.StarsService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Child profiles.
 * List / create / edit / delete: only a logged-in parent (SecurityConfig), only own children.
 * Reading one child and its stars: own child or the session's guest (ChildAccess -> 404 otherwise).
 */
@RestController
@RequestMapping("/children")
@RequiredArgsConstructor
@Slf4j
public class ChildController {

    private final ChildAccess childAccess;
    private final ChildService childService;
    private final StarsService starsService;
    private final CurrentVisitor currentVisitor;

    /**
     * The family's children, oldest first
     * GET /api/children
     */
    @GetMapping
    public List<ChildResponse> listChildren(@AuthenticationPrincipal ParentPrincipal parent) {
        return childService.listChildren(parent.parentId());
    }

    /**
     * Create a profile; a guest of this session becomes this child together with its stars
     * POST /api/children  {name, avatar, birthYear?, birthMonth?, language?}
     */
    @PostMapping
    public ResponseEntity<ChildResponse> createChild(@AuthenticationPrincipal ParentPrincipal parent,
                                                     @RequestBody ChildProfileRequest body,
                                                     HttpServletRequest request) {
        Long guestChildId = currentVisitor.guestChildId().orElse(null);
        ChildResponse child = childService.createChild(parent.parentId(), guestChildId, body);
        if (guestChildId != null) {
            // The guest is now a real profile (or was already gone): the session has no guest any more
            HttpSession session = request.getSession(false);
            if (session != null) {
                session.removeAttribute(GuestService.GUEST_CHILD_ATTRIBUTE);
            }
        }
        log.info("POST /children -> id={}", child.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(child);
    }

    /**
     * Get child by ID
     * GET /api/children/{id}
     */
    @GetMapping("/{id}")
    public ResponseEntity<ChildResponse> getChild(@PathVariable Long id) {
        log.info("GET /children/{}", id);
        return ResponseEntity.ok(childService.toResponse(childAccess.requireChild(id)));
    }

    /**
     * Edit name, avatar, birth date (and language, if given)
     * PUT /api/children/{id}
     */
    @PutMapping("/{id}")
    public ChildResponse updateChild(@AuthenticationPrincipal ParentPrincipal parent,
                                     @PathVariable Long id,
                                     @RequestBody ChildProfileRequest body) {
        log.info("PUT /children/{}", id);
        return childService.updateChild(parent.parentId(), id, body);
    }

    /**
     * Delete the profile with all its games and stars
     * DELETE /api/children/{id}
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteChild(@AuthenticationPrincipal ParentPrincipal parent, @PathVariable Long id) {
        log.info("DELETE /children/{}", id);
        childService.deleteChild(parent.parentId(), id);
        return ResponseEntity.noContent().build();
    }

    /**
     * Language flags and the level on the main screen; works for the session's guest too
     * PATCH /api/children/{id}/settings  {language?, answerLevel?}
     */
    @PatchMapping("/{id}/settings")
    public ChildResponse updateSettings(@PathVariable Long id, @RequestBody ChildSettingsRequest body) {
        log.info("PATCH /children/{}/settings language={} level={}", id, body.language(), body.answerLevel());
        return childService.updateSettings(childAccess.requireChild(id), body);
    }

    /**
     * The child's "My stars" screen: today's stars, the album, the next animals
     * GET /api/children/{id}/stars?tz=Asia/Jerusalem
     */
    @GetMapping("/{id}/stars")
    public ResponseEntity<StarsResponse> getStars(@PathVariable Long id, @RequestParam(required = false) String tz) {
        log.info("GET /children/{}/stars tz={}", id, tz);
        childAccess.requireChild(id);
        return ResponseEntity.ok(starsService.getStars(id, tz));
    }
}
