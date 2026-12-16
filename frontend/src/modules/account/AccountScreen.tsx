import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Avatar } from "../../components/Avatar/Avatar";
import { useSession } from "../../app/session/useSession";
import { findAvatar, isAvatarId } from "../../data/avatars/avatars";
import { ErrorBanner } from "../../shared/components/ErrorBanner";
import { ParentsBadge } from "../../shared/components/ParentsBadge";
import { formatMessage, useI18n } from "../../shared/i18n";
import { ChevronEndIcon, LogoutIcon, MailIcon, PlusIcon, TrashIcon } from "../../shared/icons/Icons";
import { MAX_CHILDREN } from "../child-profile/useChildProfileForm";
import { DeleteAccountDialog } from "./DeleteAccountDialog";
import { levelStars } from "./levelStars";
import "./AccountScreen.css";

/** Where "Edit" and "Add a child" bring the parent back to after saving */
const BACK_TO = { from: "/parent/account" } as const;

/**
 * The parent's account (behind the gate): the children with their level and stars, the email, log out,
 * and deleting the account. Stars grow while the children play, so the family is loaded again every time
 * the screen opens.
 */
export function AccountScreen() {
  const { t } = useI18n();
  const { parent, logout, refresh } = useSession();
  const navigate = useNavigate();
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [logoutFailed, setLogoutFailed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    let ignore = false;
    refresh()
      .then(() => {
        if (!ignore) setLoadFailed(false);
      })
      .catch((error: unknown) => {
        console.error("Failed to reload the family:", error);
        if (!ignore) setLoadFailed(true);
      });
    return () => {
      ignore = true;
    };
  }, [refresh, attempt]);

  async function leave() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutFailed(false);
    try {
      await logout();
      navigate("/welcome", { replace: true });
    } catch (error) {
      console.error("Failed to log out:", error);
      setLogoutFailed(true);
      setLoggingOut(false);
    }
  }

  const children = parent?.children ?? [];

  return (
    <div className="account">
      <div className="account__top">
        <ParentsBadge />
      </div>

      {loadFailed && (
        <ErrorBanner action={{ label: t("common.retry"), onClick: () => setAttempt((count) => count + 1) }} variant="network">
          {t("common.network")}
        </ErrorBanner>
      )}

      <section aria-labelledby="account-kids" className="account__section">
        <h2 className="account__heading" id="account-kids">
          {t("account.kids")}
        </h2>
        <ul className="account__card">
          {children.map((child) => {
            const avatar = findAvatar(child.avatar);
            return (
              <li key={child.id}>
                <Link className="account__row" state={BACK_TO} to={`/parent/children/${child.id}`}>
                  <Avatar alt="" id={isAvatarId(child.avatar) ? child.avatar : "guest"} size="m" />
                  <span className="account__who">
                    <span className="account__name">{child.name}</span>
                    <span className="account__meta">
                      {formatMessage(t("account.kid.meta"), { stars: levelStars(child.answerLevel), n: child.stars })}
                    </span>
                    {avatar && <span className="account__animal">{avatar.names[child.language]}</span>}
                  </span>
                  <span className="account__edit">
                    {t("account.kid.edit")}
                    <ChevronEndIcon className="account__chevron" />
                  </span>
                </Link>
              </li>
            );
          })}
          {children.length < MAX_CHILDREN && (
            <li>
              <Link className="account__row account__row--add" state={BACK_TO} to="/parent/children/new">
                <span aria-hidden="true" className="account__plus">
                  <PlusIcon className="account__plus-icon" />
                </span>
                <span className="account__who">
                  <span className="account__name">{t("who.add")}</span>
                </span>
                <span className="account__count">{formatMessage(t("account.kids.count"), { n: children.length })}</span>
              </Link>
            </li>
          )}
        </ul>
      </section>

      <section aria-labelledby="account-signin" className="account__section">
        <h2 className="account__heading" id="account-signin">
          {t("account.signin")}
        </h2>
        <div className="account__card">
          <div className="account__line">
            <MailIcon className="account__line-icon" />
            <span className="account__line-label">{t("auth.email.label")}</span>
            <span className="account__email" dir="ltr">
              {parent?.email}
            </span>
          </div>
          <button
            aria-busy={loggingOut || undefined}
            className="account__logout"
            onClick={() => void leave()}
            type="button"
          >
            <LogoutIcon className="account__line-icon" />
            {t("account.logout")}
          </button>
        </div>
        {logoutFailed && <ErrorBanner variant="network">{t("common.network")}</ErrorBanner>}
      </section>

      <section className="account__danger">
        <button className="account__delete" onClick={() => setConfirmingDelete(true)} type="button">
          <TrashIcon className="account__line-icon" />
          {t("account.delete")}
        </button>
        <p className="account__delete-hint">{t("account.delete.hint")}</p>
      </section>

      {confirmingDelete && <DeleteAccountDialog onClose={() => setConfirmingDelete(false)} />}
    </div>
  );
}

export default AccountScreen;
