import { findAvatar, type AvatarId } from "../../data/avatars/avatars";
import { useI18n } from "../../shared/i18n";
import { CheckIcon, GuestIcon } from "../../shared/icons/Icons";
import "./Avatar.css";

export type AvatarSize = "s" | "m" | "l";
export type AvatarState = "default" | "selected" | "taken";

interface AvatarProps {
  /** An animal of the set, or "guest" for a child who has no profile yet */
  readonly id: AvatarId | "guest";
  readonly size: AvatarSize;
  readonly state?: AvatarState;
  /**
   * Text for the picture. Left out: the animal's name in the interface language.
   * Pass "" when the child's name is shown next to it (the picture then adds nothing).
   */
  readonly alt?: string;
  readonly className?: string;
}

/**
 * A child's avatar: the animal portrait on its own colour. It only draws; whoever makes it clickable
 * (a button, a radio) owns the keyboard and the "taken" rules. Give that element the "avatar-hit" class
 * where the tap area must be at least 64px.
 */
export function Avatar({ id, size, state = "default", alt, className = "" }: AvatarProps) {
  const { language } = useI18n();
  const definition = id === "guest" ? undefined : findAvatar(id);
  const label = alt ?? definition?.names[language] ?? "";

  return (
    <span className={`avatar avatar--${size} avatar--${state} ${className}`.trim()}>
      <span className={`avatar__circle avatar__circle--${id}`}>
        {definition ? (
          <img alt={label} className="avatar__img" draggable={false} src={definition.image} />
        ) : (
          <GuestIcon className="avatar__guest" />
        )}
      </span>
      {state === "selected" && (
        <span aria-hidden="true" className="avatar__check">
          <CheckIcon className="avatar__check-icon" />
        </span>
      )}
    </span>
  );
}

export default Avatar;
