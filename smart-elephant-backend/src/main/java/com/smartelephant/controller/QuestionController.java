package com.smartelephant.controller;

import com.smartelephant.model.dto.AnswerCheckRequest;
import com.smartelephant.model.dto.AnswerCheckResponse;
import com.smartelephant.model.dto.QuestionResponse;
import com.smartelephant.model.entity.Child;
import com.smartelephant.security.ChildAccess;
import com.smartelephant.service.GameService;
import com.smartelephant.service.QuestionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * REST API Controller for question management.
 * Errors are turned into JSON by GlobalExceptionHandler (404 for someone else's child).
 */
@RestController
@RequestMapping("/questions")
@RequiredArgsConstructor
@Slf4j
public class QuestionController {

    private final QuestionService questionService;
    private final ChildAccess childAccess;
    private final GameService gameService;

    /**
     * Get next question for a child
     * GET /api/questions/next?childId={childId}&language={he|ru|uk}&level={toddler|middle|older}
     * language is optional; without it the child's profile language is used.
     * level is optional; the "what is special about it" question is asked only on "older"
     * animal and asked are optional: the animal of the current game and the topics already asked about it
     * ("NAME,COLOR"). Without them a new animal starts with "Who is this?".
     */
    @GetMapping("/next")
    public ResponseEntity<QuestionResponse> getNextQuestion(
            @RequestParam Long childId,
            @RequestParam(required = false) String language,
            @RequestParam(required = false) String level,
            @RequestParam(required = false) String animal,
            @RequestParam(required = false) String asked) {
        log.info("GET /questions/next?childId={}&language={}&level={}&animal={}&asked={}",
                childId, language, level, animal, asked);

        Child child = childAccess.requireChild(childId);
        return ResponseEntity.ok(questionService.generateNextQuestion(child, language, level, animal, asked));
    }

    /**
     * Check an answer without recording it (toddler's "now say the word" step).
     * Not tied to a child, so no owner check.
     * POST /api/questions/check
     */
    @PostMapping("/check")
    public ResponseEntity<AnswerCheckResponse> checkAnswer(@RequestBody AnswerCheckRequest request) {
        log.info("POST /questions/check - animalId: {}, topic: {}", request.getAnimalId(), request.getTopic());
        return ResponseEntity.ok(gameService.checkAnswer(request));
    }
}
