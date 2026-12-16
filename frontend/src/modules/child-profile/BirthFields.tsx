import { useId, type ReactNode } from "react";

import { FieldError } from "../../shared/components/FieldError";
import { useI18n } from "../../shared/i18n";
import { birthYearOptions, monthNames } from "./birthOptions";

interface BirthFieldsProps {
  readonly month: string;
  readonly year: string;
  readonly onMonthChange: (value: string) => void;
  readonly onYearChange: (value: string) => void;
  readonly error?: ReactNode;
  /** A year saved in the profile earlier that the list no longer reaches */
  readonly savedYear?: number | null;
}

/**
 * Month and year of birth: two lists side by side, both optional. The month names are written in the
 * interface language. No free typing, so there is no way to enter an impossible date.
 */
export function BirthFields({ month, year, onMonthChange, onYearChange, error, savedYear }: BirthFieldsProps) {
  const { t, language } = useI18n();
  const messageId = useId();
  const months = monthNames(language);
  const years = birthYearOptions(new Date(), savedYear);

  return (
    <fieldset className="birth">
      <legend className="birth__legend">
        {t("child.birth.label")} <span className="birth__optional">· {t("child.birth.optional")}</span>
      </legend>
      <div className="birth__row">
        <select
          aria-describedby={error ? messageId : undefined}
          aria-invalid={error ? true : undefined}
          aria-label={t("child.birth.month")}
          className={`birth__select ${month === "" ? "birth__select--empty" : ""}`.trim()}
          onChange={(event) => onMonthChange(event.target.value)}
          value={month}
        >
          <option value="">{t("child.birth.month")}</option>
          {months.map((label, index) => (
            <option key={label} value={String(index + 1)}>
              {label}
            </option>
          ))}
        </select>
        <select
          aria-describedby={error ? messageId : undefined}
          aria-invalid={error ? true : undefined}
          aria-label={t("child.birth.year")}
          className={`birth__select ${year === "" ? "birth__select--empty" : ""}`.trim()}
          onChange={(event) => onYearChange(event.target.value)}
          value={year}
        >
          <option value="">{t("child.birth.year")}</option>
          {years.map((value) => (
            <option key={value} value={String(value)}>
              {value}
            </option>
          ))}
        </select>
      </div>
      {error && <FieldError id={messageId}>{error}</FieldError>}
    </fieldset>
  );
}
