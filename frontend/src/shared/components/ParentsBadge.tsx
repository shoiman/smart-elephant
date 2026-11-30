import { useI18n } from "../i18n";
import { LockIcon } from "../icons/Icons";
import "./ParentsBadge.css";

/** A small "For parents" pill with a lock: marks every screen that sits behind the parent gate */
export function ParentsBadge() {
  const { t } = useI18n();

  return (
    <span className="parents-badge">
      <LockIcon className="parents-badge__icon" />
      {t("common.parents")}
    </span>
  );
}

export default ParentsBadge;
