import { type PropsWithChildren, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { unlockParentZone } from "../../components/ParentGate/parentUnlock";
import AuthService from "../../services/authService";
import { HttpClientError, httpClient } from "../../services/http-client";
import type { Child, LoginForm, Me, RegisterForm } from "../../services/api-types";
import { useI18n, type Language } from "../../shared/i18n";
import {
  clearGuestFlag,
  clearSelectedChildId,
  hasGuestFlag,
  readSelectedChildId,
  setGuestFlag,
  writeSelectedChildId,
} from "./deviceStorage";
import { SessionContext, type SessionContextValue, type SessionMode } from "./SessionContext";

/** What the server told us; the public mode and current child are derived from it */
type SessionState =
  | { readonly status: "loading" }
  | { readonly status: "error" }
  | {
      readonly status: "ready";
      readonly parent: Me | null;
      readonly guest: Child | null;
      /** The parent's pick on this device; null until chosen */
      readonly selectedChildId: number | null;
    };

const ANONYMOUS: SessionState = { status: "ready", parent: null, guest: null, selectedChildId: null };

function isUnauthorized(error: unknown): boolean {
  return error instanceof HttpClientError && error.status === 401;
}

/** Remembers who is logged in and who plays; every screen reads it through useSession(). */
export function SessionProvider({ children }: PropsWithChildren) {
  const { language } = useI18n();
  const [state, setState] = useState<SessionState>({ status: "loading" });
  /** Bumped by retry() to run the start-up check again */
  const [attempt, setAttempt] = useState(0);

  // The start-up check must not run again when the interface language changes
  const languageRef = useRef<Language>(language);
  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  /** A parent is known: keep the device's child pick only if that child still exists */
  const applyParent = useCallback((me: Me) => {
    const stored = readSelectedChildId();
    const stillThere = stored !== null && me.children.some((child) => child.id === stored);
    if (stored !== null && !stillThere) clearSelectedChildId();
    setState({ status: "ready", parent: me, guest: null, selectedChildId: stillThere ? stored : null });
  }, []);

  const applyGuest = useCallback((guest: Child) => {
    setState({ status: "ready", parent: null, guest, selectedChildId: null });
  }, []);

  // Start-up: who is this? 401 is an answer ("nobody"), anything else is a failure to reach the server
  useEffect(() => {
    let ignore = false;

    async function start() {
      try {
        const me = await AuthService.me();
        if (!ignore) applyParent(me);
        return;
      } catch (error) {
        if (!isUnauthorized(error)) {
          console.error("Failed to load the session:", error);
          if (!ignore) setState({ status: "error" });
          return;
        }
      }

      if (!hasGuestFlag()) {
        if (!ignore) setState(ANONYMOUS);
        return;
      }
      try {
        const guest = await AuthService.guest(languageRef.current);
        if (!ignore) applyGuest(guest);
      } catch (error) {
        // Not silently "anonymous": the child's stars would look lost
        console.error("Failed to restore the guest:", error);
        if (!ignore) setState({ status: "error" });
      }
    }

    void start();
    return () => {
      ignore = true;
    };
  }, [applyGuest, applyParent, attempt]);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((count) => count + 1);
  }, []);

  const register = useCallback(
    async (form: RegisterForm) => {
      const me = await AuthService.register(form);
      httpClient.clearCache();
      // The guest of this session (if any) joins the first child profile on the server;
      // the flag is not needed any more because the parent now owns the session
      clearGuestFlag();
      // The parent has just typed the password: no need to hold the gate button
      unlockParentZone();
      applyParent(me);
    },
    [applyParent],
  );

  const login = useCallback(
    async (form: LoginForm) => {
      const me = await AuthService.login(form);
      httpClient.clearCache();
      clearGuestFlag();
      unlockParentZone();
      applyParent(me);
    },
    [applyParent],
  );

  const logout = useCallback(async () => {
    await AuthService.logout();
    httpClient.clearCache();
    clearSelectedChildId();
    clearGuestFlag();
    setState(ANONYMOUS);
  }, []);

  const playAsGuest = useCallback(
    async (guestLanguage: Language) => {
      const guest = await AuthService.guest(guestLanguage);
      httpClient.clearCache();
      setGuestFlag();
      applyGuest(guest);
    },
    [applyGuest],
  );

  const selectChild = useCallback(
    (childId: number) => {
      if (state.status !== "ready" || !state.parent?.children.some((child) => child.id === childId)) return;
      writeSelectedChildId(childId);
      httpClient.clearCache();
      setState({ ...state, selectedChildId: childId });
    },
    [state],
  );

  const updateChild = useCallback((updated: Child) => {
    setState((current) => {
      if (current.status !== "ready") return current;
      if (current.parent) {
        const kids = current.parent.children.map((kid) => (kid.id === updated.id ? updated : kid));
        return { ...current, parent: { ...current.parent, children: kids } };
      }
      return current.guest?.id === updated.id ? { ...current, guest: updated } : current;
    });
  }, []);

  const addChild = useCallback(
    (child: Child) => {
      if (state.status !== "ready" || !state.parent) return;
      // Oldest first, like the server's list; a guest that became a profile keeps its old place
      const family = [...state.parent.children.filter((kid) => kid.id !== child.id), child].sort((a, b) =>
        a.createdAt.localeCompare(b.createdAt),
      );
      writeSelectedChildId(child.id);
      clearGuestFlag();
      httpClient.clearCache();
      setState({ ...state, parent: { ...state.parent, children: family }, selectedChildId: child.id });
    },
    [state],
  );

  const removeChild = useCallback(
    (childId: number) => {
      if (state.status !== "ready" || !state.parent) return;
      const wasChosen = state.selectedChildId === childId || readSelectedChildId() === childId;
      if (wasChosen) clearSelectedChildId();
      httpClient.clearCache();
      setState({
        ...state,
        parent: { ...state.parent, children: state.parent.children.filter((kid) => kid.id !== childId) },
        selectedChildId: state.selectedChildId === childId ? null : state.selectedChildId,
      });
    },
    [state],
  );

  const deleteAccount = useCallback(async (password: string) => {
    await AuthService.deleteAccount(password);
    httpClient.clearCache();
    clearSelectedChildId();
    clearGuestFlag();
    setState(ANONYMOUS);
  }, []);

  // refresh() reads the latest state through a ref, so its identity stays the same and a screen can call it
  // when it opens without starting a loop (every refresh changes the state)
  const latestState = useRef(state);
  useEffect(() => {
    latestState.current = state;
  }, [state]);

  const refresh = useCallback(async () => {
    const current = latestState.current;
    if (current.status === "ready" && current.guest) {
      applyGuest(await AuthService.guest(languageRef.current));
    } else {
      applyParent(await AuthService.me());
    }
  }, [applyGuest, applyParent]);

  const value = useMemo<SessionContextValue>(() => {
    const mode: SessionMode =
      state.status !== "ready" ? state.status : state.parent ? "parent" : state.guest ? "guest" : "anonymous";

    let currentChild: Child | null = null;
    if (state.status === "ready") {
      if (state.parent) {
        const kids = state.parent.children;
        currentChild =
          kids.find((child) => child.id === state.selectedChildId) ?? (kids.length === 1 ? kids[0] : null);
      } else {
        currentChild = state.guest;
      }
    }

    return {
      mode,
      parent: state.status === "ready" ? state.parent : null,
      currentChild,
      register,
      login,
      logout,
      playAsGuest,
      selectChild,
      updateChild,
      addChild,
      removeChild,
      deleteAccount,
      refresh,
      retry,
    };
  }, [state, register, login, logout, playAsGuest, selectChild, updateChild, addChild, removeChild, deleteAccount, refresh, retry]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
