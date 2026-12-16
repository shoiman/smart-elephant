import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from "react";

import "./Dialog.css";

interface DialogProps {
  readonly title: string;
  /** Called by Escape and by a press on the dimmed background */
  readonly onClose: () => void;
  readonly children: ReactNode;
  /** The buttons at the bottom; the first one gets the focus (the safe one: "Cancel"). Left out: the content has its own */
  readonly actions?: ReactNode;
}

const FOCUSABLE = 'button:not([aria-disabled="true"]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * A modal window: a sheet from the bottom on a phone, a window in the middle on a wide screen.
 * Focus goes inside and stays there (Tab cycles), Escape closes, and the focus returns to where it was.
 */
export function Dialog({ title, onClose, children, actions }: DialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const first = actionsRef.current?.querySelector<HTMLElement>("button") ?? dialogRef.current?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();
    return () => before?.focus();
  }, []);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;

    const items = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div className="dialog-backdrop" onClick={onClose} onKeyDown={handleKeyDown} role="presentation">
      <div
        aria-labelledby={titleId}
        aria-modal="true"
        className="dialog"
        onClick={(event) => event.stopPropagation()}
        ref={dialogRef}
        role="dialog"
      >
        <h2 className="dialog__title" id={titleId}>
          {title}
        </h2>
        <div className="dialog__body">{children}</div>
        {actions && (
          <div className="dialog__actions" ref={actionsRef}>
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}

export default Dialog;
