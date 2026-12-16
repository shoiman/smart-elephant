import type { ApiErrorCode } from "../../services/api-types";

/** Same limits as the backend (AuthService); the screen checks first, so a typo costs no round trip */
export const MIN_PASSWORD_LENGTH = 8;
/** BCrypt ignores everything after 72 bytes; a Cyrillic or Hebrew letter takes 2 bytes, so 36 such letters fit */
export const MAX_PASSWORD_BYTES = 72;
export const MAX_EMAIL_LENGTH = 254;

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const encoder = new TextEncoder();

/** The problem as the backend's error code, so one place turns both kinds into a text. Null when fine. */
export function checkEmail(email: string): ApiErrorCode | null {
  const trimmed = email.trim();
  return EMAIL.test(trimmed) && trimmed.length <= MAX_EMAIL_LENGTH ? null : "INVALID_EMAIL";
}

/** Length in characters (not UTF-16 units: an emoji is one character) and in bytes. Null when fine. */
export function checkPassword(password: string): ApiErrorCode | null {
  if ([...password].length < MIN_PASSWORD_LENGTH) return "PASSWORD_TOO_SHORT";
  if (encoder.encode(password).length > MAX_PASSWORD_BYTES) return "PASSWORD_TOO_LONG";
  return null;
}
