import { useCallback, useRef, useState } from "react";

import ChildrenService from "../../services/childrenService";
import { errorMessage } from "../../services/errorMessage";
import { useI18n, type Language } from "../../shared/i18n";
import { useSession } from "./useSession";

export interface ChildLanguage {
  readonly language: Language;
  readonly changeLanguage: (next: Language) => void;
  /** Text for the person when the server did not accept the change (the language is already back); null otherwise */
  readonly error: string | null;
}

/**
 * Language choice for the language menu. With a child the choice is saved on the server (each child has
 * its own language); without one (the welcome screen) it only changes this device.
 * The screen changes at once; if the server says no, the previous language comes back and an error is shown.
 */
export function useChildLanguage(): ChildLanguage {
  const { language, setLanguage, t } = useI18n();
  const { currentChild, updateChild } = useSession();
  const [failure, setFailure] = useState<unknown>(null);
  /** Number of the latest request: an older answer must not undo a newer choice */
  const latestRequest = useRef(0);
  const childId = currentChild?.id ?? null;

  const changeLanguage = useCallback(
    (next: Language) => {
      if (next === language) return;
      setFailure(null);
      setLanguage(next);
      if (childId === null) return;

      const previous = language;
      const request = ++latestRequest.current;
      ChildrenService.updateSettings(childId, { language: next })
        .then(updateChild)
        .catch((error: unknown) => {
          if (request !== latestRequest.current) return;
          console.error("Failed to save the language:", error);
          setLanguage(previous);
          setFailure(error);
        });
    },
    [childId, language, setLanguage, updateChild],
  );

  return { language, changeLanguage, error: failure === null ? null : errorMessage(failure, t) };
}
