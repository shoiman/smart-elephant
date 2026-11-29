import { useContext } from "react";

import type { Child } from "../../services/api-types";
import { SessionContext, type SessionContextValue } from "./SessionContext";

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);

  if (context === null) {
    throw new Error("useSession must be used within SessionProvider.");
  }

  return context;
}

/**
 * The child who plays now, for screens placed under RequireChild (it guarantees there is one).
 * Throws when used elsewhere: that is a routing mistake, not something to hide.
 */
export function useCurrentChild(): Child {
  const { currentChild } = useSession();

  if (currentChild === null) {
    throw new Error("useCurrentChild must be used on a screen wrapped in RequireChild.");
  }

  return currentChild;
}
