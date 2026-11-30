import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";

import { useSession } from "../../app/session/useSession";
import type { ApiErrorCode } from "../../services/api-types";
import { HttpClientError } from "../../services/http-client";
import { checkEmail, checkPassword } from "./validation";

export type AuthMode = "login" | "register";

/** Problems that belong to one field, as backend error codes (the client checks produce the same codes) */
export interface FieldErrors {
  readonly email?: ApiErrorCode;
  readonly password?: ApiErrorCode;
  readonly consent?: ApiErrorCode;
}

/** How long the backend refuses a login after too many wrong passwords */
export const LOGIN_BLOCK_MS = 15 * 60 * 1000;

export interface AuthForm {
  readonly email: string;
  readonly password: string;
  readonly consent: boolean;
  readonly setEmail: (value: string) => void;
  readonly setPassword: (value: string) => void;
  readonly setConsent: (value: boolean) => void;
  readonly errors: FieldErrors;
  /** What went wrong with the request itself (wrong password, blocked, no connection); null otherwise */
  readonly requestError: unknown;
  readonly submitting: boolean;
  /** The backend said "too many attempts": the button stays off until the block is over */
  readonly blocked: boolean;
  /** Also callable without an event: the "try again" button of the no-connection banner */
  readonly submit: (event?: FormEvent) => void;
}

/**
 * State and rules of the registration and login form. The screen checks the fields first; a problem the
 * server finds comes back as an error code and lands at the same field. Sending twice is impossible:
 * while a request is on its way, a second press does nothing.
 */
export function useAuthForm(mode: AuthMode, initialEmail = ""): AuthForm {
  const { register, login } = useSession();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [requestError, setRequestError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);
  const [blockedUntil, setBlockedUntil] = useState<number | null>(null);
  /** The state above lags one render behind a fast double press; the ref does not */
  const inFlight = useRef(false);

  useEffect(() => {
    if (blockedUntil === null) return undefined;
    const timer = window.setTimeout(() => setBlockedUntil(null), Math.max(0, blockedUntil - Date.now()));
    return () => window.clearTimeout(timer);
  }, [blockedUntil]);

  const validate = useCallback((): FieldErrors => {
    const found: { email?: ApiErrorCode; password?: ApiErrorCode; consent?: ApiErrorCode } = {};
    const emailProblem = checkEmail(email);
    if (emailProblem) found.email = emailProblem;
    // A login with a short password simply fails on the server ("wrong email or password"), as it should
    const passwordProblem = mode === "register" ? checkPassword(password) : null;
    if (passwordProblem) found.password = passwordProblem;
    if (mode === "register" && !consent) found.consent = "CONSENT_REQUIRED";
    return found;
  }, [consent, email, mode, password]);

  const handleServerError = useCallback((error: unknown) => {
    if (error instanceof HttpClientError) {
      switch (error.code) {
        case "INVALID_EMAIL":
        case "EMAIL_TAKEN":
          setErrors({ email: error.code });
          return;
        case "PASSWORD_TOO_SHORT":
        case "PASSWORD_TOO_LONG":
          setErrors({ password: error.code });
          return;
        case "CONSENT_REQUIRED":
          setErrors({ consent: error.code });
          return;
        case "TOO_MANY_ATTEMPTS":
          setBlockedUntil(Date.now() + LOGIN_BLOCK_MS);
          break;
      }
    }
    setRequestError(error);
  }, []);

  const submit = useCallback(
    (event?: FormEvent) => {
      event?.preventDefault();
      if (inFlight.current || blockedUntil !== null) return;

      setRequestError(null);
      const found = validate();
      setErrors(found);
      if (Object.keys(found).length > 0) return;

      inFlight.current = true;
      setSubmitting(true);
      const request =
        mode === "register"
          ? register({ email: email.trim(), password, privacyConsent: consent })
          : login({ email: email.trim(), password });
      request.catch(handleServerError).finally(() => {
        inFlight.current = false;
        setSubmitting(false);
      });
    },
    [blockedUntil, consent, email, handleServerError, login, mode, password, register, validate],
  );

  // Typing in a field takes its old problem away: the person is already fixing it
  const clearError = useCallback((field: keyof FieldErrors) => {
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  }, []);
  const changeEmail = useCallback((value: string) => {
    setEmail(value);
    clearError("email");
  }, [clearError]);
  const changePassword = useCallback((value: string) => {
    setPassword(value);
    clearError("password");
  }, [clearError]);
  const changeConsent = useCallback((value: boolean) => {
    setConsent(value);
    clearError("consent");
  }, [clearError]);

  return {
    email,
    password,
    consent,
    setEmail: changeEmail,
    setPassword: changePassword,
    setConsent: changeConsent,
    errors,
    requestError,
    submitting,
    blocked: blockedUntil !== null,
    submit,
  };
}
