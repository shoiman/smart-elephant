/**
 * Auth Service
 * Parent account (register, login, logout, delete) and the guest of a session
 */

import { ENDPOINTS } from './api-config';
import { httpClient } from './http-client';
import type { Child, Language, LoginForm, Me, RegisterForm } from './api-types';

export class AuthService {
  /**
   * GET /auth/me - the logged-in parent and the children; 401 when nobody is logged in
   */
  static async me(): Promise<Me> {
    return httpClient.get<Me>(ENDPOINTS.auth.me, { retries: 1 });
  }

  /**
   * POST /auth/register - creates the account and logs the parent in
   */
  static async register(form: RegisterForm): Promise<Me> {
    return httpClient.post<Me>(ENDPOINTS.auth.register, form);
  }

  /**
   * POST /auth/login
   */
  static async login(form: LoginForm): Promise<Me> {
    return httpClient.post<Me>(ENDPOINTS.auth.login, form);
  }

  /**
   * POST /auth/logout - 204
   */
  static async logout(): Promise<void> {
    return httpClient.post<void>(ENDPOINTS.auth.logout);
  }

  /**
   * POST /auth/guest - the session's guest child; the same one on every later call
   */
  static async guest(language: Language): Promise<Child> {
    return httpClient.post<Child>(ENDPOINTS.auth.guest, { language });
  }

  /**
   * DELETE /auth/account - the password confirms that the parent means it; 204
   */
  static async deleteAccount(password: string): Promise<void> {
    return httpClient.request<void>(ENDPOINTS.auth.account, { method: 'DELETE', body: { password } });
  }
}

export default AuthService;
