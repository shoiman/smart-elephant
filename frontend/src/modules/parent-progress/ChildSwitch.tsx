import { Avatar } from "../../components/Avatar/Avatar";
import { findAvatar, isAvatarId } from "../../data/avatars/avatars";
import type { Child } from "../../services/api-types";
import { formatMessage, useI18n } from "../../shared/i18n";
import "./ChildSwitch.css";

interface ChildSwitchProps {
  readonly childrenOfFamily: readonly Child[];
  /** Id of the child whose progress is shown */
  readonly value: number;
  readonly onChange: (childId: number) => void;
}

/**
 * Whose progress to look at: the family's children as a row of small avatars (the progress screen
 * belongs to the parent, so it can show anybody; it starts with the child who plays now).
 * The chosen one is marked by the avatar's ring and check, and by aria-pressed for screen readers.
 */
export function ChildSwitch({ childrenOfFamily, value, onChange }: ChildSwitchProps) {
  const { t, language } = useI18n();

  return (
    <div aria-label={t("account.kids")} className="child-switch" role="group">
      {childrenOfFamily.map((child) => {
        const avatar = findAvatar(child.avatar);
        const name = child.name ?? "";
        return (
          <button
            aria-label={avatar ? formatMessage(t("who.kid"), { name, animal: avatar.names[language] }) : name}
            aria-pressed={child.id === value}
            className="child-switch__item avatar-hit"
            key={child.id}
            onClick={() => onChange(child.id)}
            type="button"
          >
            <Avatar
              alt=""
              id={isAvatarId(child.avatar) ? child.avatar : "guest"}
              size="s"
              state={child.id === value ? "selected" : "default"}
            />
          </button>
        );
      })}
    </div>
  );
}

export default ChildSwitch;
