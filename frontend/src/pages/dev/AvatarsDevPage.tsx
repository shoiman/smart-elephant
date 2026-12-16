import { useState } from "react";

import { Avatar, type AvatarSize, type AvatarState } from "../../components/Avatar/Avatar";
import { AvatarPicker } from "../../components/AvatarPicker/AvatarPicker";
import { AVATAR_IDS, type AvatarId } from "../../data/avatars/avatars";
import "./AvatarsDevPage.css";

const SIZES: readonly AvatarSize[] = ["s", "m", "l"];
const STATES: readonly AvatarState[] = ["default", "selected", "taken"];

/**
 * Developer page (npm run dev only, not in the production build): every avatar in every size and state,
 * and a working picker. For checking by eye: nothing is cut off, 320 / 768 / 1280, Hebrew, reduced motion.
 * The texts here are for developers, so they are not translated.
 */
export function AvatarsDevPage() {
  const [value, setValue] = useState<AvatarId | undefined>(undefined);
  const [taken, setTaken] = useState<readonly AvatarId[]>(["fox", "owl"]);

  function toggleTaken(id: AvatarId) {
    setTaken((current) => (current.includes(id) ? current.filter((other) => other !== id) : [...current, id]));
  }

  return (
    <div className="avatars-dev">
      <h1>Avatars (dev only)</h1>

      <section>
        <h2>All 12 in s / m / l</h2>
        {SIZES.map((size) => (
          <div className="avatars-dev__row" key={size}>
            <strong>{size}</strong>
            {AVATAR_IDS.map((id) => (
              <Avatar id={id} key={id} size={size} />
            ))}
            <Avatar id="guest" size={size} />
          </div>
        ))}
      </section>

      <section>
        <h2>States</h2>
        {SIZES.map((size) => (
          <div className="avatars-dev__row" key={size}>
            <strong>{size}</strong>
            {STATES.map((state) => (
              <Avatar id="cockatoo" key={state} size={size} state={state} />
            ))}
            <Avatar id="guest" size={size} state="selected" />
          </div>
        ))}
      </section>

      <section>
        <h2>Picker (value: {value ?? "none: first free is shown"})</h2>
        <p>Taken by brothers and sisters (tap to toggle): {taken.join(", ") || "nobody"}</p>
        <div className="avatars-dev__row">
          {AVATAR_IDS.map((id) => (
            <button
              aria-pressed={taken.includes(id)}
              className="btn btn--secondary"
              key={id}
              onClick={() => toggleTaken(id)}
              type="button"
            >
              {id}
            </button>
          ))}
        </div>
        <AvatarPicker onChange={setValue} takenIds={taken} value={value} />
      </section>
    </div>
  );
}

export default AvatarsDevPage;
