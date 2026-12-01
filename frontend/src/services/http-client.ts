/**
 * HTTP Client
 * Base class for making API requests with error handling, retries, and caching
 */

import { API_CONFIG, DEFAULT_HEADERS } from './api-config';

// Local error response interface: {status, error, code, message} from the backend
interface ApiErrorResponse {
  error?: string;
  message?: string;
  status?: number;
  code?: string;
}

/** Methods that change data: they need the CSRF header and are never repeated automatically */
const MUTATING_METHODS: ReadonlySet<string> = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

const CSRF_COOKIE = 'XSRF-TOKEN';
const CSRF_HEADER = 'X-XSRF-TOKEN';

/** Answers that depend on who is logged in: never cached, so a new login never sees the old data */
const UNCACHED_PREFIXES = ['/auth', '/children', '/progress'];

export class HttpClientError extends Error {
  status: number;
  response: unknown;
  /** Stable error code from the backend body (e.g. "EMAIL_TAKEN"); the UI shows its text by this code */
  code: string | undefined;

  constructor(status: number, response: unknown, message: string) {
    super(message);
    this.status = status;
    this.response = response;
    this.code = HttpClientError.readCode(response);
    this.name = 'HttpClientError';
  }

  private static readCode(response: unknown): string | undefined {
    if (typeof response !== 'object' || response === null || !('code' in response)) return undefined;
    return typeof response.code === 'string' ? response.code : undefined;
  }
}

/** 403 without an error code: Spring's CSRF filter (our own refusals always carry a code, e.g. WRONG_PASSWORD) */
function isCsrfRejection(error: unknown): boolean {
  return error instanceof HttpClientError && error.status === 403 && error.code === undefined;
}

/** No connection to the server or the request timed out (the user can simply try again) */
export class NetworkError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'NetworkError';
  }
}

