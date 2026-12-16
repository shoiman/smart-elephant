import type { Language } from "../../shared/i18n";

/** How many years before the current one the list goes: this year and the 10 before it */
export const BIRTH_YEARS_BACK = 10;

/**
 * The years of the list, newest first. A profile saved earlier may hold a year outside the range
 * (the child grew up, or the list moved on): it is kept in the list so that editing never loses it.
 */
export function birthYearOptions(now: Date = new Date(), savedYear?: number | null): number[] {
  const current = now.getFullYear();
  const years = Array.from({ length: BIRTH_YEARS_BACK + 1 }, (_, index) => current - index);
  if (savedYear != null && !years.includes(savedYear)) {
    years.push(savedYear);
    years.sort((a, b) => b - a);
  }
  return years;
}

/** The twelve month names in the interface language, January first ("January" in en, "январь" in ru, ...) */
export function monthNames(language: Language): string[] {
  const format = new Intl.DateTimeFormat(language, { month: "long" });
  // Mid-month dates in a fixed year: no time zone can move them into another month
  return Array.from({ length: 12 }, (_, index) => format.format(new Date(2000, index, 15)));
}
