import { useState } from "react";
import { Link } from "react-router-dom";

import { hideGuestCard, isGuestCardHidden } from "../../app/session/deviceStorage";
import { ParentsBadge } from "../../shared/components/ParentsBadge";
import { useI18n } from "../../shared/i18n";
import { ArrowForwardIcon, CloseIcon } from "../../shared/icons/Icons";
import "./GuestSaveCard.css";

/**
 * On "My stars", for a guest who has earned something: "Register so the stars are not lost". It is for the
 * parent (the badge says so), and the button goes through the parent gate. The cross hides the card until the
 * next visit; the guest is never told that they are a guest.
 */
export function GuestSaveCard() {
  const { t } = useI18n();
  const [hidden, setHidden] = useState(isGuestCardHidden);

  if (hidden) return null;

  return (
    <aside className="guest-card">
      <div className="guest-card__top">
        <ParentsBadge />
        <button
          aria-label={t("guest.card.hide")}
          className="guest-card__hide"
          onClick={() => {
            hideGuestCard();
            setHidden(true);
          }}
          type="button"
        >
          <CloseIcon className="guest-card__hide-icon" />
        </button>
      </div>
      <p className="guest-card__text">{t("guest.card.text")}</p>
      <Link className="guest-card__button" to="/parent/save-stars">
        {t("guest.card.register")}
        <ArrowForwardIcon className="guest-card__arrow" />
      </Link>
    </aside>
  );
}

export default GuestSaveCard;
