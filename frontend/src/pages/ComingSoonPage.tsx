import { useI18n } from "../shared/i18n";
import "./ComingSoonPage.css";

/** Placeholder for screens that are built in later steps (login and registration forms) */
export function ComingSoonPage() {
  const { t } = useI18n();

  return <p className="coming-soon">{t("session.soon")}</p>;
}

export default ComingSoonPage;
