import { useEffect } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import { Avatar } from "../components/Avatar/Avatar";
import Host from "../components/Host/Host";
import { resolveStartRoute } from "../app/session/resolveStartRoute";
import { useSession } from "../app/session/useSession";
import { findAvatar, isAvatarId } from "../data/avatars/avatars";
import { MAX_CHILDREN } from "../modules/child-profile/useChildProfileForm";
import { useHostVoice } from "../modules/stars/useHostVoice";
import { formatMessage, useI18n } from "../shared/i18n";
import { LockIcon, PlusIcon, SpeakerIcon } from "../shared/icons/Icons";
import "./WhoPage.css";

/** Up to this many children the avatars are big; more get smaller ones (two in a row on a phone) */
const FEW_CHILDREN = 3;

/**
 * "Who is playing?" for a parent: the elephant asks aloud, each child is a big avatar to tap.
 * Opened by tapping the player in the header (also with one child), so it must work for a family of any size.
 * "For parents" and "Add a child" lead to pages behind the parent gate.
 */
export function WhoPage() {
  const { t, language } = useI18n();
  const session = useSession();
  const navigate = useNavigate();
  const { say } = useHostVoice(language);

  const children = session.parent?.children ?? [];
  const isEmpty = children.length === 0;
  const phrase = t(isEmpty ? "who.empty.voice" : "voice.whoPlays");
  const isParent = session.mode === "parent";

  // The question is said once when the screen opens (and again by the speaker button)
  useEffect(() => {
    if (isParent) void say(phrase);
  }, [isParent, phrase, say]);

  if (session.mode === "loading" || session.mode === "error") return null;
  // Only a parent has several children to choose from; everybody else goes where they belong
  if (session.mode !== "parent") {
    return <Navigate replace to={resolveStartRoute({ ...session, mode: session.mode })} />;
  }

  const crowd = children.length > FEW_CHILDREN ? "many" : "few";

  return (
    <div className="who">
      <div className="who__top">
        <Link className="who__parents" to="/parent/account">
          <LockIcon className="who__parents-icon" />
          {t("common.parents")}
        </Link>
      </div>

      <section className="who__scene">
        <Host className="who__host" />
        <div className="who__bubble">
          <h1 className="who__question">{phrase}</h1>
          <button aria-label={t("who.repeat")} className="who__speak" onClick={() => void say(phrase)} type="button">
            <SpeakerIcon className="who__speak-icon" />
          </button>
        </div>
      </section>

      {isEmpty ? (
        <div className="who__empty">
          <Link className="pbtn pbtn--md" state={{ from: "/who" }} to="/parent/children/new">
            <PlusIcon className="who__plus" />
            {t("who.empty.add")}
          </Link>
          <p className="who__empty-hint">
            <LockIcon className="who__empty-lock" />
            {t("who.empty.hint")}
          </p>
        </div>
      ) : (
        <ul className={`who__kids who__kids--${crowd}`}>
          {children.map((child) => {
            const avatar = findAvatar(child.avatar);
            const name = child.name ?? "";
            return (
              <li key={child.id}>
                <button
                  aria-label={avatar ? formatMessage(t("who.kid"), { name, animal: avatar.names[language] }) : name}
                  className="who__kid"
                  onClick={() => {
                    session.selectChild(child.id);
                    navigate("/");
                  }}
                  type="button"
                >
                  <Avatar alt="" id={isAvatarId(child.avatar) ? child.avatar : "guest"} size="l" />
                  <span aria-hidden="true" className="who__name">
                    {name}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {!isEmpty && children.length < MAX_CHILDREN && (
        <Link className="who__add" state={{ from: "/who" }} to="/parent/children/new">
          <PlusIcon className="who__plus" />
          {t("who.add")}
          <LockIcon className="who__add-lock" />
        </Link>
      )}
    </div>
  );
}

export default WhoPage;
