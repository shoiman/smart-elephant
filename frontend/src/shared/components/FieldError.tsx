import type { ReactNode } from "react";

import { AlertCircleIcon } from "../icons/Icons";
import "./FieldError.css";

interface FieldErrorProps {
  /** Id for aria-describedby of the field the message belongs to */
  readonly id: string;
  readonly children: ReactNode;
}

/** A problem with a field: an icon and the text under the field (the icon, so colour is not the only sign) */
export function FieldError({ id, children }: FieldErrorProps) {
  return (
    <p className="field-error" id={id}>
      <AlertCircleIcon className="field-error__icon" />
      <span>{children}</span>
    </p>
  );
}

export default FieldError;
