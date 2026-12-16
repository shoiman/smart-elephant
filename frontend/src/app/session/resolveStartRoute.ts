import type { Child, Me } from "../../services/api-types";

/** The session after it has finished loading; "loading" and "error" have no route of their own */
export interface SettledSession {
  readonly mode: "parent" | "guest" | "anonymous";
  readonly parent: Me | null;
  readonly currentChild: Child | null;
}

/**
 * Where a visitor starts: the game, the child picker, or a screen that fixes what is missing.
 * Pure, so every branch is covered by a test.
 */
export function resolveStartRoute(session: SettledSession): string {
  switch (session.mode) {
    case "anonymous":
      return "/welcome";
    case "guest":
      return "/";
    case "parent":
      if (session.currentChild) return "/";
      // A parent without children creates the first profile; with several, the child is picked first
      return (session.parent?.children.length ?? 0) === 0 ? "/parent/children/new" : "/who";
  }
}
