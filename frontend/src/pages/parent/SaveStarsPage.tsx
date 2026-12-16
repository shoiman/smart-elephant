import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";

import Host from "../../components/Host/Host";
import { resolveStartRoute } from "../../app/session/resolveStartRoute";
import { useSession } from "../../app/session/useSession";
import { Dialog } from "../../shared/components/Dialog";
import { useI18n } from "../../shared/i18n";
import "./SaveStarsPage.css";

/**
 * /parent/save-stars (inside the parent gate): the sheet "Save the stars", opened from the guest's silhouette in
 * the header and from the card on "My stars". Registering brings the stars along: the first child profile
 * takes over the guest. Only a guest sees it; "continue" closes it and goes back where the game was.
 */
export function SaveStarsPage() {
  const { t } = useI18n();
  const session = useSession();
  const navigate = useNavigate();
  const location = useLocation();

  if (session.mode === "loading" || session.mode === "error") return null;
  if (session.mode !== "guest") {
    return <Navigate replace to={resolveStartRoute({ ...session, mode: session.mode })} />;
  }

  function close() {
    // Back to the screen the sheet was opened from; a page opened directly ("default" key) has none to go back to
    if (location.key !== "default") navigate(-1);
    else navigate("/", { replace: true });
  }

  return (
    <Dialog onClose={close} title={t("guest.sheet.title")}>
      <div aria-hidden="true" className="save-stars__badge">
        <Host className="save-stars__host" />
      </div>
      <p>{t("guest.sheet.body")}</p>
      <Link className="pbtn pbtn--md" to="/register">
        {t("guest.sheet.register")}
      </Link>
      <p className="save-stars__login">
        {t("auth.haveAccount")} <Link to="/login">{t("auth.login.submit")}</Link>
      </p>
      <button className="save-stars__continue" onClick={close} type="button">
        {t("guest.sheet.continue")}
      </button>
    </Dialog>
  );
}

export default SaveStarsPage;
