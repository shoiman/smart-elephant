import { Navigate, Outlet } from "react-router-dom";

import { resolveStartRoute } from "./resolveStartRoute";
import { useSession } from "./useSession";

/**
 * Layout route for the screens that need to know which child plays (game, stars, progress).
 * Without a child the visitor is sent where the missing piece is fixed: welcome, child picker
 * or the first profile. Loading and "no connection" are drawn by MainLayout, not here.
 */
export function RequireChild() {
  const session = useSession();

  if (session.currentChild) return <Outlet />;
  if (session.mode === "loading" || session.mode === "error") return null;

  return <Navigate replace to={resolveStartRoute({ ...session, mode: session.mode })} />;
}
