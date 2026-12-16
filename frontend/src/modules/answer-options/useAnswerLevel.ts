import { useCallback, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { useSession } from "../../app/session/useSession";
import ChildrenService from "../../services/childrenService";
import { errorMessage } from "../../services/errorMessage";
import { useI18n } from "../../shared/i18n";
import { DEFAULT_LEVEL, isAnswerLevel, loadStoredLevel, saveLevel } from "./levelStorage";
import type { AnswerLevel } from "./types";

/**
 * Level used by the game: ?level=... in the URL (handy for testing) wins,
 * then the level saved for the child, then the one remembered on this device (no child yet),
 * then the default.
 */
export function useAnswerLevel(): AnswerLevel {
  const [searchParams] = useSearchParams();
  const { currentChild } = useSession();
  const fromUrl = searchParams.get("level");
  if (isAnswerLevel(fromUrl)) return fromUrl;
  return currentChild?.answerLevel ?? loadStoredLevel() ?? DEFAULT_LEVEL;
}

export interface LevelPreference {
  readonly level: AnswerLevel;
  readonly changeLevel: (level: AnswerLevel) => void;
  /** Text for the person when the server did not accept the change (the old level is back); null otherwise */
  readonly error: string | null;
}

/**
 * The parent's level choice on the home page. With a child it is saved on the server (every child has its
 * own level); the screen changes at once and goes back with an error if the server says no.
 * Without a child it is only remembered on this device.
 */
export function useLevelPreference(): LevelPreference {
  const { t } = useI18n();
  const { currentChild, updateChild } = useSession();
  const [deviceLevel, setDeviceLevel] = useState<AnswerLevel>(() => loadStoredLevel() ?? DEFAULT_LEVEL);
  /** The level the person just picked, until the server answers */
  const [pending, setPending] = useState<AnswerLevel | null>(null);
  const [failure, setFailure] = useState<unknown>(null);
  /** Number of the latest request: an older answer must not undo a newer choice */
  const latestRequest = useRef(0);
  const childId = currentChild?.id ?? null;

  const changeLevel = useCallback(
    (next: AnswerLevel) => {
      setFailure(null);
      if (childId === null) {
        setDeviceLevel(next);
        saveLevel(next);
        return;
      }

      setPending(next);
      const request = ++latestRequest.current;
      ChildrenService.updateSettings(childId, { answerLevel: next })
        .then((updated) => {
          updateChild(updated);
          if (request === latestRequest.current) setPending(null);
        })
        .catch((error: unknown) => {
          if (request !== latestRequest.current) return;
          console.error("Failed to save the level:", error);
          setPending(null);
          setFailure(error);
        });
    },
    [childId, updateChild],
  );

  const level = currentChild ? (pending ?? currentChild.answerLevel) : deviceLevel;
  return { level, changeLevel, error: failure === null ? null : errorMessage(failure, t) };
}
