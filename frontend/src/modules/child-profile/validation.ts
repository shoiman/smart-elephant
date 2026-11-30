import type { ApiErrorCode } from "../../services/api-types";

/** Same limit as the backend (ChildService): counted in characters, not in UTF-16 units */
export const MAX_NAME_LENGTH = 30;

/** Number of characters as the person counts them (an emoji is one) */
export function nameLength(name: string): number {
  return [...name.trim()].length;
}

/** The problem as the backend's error code, so one place turns client and server problems into a text. Null when fine. */
export function checkName(name: string): ApiErrorCode | null {
  const length = nameLength(name);
  if (length === 0) return "NAME_REQUIRED";
  return length > MAX_NAME_LENGTH ? "NAME_TOO_LONG" : null;
}

/**
 * The birth date is optional, but a month alone is not a date, and the month of the current year cannot
 * be in the future (the backend refuses both).
 *
 * @param month "1".."12" or "" for none
 * @param year  a year or "" for none
 */
export function checkBirthDate(month: string, year: string, now: Date = new Date()): ApiErrorCode | null {
  if (month !== "" && year === "") return "INVALID_BIRTH_DATE";
  if (year !== "" && month !== "" && Number(year) === now.getFullYear() && Number(month) > now.getMonth() + 1) {
    return "INVALID_BIRTH_DATE";
  }
  return null;
}
