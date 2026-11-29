import { useState } from "react";
import { Link, Navigate } from "react-router-dom";

import Host from "../components/Host/Host";
import { resolveStartRoute } from "../app/session/resolveStartRoute";
import { useSession } from "../app/session/useSession";
import { useI18n } from "../shared/i18n";
import "./WelcomePage.css";

/**
 * Temporary welcome screen (the designed one comes later): "Play now" starts a guest game,
 * registration and login are links to their screens.
 */
export function WelcomePage() {
  const { t, language } = useI18n();
  const session = useSession();
  const [status, setStatus] = useState<"idle" | "starting" | "error">("idle");

  if (session.mode === "loading" || session.mode === "error") return null;
  // Someone already known has no business here; "Play now" also leaves through this redirect once the guest exists
  if (session.mode !== "anonymous") {
    return <Navigate replace to={resolveStartRoute({ ...session, mode: session.mode })} />;
  }

  async function playNow() {
    setStatus("starting");
    try {
      await session.playAsGuest(language);
    } catch (error) {
      console.error("Failed to start a guest game:", error);
      setStatus("error");
    }
  }

  return (
    <div className="welcome">
      <Host className="welcome__host" />
      <h1 className="welcome__title">{t("welcome.title")}</h1>

      {status === "error" && (
        <p className="welcome__error" role="alert">
          {t("common.network")}
        </p>
      )}

      <button
        aria-busy={status === "starting"}
        className="btn btn--primary btn--xl btn--block welcome__play"
        disabled={status === "starting"}
        onClick={() => void playNow()}
        type="button"
      >
        {status === "starting" ? t("welcome.starting") : t("welcome.play")}
      </button>

      <Link className="btn btn--secondary btn--lg btn--block" to="/register">
        {t("welcome.register")}
      </Link>

      <p className="welcome__login">
        {t("welcome.haveAccount")} <Link to="/login">{t("welcome.login")}</Link>
      </p>
    </div>
  );
}

export default WelcomePage;
