import { useChildLanguage } from "../../app/session/useChildLanguage";
import { languageOptions, useI18n } from "../../shared/i18n";
import "./LanguageSegments.css";

/**
 * The three languages side by side in a white pill (welcome screen). Every name is written in its own
 * language and script, whatever the interface language is, so a parent finds theirs at once.
 */
export function LanguageSegments() {
  const { t } = useI18n();
  const { language, changeLanguage } = useChildLanguage();

  return (
    <div aria-label={t("welcome.language")} className="language-segments" role="group">
      {languageOptions.map((option) => (
        <button
          aria-pressed={option.code === language}
          className="language-segments__item"
          dir={option.direction}
          key={option.code}
          lang={option.code}
          onClick={() => changeLanguage(option.code)}
          type="button"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export default LanguageSegments;
