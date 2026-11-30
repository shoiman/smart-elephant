import { Navigate } from "react-router-dom";

import { resolveStartRoute } from "../../app/session/resolveStartRoute";
import { useSession } from "../../app/session/useSession";
import { AccountScreen } from "../../modules/account/AccountScreen";
import { useI18n } from "../../shared/i18n";
import { usePageHeader } from "../../shared/layout/PageHeaderContext";

/**
 * /parent/account (inside the parent gate). Only a logged-in parent has an account: anybody else is sent
 * where they belong, and so is a parent whose account has just been deleted (to the welcome screen).
 */
export function AccountPage() {
  const { t } = useI18n();
  const session = useSession();
  usePageHeader({ title: t("account.title") });

  if (session.mode === "loading" || session.mode === "error") return null;
  if (session.mode !== "parent") {
    return <Navigate replace to={resolveStartRoute({ ...session, mode: session.mode })} />;
  }

  return <AccountScreen />;
}

export default AccountPage;
