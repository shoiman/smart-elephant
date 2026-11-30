import { useState } from "react";

import { useI18n } from "../i18n";
import { EyeIcon, EyeOffIcon } from "../icons/Icons";
import { TextField } from "./TextField";
import type { ComponentProps } from "react";
import "./PasswordField.css";

type PasswordFieldProps = Omit<ComponentProps<typeof TextField>, "type" | "endAdornment" | "dir">;

/** A password field with an eye button that shows or hides the characters */
export function PasswordField(props: PasswordFieldProps) {
  const { t } = useI18n();
  const [shown, setShown] = useState(false);

  return (
    <TextField
      {...props}
      // Passwords and emails are typed left to right, also in Hebrew; the field itself stays at the start side
      dir="ltr"
      endAdornment={
        <button
          aria-label={shown ? t("auth.password.hide") : t("auth.password.show")}
          aria-pressed={shown}
          className="password-field__toggle"
          onClick={() => setShown((current) => !current)}
          type="button"
        >
          {shown ? <EyeOffIcon className="password-field__icon" /> : <EyeIcon className="password-field__icon" />}
        </button>
      }
      type={shown ? "text" : "password"}
    />
  );
}

export default PasswordField;
