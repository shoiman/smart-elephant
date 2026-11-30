import { useState } from "react";
import { Link, Navigate } from "react-router-dom";

import Host from "../components/Host/Host";
import { resolveStartRoute } from "../app/session/resolveStartRoute";
import { useSession } from "../app/session/useSession";
import { errorMessage } from "../services/errorMessage";
import { PrimaryButton, SecondaryButton } from "../shared/components/Buttons";
import { ErrorBanner } from "../shared/components/ErrorBanner";
import { useI18n } from "../shared/i18n";
import { PlayIcon } from "../shared/icons/Icons";
import { LanguageSegments } from "../widgets/LanguageSegments/LanguageSegments";
import "./WelcomePage.css";

/**
 * First screen of a visitor without an account: language, "Play now" (a guest game, no registration),
 * registration and login. On a phone one centred column; on a wide screen the elephant stands on the left.
 */
export function WelcomePage() {
  const { t, language } = useI18n();
  const session = useSession();
  const [starting, setStarting] = useState(false);
  const [failure, setFailure] = useState<unknown>(null);

  if (session.mode === "loading" || session.mode === "error") return null;
  // Someone already known has no business here; "Play now" also leaves through this redirect once the guest exists
  if (session.mode !== "anonymous") {
    return <Navigate replace to={resolveStartRoute({ ...session, mode: session.mode })} />;
  }

  async function playNow() {
    setStarting(true);
    setFailure(null);
    try {
      await session.playAsGuest(language);
    } catch (error) {
      console.error("Failed to start a guest game:", error);
      setFailure(error);
      setStarting(false);
    }
  }

  return (
    <div className="welcome">
      <div className="welcome__language">
        <LanguageSegments />
      </div>

      <div aria-hidden="true" className="welcome__scene">
        <span className="welcome__sun" />
        <div className="welcome__circle">
          <Host className="welcome__host" />
        </div>
      </div>

      <div className="welcome__text">
        <p className="welcome__brand" dir="ltr">
          Smart Elephant
        </p>
        <h1 className="welcome__title">{t("welcome.title")}</h1>
        <p className="welcome__sub">{t("welcome.sub")}</p>

        <div className="welcome__actions">
          {failure !== null && (
            <ErrorBanner
              action={{ label: t("common.retry"), onClick: () => void playNow() }}
              variant="network"
            >
              {errorMessage(failure, t)}
            </ErrorBanner>
          )}

          <PrimaryButton loading={starting} onClick={() => void playNow()} size="lg">
            {starting ? (
              t("welcome.starting")
            ) : (
              <>
                <PlayIcon className="welcome__play-icon" />
                {t("welcome.play")}
              </>
            )}
          </PrimaryButton>

          {/* The place under the main button is kept for "or / Google" in the second release: nothing there yet */}

          <SecondaryButton to="/register">{t("welcome.register")}</SecondaryButton>
          <p className="welcome__hint">{t("welcome.registerHint")}</p>

          <p className="welcome__login">
            {t("welcome.haveAccount")} <Link to="/login">{t("welcome.login")}</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default WelcomePage;
