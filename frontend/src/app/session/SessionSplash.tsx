import Host from "../../components/Host/Host";
import { useI18n } from "../../shared/i18n";
import { WifiOffIcon } from "../../shared/icons/Icons";
import { useSession } from "./useSession";
import "./SessionSplash.css";

/**
 * Shown instead of the page while the app asks the server who this is.
 * When the server cannot be reached it stays here with a retry button: sending the parent to the
 * welcome screen would offer "Play now" and could start a guest game by accident.
 */
export function SessionSplash() {
  const { mode, retry } = useSession();
  const { t } = useI18n();

  if (mode === "error") {
    return (
      <div className="session-splash" role="alert">
        <WifiOffIcon className="session-splash__icon" />
        <p className="session-splash__text">{t("common.network")}</p>
        <button className="btn btn--primary btn--lg" onClick={retry} type="button">
          {t("common.retry")}
        </button>
      </div>
    );
  }

  return (
    <div aria-busy="true" aria-label={t("common.loading")} className="session-splash" role="status">
      <Host className="session-splash__host" />
    </div>
  );
}
