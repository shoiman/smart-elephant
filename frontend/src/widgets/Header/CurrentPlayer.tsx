import { Link, useLocation } from "react-router-dom";

import { Avatar } from "../../components/Avatar/Avatar";
import { useSession } from "../../app/session/useSession";
import { findAvatar } from "../../data/avatars/avatars";
import { formatMessage, useI18n } from "../../shared/i18n";
import "./CurrentPlayer.css";

/** Screens of a visitor who has not chosen anybody yet: no player to show */
const WITHOUT_PLAYER = new Set(["/welcome", "/login", "/register"]);

/**
 * Who plays now, at the end of the header. A parent's child: its avatar (and the name on a wide screen),
 * a tap opens "Who is playing?" without the gate. A guest: a dashed silhouette; a tap goes behind the
 * parent gate, where the parent can save the stars by registering.
 */
export function CurrentPlayer() {
  const { t } = useI18n();
  const { mode, currentChild } = useSession();
  const { pathname } = useLocation();

  if (!currentChild || WITHOUT_PLAYER.has(pathname)) return null;

  if (mode === "guest") {
    return (
      <Link aria-label={t("header.guest.label")} className="player avatar-hit" to="/parent/save-stars">
        <span className="player__guest">
          <Avatar alt="" id="guest" size="s" />
        </span>
        <span aria-hidden="true" className="player__name">
          {t("header.guest")}
        </span>
      </Link>
    );
  }

  const avatar = findAvatar(currentChild.avatar);
  if (mode !== "parent" || !avatar) return null;
  const name = currentChild.name ?? "";

  return (
    <Link
      aria-label={formatMessage(t("header.switch"), { name })}
      className="player avatar-hit"
      to="/who"
    >
      <Avatar alt="" id={avatar.id} size="s" />
      <span aria-hidden="true" className="player__name">
        {name}
      </span>
    </Link>
  );
}

export default CurrentPlayer;
