import { useRef, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { useSession } from "../../app/session/useSession";
import { firstFreeAvatar, isAvatarId, type AvatarId } from "../../data/avatars/avatars";
import type { ApiErrorCode, Child, ChildProfileForm } from "../../services/api-types";
import ChildrenService from "../../services/childrenService";
import { HttpClientError } from "../../services/http-client";
import { useI18n } from "../../shared/i18n";
import { checkBirthDate, checkName } from "./validation";

/** The family has at most this many children (the backend refuses more with TOO_MANY_CHILDREN) */
export const MAX_CHILDREN = 6;

export interface ProfileErrors {
  readonly name?: ApiErrorCode;
  readonly birth?: ApiErrorCode;
}

export interface ChildProfile {
  readonly isNew: boolean;
  readonly name: string;
  readonly setName: (value: string) => void;
  /** The chosen avatar; never one taken by a brother or sister (then the first free one stands in) */
  readonly avatar: AvatarId | undefined;
  readonly setAvatar: (id: AvatarId) => void;
  readonly takenIds: readonly AvatarId[];
  readonly month: string;
  readonly setMonth: (value: string) => void;
  readonly year: string;
  readonly setYear: (value: string) => void;
  readonly errors: ProfileErrors;
  /** A problem with the request itself (avatar taken, limit, no connection); null otherwise */
  readonly requestError: unknown;
  readonly saving: boolean;
  /** Creating, and the family is already full: nothing to save */
  readonly limitReached: boolean;
  readonly save: (event?: FormEvent) => void;
  readonly deleting: boolean;
  readonly confirmingDelete: boolean;
  readonly askToDelete: () => void;
  readonly cancelDelete: () => void;
  readonly confirmDelete: () => void;
}

/** Where to go after saving: the screen the person came from (passed as router state), else the game */
function returnPath(state: unknown): string {
  if (typeof state === "object" && state !== null && "from" in state && typeof state.from === "string") {
    return state.from.startsWith("/") ? state.from : "/";
  }
  return "/";
}

/**
 * State and rules of the child profile form (create and edit). The fields are checked first; what the server
 * refuses comes back as an error code and lands at the same field or in the banner. A second press while a
 * request is on its way does nothing.
 *
 * @param child the profile being edited, or null for a new one
 */
export function useChildProfileForm(child: Child | null): ChildProfile {
  const { language } = useI18n();
  const { parent, addChild, updateChild, removeChild, refresh } = useSession();
  const navigate = useNavigate();
  const location = useLocation();

  const family = parent?.children ?? [];
  // Avatars of the brothers and sisters; the child's own avatar is not "taken" when editing
  const takenIds = family
    .filter((kid) => kid.id !== child?.id)
    .map((kid) => kid.avatar)
    .filter((avatar): avatar is AvatarId => isAvatarId(avatar));

  const [name, setNameState] = useState(child?.name ?? "");
  const [chosenAvatar, setAvatar] = useState<AvatarId | undefined>(isAvatarId(child?.avatar) ? child.avatar : undefined);
  const [month, setMonthState] = useState(child?.birthMonth ? String(child.birthMonth) : "");
  const [year, setYearState] = useState(child?.birthYear ? String(child.birthYear) : "");
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [requestError, setRequestError] = useState<unknown>(null);
  const [saving, setSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  /** The state above lags one render behind a fast double press; the ref does not */
  const inFlight = useRef(false);

  // Derived, not stored: if the chosen avatar was taken meanwhile, the first free one is shown (and sent)
  const avatar = chosenAvatar && !takenIds.includes(chosenAvatar) ? chosenAvatar : firstFreeAvatar(takenIds);
  const limitReached = child === null && family.length >= MAX_CHILDREN;

  function handleServerError(error: unknown) {
    if (error instanceof HttpClientError) {
      if (error.code === "NAME_REQUIRED" || error.code === "NAME_TOO_LONG") {
        setErrors({ name: error.code });
        return;
      }
      if (error.code === "INVALID_BIRTH_DATE") {
        setErrors({ birth: error.code });
        return;
      }
      if (error.code === "AVATAR_TAKEN" || error.code === "INVALID_AVATAR") {
        // Somebody took it meanwhile (another device): load the family, the picker then shows it as taken
        refresh().catch((refreshError: unknown) => console.error("Failed to reload the family:", refreshError));
      }
    }
    setRequestError(error);
  }

  function save(event?: FormEvent) {
    event?.preventDefault();
    if (inFlight.current || limitReached || !avatar) return;

    setRequestError(null);
    const nameProblem = checkName(name);
    const birthProblem = checkBirthDate(month, year);
    const found: { name?: ApiErrorCode; birth?: ApiErrorCode } = {};
    if (nameProblem) found.name = nameProblem;
    if (birthProblem) found.birth = birthProblem;
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const form: ChildProfileForm = {
      name: name.trim(),
      avatar,
      ...(year !== "" && { birthYear: Number(year) }),
      ...(year !== "" && month !== "" && { birthMonth: Number(month) }),
      // A new profile speaks the language the screen is in now; an edited one keeps its own
      ...(child === null && { language }),
    };

    inFlight.current = true;
    setSaving(true);
    const request = child ? ChildrenService.update(child.id, form) : ChildrenService.create(form);
    request
      .then((saved) => {
        if (child) updateChild(saved);
        else addChild(saved);
        navigate(returnPath(location.state), { replace: true });
      })
      .catch(handleServerError)
      .finally(() => {
        inFlight.current = false;
        setSaving(false);
      });
  }

  function confirmDelete() {
    if (!child || inFlight.current) return;
    inFlight.current = true;
    setDeleting(true);
    ChildrenService.remove(child.id)
      .then(() => {
        removeChild(child.id);
        // "/" sends on by itself: to the game (one child left), the picker (several) or the first profile (none)
        navigate("/", { replace: true });
      })
      .catch((error: unknown) => {
        setConfirmingDelete(false);
        handleServerError(error);
      })
      .finally(() => {
        inFlight.current = false;
        setDeleting(false);
      });
  }

  // Typing in a field takes its old problem away: the person is already fixing it
  function setName(value: string) {
    setNameState(value);
    setErrors((current) => (current.name ? { ...current, name: undefined } : current));
  }
  function setMonth(value: string) {
    setMonthState(value);
    setErrors((current) => (current.birth ? { ...current, birth: undefined } : current));
  }
  function setYear(value: string) {
    setYearState(value);
    setErrors((current) => (current.birth ? { ...current, birth: undefined } : current));
  }

  return {
    isNew: child === null,
    name,
    setName,
    avatar,
    setAvatar,
    takenIds,
    month,
    setMonth,
    year,
    setYear,
    errors,
    requestError,
    saving,
    limitReached,
    save,
    deleting,
    confirmingDelete,
    askToDelete: () => setConfirmingDelete(true),
    cancelDelete: () => setConfirmingDelete(false),
    confirmDelete,
  };
}
