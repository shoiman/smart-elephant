import type { InputHTMLAttributes, ReactNode, Ref } from "react";
import { useId } from "react";

import { AlertCircleIcon } from "../icons/Icons";
import "./TextField.css";

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "className"> {
  readonly label: string;
  /** Problem with the value: shown under the field, with an icon (never colour alone) */
  readonly error?: ReactNode;
  /** Quiet help under the field; replaced by the error while there is one */
  readonly hint?: string;
  /** A button inside the field at the end (the "show password" eye) */
  readonly endAdornment?: ReactNode;
  readonly ref?: Ref<HTMLInputElement>;
}

/** Label above, 56px field, error or hint below; the label and the messages are tied to the input for screen readers */
export function TextField({ label, error, hint, endAdornment, ref, ...inputProps }: TextFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const hasMessage = Boolean(error) || Boolean(hint);

  return (
    <div className="text-field">
      <label className="text-field__label" htmlFor={id}>
        {label}
      </label>
      <div className="text-field__control">
        <input
          {...inputProps}
          aria-describedby={hasMessage ? messageId : undefined}
          aria-invalid={error ? true : undefined}
          className={`text-field__input ${endAdornment ? "text-field__input--with-end" : ""}`.trim()}
          id={id}
          ref={ref}
        />
        {endAdornment && <span className="text-field__end">{endAdornment}</span>}
      </div>
      {error ? (
        <p className="text-field__error" id={messageId}>
          <AlertCircleIcon className="text-field__error-icon" />
          <span>{error}</span>
        </p>
      ) : (
        hint && (
          <p className="text-field__hint" id={messageId}>
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export default TextField;
