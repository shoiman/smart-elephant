package com.smartelephant.controller;

import com.smartelephant.model.dto.GameStartRequest;
import com.smartelephant.model.dto.GameSessionResponse;
import com.smartelephant.model.dto.AnswerRequest;
import com.smartelephant.model.dto.AnswerResponse;
import com.smartelephant.security.ChildAccess;
import com.smartelephant.service.GameService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * REST API Controller for game management.
 * Only for the parent's own children or the session's guest (404 otherwise).
 * Errors are turned into JSON by GlobalExceptionHandler.
 */
@RestController
@RequestMapping("/games")
@RequiredArgsConstructor
@Slf4j
public class GameController {

    private final GameService gameService;
    private final ChildAccess childAccess;

    /**
     * Start a new game
     * POST /api/games/start
     */
    @PostMapping("/start")
    public ResponseEntity<GameSessionResponse> startGame(@RequestBody GameStartRequest request) {
        log.info("POST /games/start - childId: {}, numQuestions: {}", request.getChildId(), request.getNumQuestions());
        childAccess.requireChild(request.getChildId());
        GameSessionResponse response = gameService.startGame(request.getChildId(), request.getNumQuestions());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * Submit an answer
     * POST /api/games/answer
     */
    @PostMapping("/answer")
    public ResponseEntity<AnswerResponse> submitAnswer(@RequestBody AnswerRequest request) {
        log.info("POST /games/answer - sessionId: {}, animalId: {}", request.getGameSessionId(), request.getAnimalId());
        childAccess.requireGameSession(request.getGameSessionId());
        return ResponseEntity.ok(gameService.submitAnswer(request));
    }

    /**
     * End a game session
     * POST /api/games/{sessionId}/end
     */
    @PostMapping("/{sessionId}/end")
    public ResponseEntity<GameSessionResponse> endGame(@PathVariable Long sessionId) {
        log.info("POST /games/{}/end - ending session", sessionId);
        childAccess.requireGameSession(sessionId);
        return ResponseEntity.ok(gameService.endGame(sessionId));
    }
}
