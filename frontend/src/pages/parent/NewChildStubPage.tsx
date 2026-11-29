import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { useSession } from "../../app/session/useSession";
import { useI18n } from "../../shared/i18n";
import "../ComingSoonPage.css";

/**
 * Temporary: a parent without children lands here. The profile form replaces it later;
 * until then the only way out is to log out.
 */
export function NewChildStubPage() {
  const { t } = useI18n();
  const { logout } = useSession();
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);

  async function leave() {
    setFailed(false);
    try {
      await logout();
      navigate("/welcome", { replace: true });
    } catch (error) {
      console.error("Failed to log out:", error);
      setFailed(true);
    }
  }

  return (
    <div className="coming-soon">
      <p>{t("session.profileSoon")}</p>
      {failed && <p role="alert">{t("common.network")}</p>}
      <button className="btn btn--secondary btn--lg" onClick={() => void leave()} type="button">
        {t("account.logout")}
      </button>
    </div>
  );
}

export default NewChildStubPage;
