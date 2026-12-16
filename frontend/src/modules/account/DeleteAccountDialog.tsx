import { useId, useRef, useState, type FormEvent } from "react";

import { useSession } from "../../app/session/useSession";
import { errorMessage, errorMessageKey } from "../../services/errorMessage";
import { HttpClientError } from "../../services/http-client";
import { Dialog } from "../../shared/components/Dialog";
import { ErrorBanner } from "../../shared/components/ErrorBanner";
import { PasswordField } from "../../shared/components/PasswordField";
import { useI18n } from "../../shared/i18n";

interface DeleteAccountDialogProps {
  readonly onClose: () => void;
}

/**
 * "Delete account?": everything of the family goes for good, so the parent types the password to confirm.
 * A wrong password is shown under the field; any other failure (no connection) as a banner. When the
 * account is gone the session becomes anonymous and the screen behind the window leaves by itself.
 */
export function DeleteAccountDialog({ onClose }: DeleteAccountDialogProps) {
  const { t } = useI18n();
  const { deleteAccount } = useSession();
  const formId = useId();
  const [password, setPassword] = useState("");
  const [wrongPassword, setWrongPassword] = useState(false);
  const [failure, setFailure] = useState<unknown>(null);
  const [deleting, setDeleting] = useState(false);
  /** The state lags one render behind a fast double press; the ref does not */
  const inFlight = useRef(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current || password === "") return;

    inFlight.current = true;
    setDeleting(true);
    setWrongPassword(false);
    setFailure(null);
    deleteAccount(password)
      .catch((error: unknown) => {
        if (error instanceof HttpClientError && error.code === "WRONG_PASSWORD") {
          setWrongPassword(true);
        } else {
          console.error("Failed to delete the account:", error);
          setFailure(error);
        }
      })
      .finally(() => {
        inFlight.current = false;
        setDeleting(false);
      });
  }

  const inactive = deleting || password === "";

  return (
    <Dialog
      actions={
        <>
          <button className="dialog-button dialog-button--calm" onClick={onClose} type="button">
            {t("common.cancel")}
          </button>
          <button
            aria-busy={deleting || undefined}
            aria-disabled={inactive || undefined}
            className="dialog-button dialog-button--danger"
            form={formId}
            type="submit"
          >
            {deleting ? t("account.deleting") : t("account.delete.confirm")}
          </button>
        </>
      }
      onClose={onClose}
      title={t("account.delete.title")}
    >
      <p>{t("account.delete.body")}</p>
      <form id={formId} noValidate onSubmit={submit}>
        {failure !== null && <ErrorBanner variant="network">{errorMessage(failure, t)}</ErrorBanner>}
        <PasswordField
          autoComplete="current-password"
          error={wrongPassword ? t(errorMessageKey("WRONG_PASSWORD")) : undefined}
          label={t("account.delete.password")}
          onChange={(event) => {
            setPassword(event.target.value);
            setWrongPassword(false);
          }}
          value={password}
        />
      </form>
    </Dialog>
  );
}