/** Removes the CSRF cookie (the server sets a fresh one on its next answer); the cookie is readable by script on purpose */
function expireCsrfCookie(): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${CSRF_COOKIE}=; Max-Age=0; path=/`;
}

/** Value of the CSRF cookie, or null when the server has not set it yet */
function readCsrfCookie(): string | null {
  if (typeof document === 'undefined') return null;
  for (const part of document.cookie.split(';')) {
    const [name, ...value] = part.trim().split('=');
    if (name === CSRF_COOKIE) return decodeURIComponent(value.join('='));
  }
  return null;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  body?: unknown;
  headers?: Record<string, string>;
  timeout?: number;
  retries?: number;
  cache?: boolean;
}

/**
 * Simple in-memory cache with TTL support
 */
class SimpleCache {
  private cache: Map<string, { data: unknown; expires: number }> = new Map();

  set(key: string, data: unknown, ttlMs: number): void {
    this.cache.set(key, {
      data,
      expires: Date.now() + ttlMs,
    });
  }

  /** The caller knows the type: it is the same request that stored the entry */
  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expires) {
      this.cache.delete(key);
      return null;
    }

    return entry.data as T;
  }

  has(key: string): boolean {
    return this.get(key) !== null;
  }

  clear(): void {
    this.cache.clear();
  }
}

/**
 * HTTP Client with retry logic, caching, and error handling
 */
export class HttpClient {
  private cache: SimpleCache;
  private baseUrl: string;
  /** One shared "get the CSRF cookie" request, so parallel first POSTs do not each send their own */
  private csrfBootstrap: Promise<void> | null = null;

  constructor(baseUrl?: string) {
    this.baseUrl = baseUrl || API_CONFIG.BASE_URL;
    this.cache = new SimpleCache();
  }

  /**
   * Make HTTP request with retry and caching
   */
  async request<T>(
    endpoint: string,
    options: RequestOptions = {}
  ): Promise<T> {
    const {
      method = 'GET',
      body,
      headers = {},
      timeout = 10000,
      retries = API_CONFIG.RETRY.maxAttempts,
      cache = true,
    } = options;

    const url = this.buildUrl(endpoint);
    const cacheKey = `${method}:${url}`;

    const cacheable = method === 'GET' && cache && !this.isUncached(endpoint);

    // Check cache for GET requests
    if (cacheable && this.cache.has(cacheKey)) {
      return this.cache.get<T>(cacheKey) as T;
    }

    // Retry logic with exponential backoff. "retries" is the number of attempts;
    // at least one request is always sent (retries: 0 used to send nothing at all).
    // A request that changes data is sent once: repeating a POST after a lost answer
    // could store the same answer twice.
    const attempts = MUTATING_METHODS.has(method) ? 1 : Math.max(1, retries);
    let lastError: Error | null = null;
    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        const data = await this.fetchWithCsrfRecovery<T>(url, {
          method,
          body,
          headers,
          timeout,
        });

        // Cache successful GET responses
        if (cacheable) {
          const ttl = this.getCacheTtl(endpoint);
          this.cache.set(cacheKey, data, ttl);
        }

        return data;
      } catch (error) {
        lastError = error as Error;

        // Don't retry on client errors (4xx)
        if (error instanceof HttpClientError && error.status >= 400 && error.status < 500) {
          throw error;
        }

        // Wait before retry with exponential backoff
        if (attempt < attempts) {
          const delay = Math.pow(
            API_CONFIG.RETRY.backoffMultiplier,
            attempt - 1
          ) * API_CONFIG.RETRY.delayMs;
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }
    }

    throw lastError || new Error('Request failed after retries');
  }

  /**
   * GET request
   */
  async get<T>(endpoint: string, options: Omit<RequestOptions, 'method'> = {}): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'GET' });
  }

  /**
   * POST request
   */
  async post<T>(
    endpoint: string,
    body?: unknown,
    options: Omit<RequestOptions, 'method' | 'body'> = {}
  ): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'POST', body });
  }

  /**
   * PUT request
   */
  async put<T>(
    endpoint: string,
    body?: unknown,
    options: Omit<RequestOptions, 'method' | 'body'> = {}
  ): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'PUT', body });
  }

  /**
   * PATCH request
   */
  async patch<T>(
    endpoint: string,
    body?: unknown,
    options: Omit<RequestOptions, 'method' | 'body'> = {}
  ): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'PATCH', body });
  }

  /**
   * DELETE request
   */
  async delete<T>(
    endpoint: string,
    options: Omit<RequestOptions, 'method'> = {}
  ): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'DELETE' });
  }

  /**
   * Build full URL from endpoint
   */
  private buildUrl(endpoint: string): string {
    if (endpoint.startsWith('http')) {
      return endpoint;
    }
    return `${this.baseUrl}${endpoint}`;
  }

  /**
   * Perform actual fetch with timeout
   */
  private async fetch<T>(
    url: string,
    options: {
      method: string;
      body?: unknown;
      headers: Record<string, string>;
      timeout: number;
    }
  ): Promise<T> {
    const csrfHeaders = MUTATING_METHODS.has(options.method) ? await this.csrfHeaders() : {};

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), options.timeout);

    try {
      const response = await fetch(url, {
        method: options.method,
        // The session lives in an httpOnly cookie: send it with every request
        credentials: 'include',
        headers: {
          ...DEFAULT_HEADERS,
          ...csrfHeaders,
          ...options.headers,
        },
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        let errorData: ApiErrorResponse = {};
        try {
          errorData = await response.json();
        } catch {
          errorData = { message: response.statusText };
        }

        throw new HttpClientError(
          response.status,
          errorData,
          `HTTP ${response.status}: ${errorData.message || response.statusText}`
        );
      }

      // 204 and other empty answers (logout, delete) have no JSON to parse
      if (response.status === 204) return undefined as T;
      const text = await response.text();
      return (text.length > 0 ? JSON.parse(text) : undefined) as T;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof HttpClientError) {
        throw error;
      }

      // fetch() rejects with a TypeError when the network is down; browsers word it differently
      // ("Failed to fetch", "Load failed", "NetworkError when attempting..."), so the type is checked
      if (error instanceof TypeError) {
        throw new NetworkError('Network error: Failed to connect to server', { cause: error });
      }

      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new NetworkError(`Request timeout after ${options.timeout}ms`, { cause: error });
      }

      throw error;
    }
  }

  /**
   * Sends the request; if the server refuses a request that changes data because of its CSRF token (403 without
   * an error code, the answer of Spring's CSRF filter), the token is renewed and the request is sent once more.
   * That is safe to repeat: the filter rejects the request before any controller runs, so nothing was done.
   * Only once: a second 403 is shown as an error. The token can be missing or wrong when the cookie was
   * cleared or rotated meanwhile (another tab, a cleaned browser, a lost answer of the first GET /auth/me).
   */
  private async fetchWithCsrfRecovery<T>(
    url: string,
    options: { method: string; body?: unknown; headers: Record<string, string>; timeout: number }
  ): Promise<T> {
    try {
      return await this.fetch<T>(url, options);
    } catch (error) {
      if (!MUTATING_METHODS.has(options.method) || !isCsrfRejection(error) || !(await this.renewCsrfToken())) {
        throw error;
      }
      return this.fetch<T>(url, options);
    }
  }

  /** Forgets the token and asks the server for a new one; false when no token came (cookies are blocked) */
  private async renewCsrfToken(): Promise<boolean> {
    expireCsrfCookie();
    await this.ensureCsrfCookie();
    return readCsrfCookie() !== null;
  }

  /**
   * CSRF header for a request that changes data. The backend sets the XSRF-TOKEN cookie on any answer,
   * so if it is missing we first ask GET /auth/me (401 is fine, the cookie comes anyway).
   */
  private async csrfHeaders(): Promise<Record<string, string>> {
    let token = readCsrfCookie();
    if (!token) {
      await this.ensureCsrfCookie();
      token = readCsrfCookie();
    }
    return token ? { [CSRF_HEADER]: token } : {};
  }

  private ensureCsrfCookie(): Promise<void> {
    if (!this.csrfBootstrap) {
      this.csrfBootstrap = this.fetch<unknown>(this.buildUrl('/auth/me'), {
        method: 'GET',
        headers: {},
        timeout: 10000,
      })
        // Any outcome is fine here; if the cookie did not come, the real request gets its own error
        .then(() => undefined, () => undefined)
        .finally(() => {
          this.csrfBootstrap = null;
        });
    }
    return this.csrfBootstrap;
  }

  private isUncached(endpoint: string): boolean {
    return UNCACHED_PREFIXES.some((prefix) => endpoint.startsWith(prefix));
  }

  /**
   * Determine cache TTL based on endpoint
   */
  private getCacheTtl(endpoint: string): number {
    if (endpoint.includes('/animals')) return 7 * 24 * 60 * 60 * 1000; // 7 days
    if (endpoint.includes('/progress')) return 60 * 60 * 1000; // 1 hour
    if (endpoint.includes('/questions')) return 24 * 60 * 60 * 1000; // 1 day
    return 60 * 1000; // 1 minute default
  }

  /**
   * Clear all cached data
   */
  clearCache(): void {
    this.cache.clear();
  }
}

/**
 * Singleton HTTP client instance
 */
export const httpClient = new HttpClient();

export default httpClient;
