import type { ReactNode } from "react";

import { AlertCircleIcon, WifiOffIcon } from "../icons/Icons";
import "./ErrorBanner.css";

interface ErrorBannerProps {
  readonly children: ReactNode;
  /** "network" shows the crossed-out Wi-Fi icon instead of the exclamation mark */
  readonly variant?: "problem" | "network";
  /** A way out next to the text, e.g. "Try again" */
  readonly action?: { readonly label: string; readonly onClick: () => void };
}

/** A calm band above a form or a screen: what happened, and what to do. Read out at once (role="alert"). */
export function ErrorBanner({ children, variant = "problem", action }: ErrorBannerProps) {
  const Icon = variant === "network" ? WifiOffIcon : AlertCircleIcon;

  return (
    <div className="error-banner" role="alert">
      <Icon className="error-banner__icon" />
      <p className="error-banner__text">{children}</p>
      {action && (
        <button className="error-banner__action" onClick={action.onClick} type="button">
          {action.label}
        </button>
      )}
    </div>
  );
}

export default ErrorBanner;
