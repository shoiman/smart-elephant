/**
 * API Configuration
 * Centralized configuration for backend API communication
 */

export const API_CONFIG = {
  // Same-origin path: in dev the Vite proxy forwards /api to the backend, in production Caddy does.
  // Same origin is what lets the session and CSRF cookies work without CORS tricks.
  BASE_URL: import.meta.env.VITE_API_URL || '/api',

  // Default request timeout (ms)
  TIMEOUT: 30000,

  // Retry configuration
  RETRY: {
    maxAttempts: 3,
    delayMs: 1000,
    backoffMultiplier: 2,
  },

  // Cache configuration
  CACHE: {
    enabled: true,
    ttl: {
      animals: 7 * 24 * 60 * 60 * 1000, // 7 days
      progress: 60 * 60 * 1000, // 1 hour
      questions: 24 * 60 * 60 * 1000, // 1 day
    },
  },
};

/**
 * HTTP Headers
 */
export const DEFAULT_HEADERS: HeadersInit = {
  'Content-Type': 'application/json',
  'Accept': 'application/json',
};

/**
 * API Endpoints
 */
export const ENDPOINTS = {
  // Game Management
  games: {
    start: '/games/start',
    end: (sessionId: number) => `/games/${sessionId}/end`,
  },

  // Questions
  questions: {
    next: '/questions/next',
    answer: '/games/answer',
    // Checks a word without recording it (toddler's repeated word)
    check: '/questions/check',
  },

  // Azure audio for the host's lines (toddler level)
  audio: {
    hostLines: '/audio/host-lines',
  },

  // Parent account and guest
  auth: {
    me: '/auth/me',
    register: '/auth/register',
    login: '/auth/login',
    logout: '/auth/logout',
    guest: '/auth/guest',
    account: '/auth/account',
  },

  // Children
  children: {
    list: '/children',
    byId: (childId: number) => `/children/${childId}`,
    settings: (childId: number) => `/children/${childId}/settings`,
    // "My stars" screen; tz = the child's IANA time zone ("today" starts at midnight there)
    stars: (childId: number) => `/children/${childId}/stars`,
  },

  // Progress
  progress: {
    get: (childId: number) => `/progress/${childId}`,
  },

  // Animals
  animals: {
    list: '/animals',
    get: (id: number) => `/animals/${id}`,
  },
} as const;
