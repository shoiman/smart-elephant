import { Navigate, useNavigate } from "react-router-dom";

import { resolveStartRoute } from "../app/session/resolveStartRoute";
import { useSession } from "../app/session/useSession";
import "./WhoPage.css";

/**
 * Temporary child picker for a parent with several children (the designed "Who is playing?" comes later):
 * one button per child, named as the parent wrote it.
 */
export function WhoPage() {
  const session = useSession();
  const navigate = useNavigate();

  if (session.mode === "loading" || session.mode === "error") return null;
  if (session.mode !== "parent" || session.currentChild) {
    return <Navigate replace to={resolveStartRoute({ ...session, mode: session.mode })} />;
  }

  return (
    <ul className="who">
      {session.parent?.children.map((child) => (
        <li key={child.id}>
          <button
            className="btn btn--secondary btn--xl btn--block"
            onClick={() => {
              session.selectChild(child.id);
              navigate("/");
            }}
            type="button"
          >
            {child.name}
          </button>
        </li>
      ))}
    </ul>
  );
}

export default WhoPage;
