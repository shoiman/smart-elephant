import { useEffect, useRef } from "react";

import { languageOptions, useI18n } from "../../shared/i18n";
import { useSession } from "./useSession";

/**
 * Shows the interface in the language of the child who plays: when a child is chosen (or restored at
 * start-up) its saved language is applied once. After that the language menu is in charge, so a later
 * answer from the server cannot flip the screen back while someone is choosing.
 */
export function ChildLanguageSync() {
  const { setLanguage } = useI18n();
  const { currentChild } = useSession();
  const childId = currentChild?.id ?? null;
  const childLanguage = currentChild?.language;
  const appliedFor = useRef<number | null>(null);

  useEffect(() => {
    if (childId === null) {
      appliedFor.current = null;
      return;
    }
    if (appliedFor.current === childId) return;
    appliedFor.current = childId;

    const supported = languageOptions.find((option) => option.code === childLanguage);
    if (supported) setLanguage(supported.code);
  }, [childId, childLanguage, setLanguage]);

  return null;
}
