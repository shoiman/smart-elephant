import { Navigate, useParams } from "react-router-dom";

import { resolveStartRoute } from "../../app/session/resolveStartRoute";
import { useSession } from "../../app/session/useSession";
import { ChildProfileForm } from "../../modules/child-profile/ChildProfileForm";
import { useI18n } from "../../shared/i18n";
import { usePageHeader } from "../../shared/layout/PageHeaderContext";

/**
 * /parent/children/new and /parent/children/:childId (inside the parent gate).
 * An id that is not in the family (deleted, typed by hand) goes back to the start instead of showing a form.
 */
export function ChildProfilePage() {
  const { t } = useI18n();
  const session = useSession();
  const { childId } = useParams();
  usePageHeader({ title: t(childId === undefined ? "child.title.new" : "child.title.edit") });

  if (session.mode === "loading" || session.mode === "error") return null;
  if (session.mode !== "parent") {
    return <Navigate replace to={resolveStartRoute({ ...session, mode: session.mode })} />;
  }

  if (childId === undefined) return <ChildProfileForm child={null} />;

  const child = session.parent?.children.find((kid) => String(kid.id) === childId);
  if (!child) return <Navigate replace to="/" />;

  // The form keeps what was typed in its own state: another child (another key) gets a fresh form
  return <ChildProfileForm child={child} key={child.id} />;
}

export default ChildProfilePage;
