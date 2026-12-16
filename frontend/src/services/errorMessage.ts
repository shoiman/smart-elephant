/**
 * Turns a failed request into the text the person sees.
 * The text is chosen by the backend's error `code`, never by its message (messages are for logs).
 */

import type { TranslationKey } from '../shared/i18n/translations';
import type { ApiErrorCode } from './api-types';
import { HttpClientError, NetworkError } from './http-client';

/**
 * The text key of every code the backend can send. The keys are the designer's
 * (docs/for-designer/AUTH_TEXTS_DRAFT.md); the compiler checks that no code is forgotten.
 */
const ERROR_KEYS: Readonly<Record<ApiErrorCode, TranslationKey>> = {
  INVALID_EMAIL: 'auth.email.invalid',
  PASSWORD_TOO_SHORT: 'auth.password.tooShort',
  PASSWORD_TOO_LONG: 'auth.password.tooLong',
  CONSENT_REQUIRED: 'auth.consent.required',
  EMAIL_TAKEN: 'auth.email.taken',
  INVALID_CREDENTIALS: 'auth.login.invalid',
  TOO_MANY_ATTEMPTS: 'auth.login.tooManyAttempts',
  WRONG_PASSWORD: 'account.password.invalid',
  NAME_REQUIRED: 'child.name.required',
  NAME_TOO_LONG: 'child.name.tooLong',
  INVALID_AVATAR: 'child.avatar.taken',
  AVATAR_TAKEN: 'child.avatar.taken',
  INVALID_BIRTH_DATE: 'child.birth.invalid',
  TOO_MANY_CHILDREN: 'child.limit',
  // The designer has no text for these (nobody sees them in normal use): our own short ones
  NOT_LOGGED_IN: 'errors.NOT_LOGGED_IN',
  INVALID_LANGUAGE: 'errors.INVALID_LANGUAGE',
  INVALID_ANSWER_LEVEL: 'errors.INVALID_ANSWER_LEVEL',
};

export function isKnownErrorCode(code: string): code is ApiErrorCode {
  return Object.hasOwn(ERROR_KEYS, code);
}

/** The text key for a backend error code */
export function errorMessageKey(code: ApiErrorCode): TranslationKey {
  return ERROR_KEYS[code];
}

/** True when the request did not reach a working server: no connection, a timeout or a 5xx answer */
export function isConnectionProblem(error: unknown): boolean {
  return error instanceof NetworkError || (error instanceof HttpClientError && error.status >= 500);
}

/**
 * @param error anything a service call threw
 * @param t     the `t` function of useI18n()
 */
export function errorMessage(error: unknown, t: (key: TranslationKey) => string): string {
  if (isConnectionProblem(error)) {
    return t('common.network');
  }
  if (error instanceof HttpClientError && error.code !== undefined && isKnownErrorCode(error.code)) {
    return t(errorMessageKey(error.code));
  }
  return t('errors.UNKNOWN');
}
