/**
 * Turns a failed request into the text the person sees.
 * The text is chosen by the backend's error `code`, never by its message (messages are for logs).
 */

import type { TranslationKey } from '../shared/i18n/translations';
import type { ApiErrorCode } from './api-types';
import { HttpClientError, NetworkError } from './http-client';

/** Every known code has a text in he, ru and uk: the compiler checks that none is forgotten */
const ERROR_KEYS: Readonly<Record<ApiErrorCode, TranslationKey>> = {
  INVALID_EMAIL: 'errors.INVALID_EMAIL',
  PASSWORD_TOO_SHORT: 'errors.PASSWORD_TOO_SHORT',
  PASSWORD_TOO_LONG: 'errors.PASSWORD_TOO_LONG',
  CONSENT_REQUIRED: 'errors.CONSENT_REQUIRED',
  EMAIL_TAKEN: 'errors.EMAIL_TAKEN',
  INVALID_CREDENTIALS: 'errors.INVALID_CREDENTIALS',
  NOT_LOGGED_IN: 'errors.NOT_LOGGED_IN',
  TOO_MANY_ATTEMPTS: 'errors.TOO_MANY_ATTEMPTS',
  WRONG_PASSWORD: 'errors.WRONG_PASSWORD',
  NAME_REQUIRED: 'errors.NAME_REQUIRED',
  NAME_TOO_LONG: 'errors.NAME_TOO_LONG',
  INVALID_AVATAR: 'errors.INVALID_AVATAR',
  AVATAR_TAKEN: 'errors.AVATAR_TAKEN',
  INVALID_BIRTH_DATE: 'errors.INVALID_BIRTH_DATE',
  TOO_MANY_CHILDREN: 'errors.TOO_MANY_CHILDREN',
  INVALID_LANGUAGE: 'errors.INVALID_LANGUAGE',
  INVALID_ANSWER_LEVEL: 'errors.INVALID_ANSWER_LEVEL',
};

function isKnownCode(code: string): code is ApiErrorCode {
  return Object.hasOwn(ERROR_KEYS, code);
}

/**
 * @param error anything a service call threw
 * @param t     the `t` function of useI18n()
 */
export function errorMessage(error: unknown, t: (key: TranslationKey) => string): string {
  if (error instanceof NetworkError) {
    return t('errors.NETWORK');
  }
  if (error instanceof HttpClientError && error.code !== undefined && isKnownCode(error.code)) {
    return t(ERROR_KEYS[error.code]);
  }
  return t('errors.UNKNOWN');
}
