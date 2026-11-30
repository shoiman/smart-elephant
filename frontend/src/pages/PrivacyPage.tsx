import { useI18n } from "../shared/i18n";
import "./ComingSoonPage.css";

/** Placeholder: the privacy policy text is added before the release; the registration form already links here */
export function PrivacyPage() {
  const { t } = useI18n();

  return <p className="coming-soon">{t("session.soon")}</p>;
}

export default PrivacyPage;
