/**
 * Game Service
 * API calls for game management (start, end)
 */

import { httpClient } from './http-client';
import { ENDPOINTS } from './api-config';
import type {
  GameStartRequest,
  GameStartResponse,
  GameEndResponse,
} from './api-types';

export class GameService {
  /**
   * Start a new game session for a child
   *
   * POST /games/start
   */
  static async startGame(request: GameStartRequest): Promise<GameStartResponse> {
    return httpClient.post<GameStartResponse>(ENDPOINTS.games.start, request);
  }

  /**
   * End a game session
   *
   * POST /games/{sessionId}/end
   */
  static async endGame(sessionId: number): Promise<GameEndResponse> {
    return httpClient.post<GameEndResponse>(ENDPOINTS.games.end(sessionId));
  }
}

export default GameService;
