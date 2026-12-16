import type { MouseEvent, ReactNode } from "react";
import { Link } from "react-router-dom";

import "./Buttons.css";

interface ButtonProps {
  readonly children: ReactNode;
  readonly onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  readonly type?: "button" | "submit";
  /** Waiting for the server: a spinner shows, a second press does nothing */
  readonly loading?: boolean;
  readonly disabled?: boolean;
  /** "lg" is the main button of the welcome screen (64px instead of 60px) */
  readonly size?: "md" | "lg";
  readonly className?: string;
}

/**
 * The main button of a screen. It stays focusable while it is busy or switched off (aria-*, not the
 * disabled attribute), and a press in that time is swallowed, so a form cannot be sent twice.
 */
export function PrimaryButton({
  children,
  onClick,
  type = "button",
  loading = false,
  disabled = false,
  size = "md",
  className = "",
}: ButtonProps) {
  const inactive = loading || disabled;

  return (
    <button
      aria-busy={loading || undefined}
      aria-disabled={inactive || undefined}
      className={`pbtn pbtn--${size} ${inactive ? "pbtn--inactive" : ""} ${className}`.trim()}
      onClick={(event) => {
        if (inactive) {
          // Also stops a submit button from sending its form
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
      type={type}
    >
      {loading && <span aria-hidden="true" className="pbtn__spinner" />}
      {children}
    </button>
  );
}

interface SecondaryButtonProps {
  readonly children: ReactNode;
  /** Given: the button is a link to this route */
  readonly to?: string;
  readonly onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  readonly type?: "button" | "submit";
  readonly className?: string;
}

/** The quieter button next to a primary one (outline, green text) */
export function SecondaryButton({ children, to, onClick, type = "button", className = "" }: SecondaryButtonProps) {
  const classes = `sbtn ${className}`.trim();

  if (to !== undefined) {
    return (
      <Link className={classes} to={to}>
        {children}
      </Link>
    );
  }
  return (
    <button className={classes} onClick={onClick} type={type}>
      {children}
    </button>
  );
}
