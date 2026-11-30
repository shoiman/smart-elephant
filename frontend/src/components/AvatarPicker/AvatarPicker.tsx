import { useRef, type KeyboardEvent } from "react";

import { AVATARS, firstFreeAvatar, type AvatarId } from "../../data/avatars/avatars";
import { formatMessage, useI18n } from "../../shared/i18n";
import { Avatar } from "../Avatar/Avatar";
import "./AvatarPicker.css";

interface AvatarPickerProps {
  /**
   * The chosen avatar. Left out: the first free one is shown as chosen, and the form that owns this
   * picker must start from the same value (see firstFreeAvatar in data/avatars).
   */
  readonly value?: AvatarId;
  readonly onChange: (id: AvatarId) => void;
  /** Avatars of the brothers and sisters (not the child's own one when editing); they cannot be chosen */
  readonly takenIds?: readonly AvatarId[];
  /** Id of the element that names this group (the form's "Animal" label) */
  readonly labelledBy?: string;
  readonly className?: string;
}

/**
 * Grid of the 12 avatars as one radio group: Tab enters the group once and leaves it,
 * arrow keys move the choice (skipping taken avatars). In right-to-left languages the
 * left and right arrows swap, because the first avatar is then on the right.
 * Only the animal's name is read by screen readers; there is no caption under the grid.
 */
export function AvatarPicker({ value, onChange, takenIds = [], labelledBy, className = "" }: AvatarPickerProps) {
  const { t, language, direction } = useI18n();
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectedId = value ?? firstFreeAvatar(takenIds);
  const tabStopId = selectedId && !takenIds.includes(selectedId) ? selectedId : firstFreeAvatar(takenIds);

  function isTaken(id: AvatarId): boolean {
    return takenIds.includes(id);
  }

  /** The next free avatar in the given direction, going round the end; null when none is free */
  function neighbour(from: number, step: 1 | -1): number | null {
    for (let offset = 1; offset <= AVATARS.length; offset++) {
      const index = (((from + step * offset) % AVATARS.length) + AVATARS.length) % AVATARS.length;
      if (!isTaken(AVATARS[index].id)) return index;
    }
    return null;
  }

  function moveTo(index: number | null) {
    if (index === null) return;
    onChange(AVATARS[index].id);
    itemRefs.current[index]?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const horizontalForward = direction === "rtl" ? "ArrowLeft" : "ArrowRight";
    const horizontalBack = direction === "rtl" ? "ArrowRight" : "ArrowLeft";

    if (event.key === horizontalForward || event.key === "ArrowDown") {
      event.preventDefault();
      moveTo(neighbour(index, 1));
    } else if (event.key === horizontalBack || event.key === "ArrowUp") {
      event.preventDefault();
      moveTo(neighbour(index, -1));
    }
  }

  return (
    <div
      aria-labelledby={labelledBy}
      className={`avatar-picker ${className}`.trim()}
      role="radiogroup"
    >
      {AVATARS.map((avatar, index) => {
        const taken = isTaken(avatar.id);
        const checked = !taken && avatar.id === selectedId;
        const name = avatar.names[language];

        return (
          <button
            aria-checked={checked}
            aria-disabled={taken || undefined}
            aria-label={taken ? formatMessage(t("child.avatar.taken.aria"), { animal: name }) : name}
            className="avatar-picker__item"
            key={avatar.id}
            onClick={() => {
              if (!taken) onChange(avatar.id);
            }}
            onKeyDown={(event) => handleKeyDown(event, index)}
            ref={(element) => {
              itemRefs.current[index] = element;
            }}
            role="radio"
            // One stop for Tab: the chosen avatar (or the first free one when the choice is not available)
            tabIndex={avatar.id === tabStopId ? 0 : -1}
            type="button"
          >
            {/* The button already carries the name: the picture adds nothing to it */}
            <Avatar alt="" id={avatar.id} size="m" state={taken ? "taken" : checked ? "selected" : "default"} />
          </button>
        );
      })}
    </div>
  );
}

export default AvatarPicker;
