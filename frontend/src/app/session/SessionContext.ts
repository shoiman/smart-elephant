import { createContext } from "react";

import type { Child, LoginForm, Me, RegisterForm } from "../../services/api-types";
import type { Language } from "../../shared/i18n";

/**
 * loading   - asking the server who this is
 * error     - the server could not be reached; the app shows "no connection" with a retry button
 * parent    - a parent is logged in
 * guest     - playing without an account
 * anonymous - nobody yet (the welcome screen)
 */
export type SessionMode = "loading" | "error" | "parent" | "guest" | "anonymous";

export interface SessionContextValue {
  readonly mode: SessionMode;
  /** The logged-in parent with the family's children; null unless mode is "parent" */
  readonly parent: Me | null;
  /** The child who plays now: the guest, or the parent's chosen child (the only child is chosen by itself) */
  readonly currentChild: Child | null;
  readonly register: (form: RegisterForm) => Promise<void>;
  readonly login: (form: LoginForm) => Promise<void>;
  readonly logout: () => Promise<void>;
  /** "Play now": starts (or resumes) the session's guest */
  readonly playAsGuest: (language: Language) => Promise<void>;
  readonly selectChild: (childId: number) => void;
  /** Puts a child as the server returned it (after a settings change) into the session */
  readonly updateChild: (child: Child) => void;
  /** A profile was just created: it joins the family and becomes the child who plays */
  readonly addChild: (child: Child) => void;
  /** A profile was just deleted: it leaves the family, and the choice is dropped if it was the chosen one */
  readonly removeChild: (childId: number) => void;
  /** Deletes the account for good (the password confirms it) and forgets everything about it on this device */
  readonly deleteAccount: (password: string) => Promise<void>;
  /** Loads the parent (or the guest) again, e.g. to see the stars the children have earned since */
  readonly refresh: () => Promise<void>;
  /** After mode "error": tries to reach the server again */
  readonly retry: () => void;
}

export const SessionContext = createContext<SessionContextValue | null>(null);
