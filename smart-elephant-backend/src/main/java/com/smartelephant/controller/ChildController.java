package com.smartelephant.controller;

import com.smartelephant.model.dto.ChildResponse;
import com.smartelephant.model.dto.StarsResponse;
import com.smartelephant.service.ChildService;
import com.smartelephant.service.StarsService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * REST API Controller for child profiles.
 * Create / edit / delete and "my children" come with the auth step (only the parent's own children).
 */
@RestController
@RequestMapping("/children")
@RequiredArgsConstructor
@Slf4j
public class ChildController {

    private final ChildService childService;
    private final StarsService starsService;

    /**
     * Get child by ID
     * GET /api/children/{id}
     */
    @GetMapping("/{id}")
    public ResponseEntity<ChildResponse> getChild(@PathVariable Long id) {
        log.info("GET /children/{}", id);
        return ResponseEntity.ok(childService.getChildById(id));
    }

    /**
     * The child's "My stars" screen: today's stars, the album, the next animals
     * GET /api/children/{id}/stars?tz=Asia/Jerusalem
     */
    @GetMapping("/{id}/stars")
    public ResponseEntity<StarsResponse> getStars(@PathVariable Long id, @RequestParam(required = false) String tz) {
        log.info("GET /children/{}/stars tz={}", id, tz);
        return ResponseEntity.ok(starsService.getStars(id, tz));
    }
}
