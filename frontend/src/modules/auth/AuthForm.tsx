import { useEffect, useId, useRef } from "react";
import { Link, Navigate } from "react-router-dom";

import Host from "../../components/Host/Host";
import { resolveStartRoute } from "../../app/session/resolveStartRoute";
import { useSession } from "../../app/session/useSession";
import { errorMessage, errorMessageKey, isConnectionProblem } from "../../services/errorMessage";
import { ErrorBanner } from "../../shared/components/ErrorBanner";
import { PasswordField } from "../../shared/components/PasswordField";
import { PrimaryButton } from "../../shared/components/Buttons";
import { TextField } from "../../shared/components/TextField";
import { useI18n } from "../../shared/i18n";
import { AlertCircleIcon } from "../../shared/icons/Icons";
import { splitLastSentence } from "./splitLastSentence";
import { useAuthForm, type AuthMode } from "./useAuthForm";
import "./AuthForm.css";

interface AuthFormProps {
  readonly mode: AuthMode;
  /** "Log in?" from "this email is taken" opens the login with the email already typed */
  readonly initialEmail?: string;
}

/**
 * Registration and login: one form, two modes. On a phone the elephant sits small above the title, on a
 * wide screen it stands next to a white card. The texts and rules come from the designer's handoff.
 */
export function AuthForm({ mode, initialEmail }: AuthFormProps) {
  const { t } = useI18n();
  const session = useSession();
  const form = useAuthForm(mode, initialEmail);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);
  const consentErrorId = useId();
  const isRegister = mode === "register";

  // After a failed check the cursor goes to the first field that needs attention
  const { errors } = form;
  useEffect(() => {
    if (errors.email) emailRef.current?.focus();
    else if (errors.password) passwordRef.current?.focus();
    else if (errors.consent) consentRef.current?.focus();
  }, [errors]);

  if (session.mode === "loading" || session.mode === "error") return null;
  // A parent who is already in has nothing to do here; a guest may register or log in
  if (session.mode === "parent") {
    return <Navigate replace to={resolveStartRoute({ ...session, mode: "parent" })} />;
  }

  const emailError = errors.email
    ? errors.email === "EMAIL_TAKEN"
      ? <EmailTaken email={form.email.trim()} />
      : t(errorMessageKey(errors.email))
    : undefined;
  const passwordError = errors.password ? t(errorMessageKey(errors.password)) : undefined;
  const connection = form.requestError !== null && isConnectionProblem(form.requestError);

  return (
    <div className={`auth auth--${mode}`}>
      <div aria-hidden="true" className="auth__visual">
        <Host className="auth__host-large" />
      </div>

      <section className="auth__card">
        <header className="auth__head">
          <div aria-hidden="true" className="auth__badge">
            <Host className="auth__host-small" />
          </div>
          <h1 className="auth__title">{t(isRegister ? "auth.register.title" : "auth.login.title")}</h1>
          <p className="auth__sub">{t(isRegister ? "auth.register.sub" : "auth.login.sub")}</p>
        </header>

        <form className="auth__form" noValidate onSubmit={form.submit}>
          {form.requestError !== null && (
            <ErrorBanner
              action={connection ? { label: t("common.retry"), onClick: () => form.submit() } : undefined}
              variant={connection ? "network" : "problem"}
            >
              {errorMessage(form.requestError, t)}
            </ErrorBanner>
          )}

          <TextField
            autoComplete="email"
            dir="ltr"
            error={emailError}
            inputMode="email"
            label={t("auth.email.label")}
            onChange={(event) => form.setEmail(event.target.value)}
            ref={emailRef}
            spellCheck={false}
            type="email"
            value={form.email}
          />

          <PasswordField
            autoComplete={isRegister ? "new-password" : "current-password"}
            error={passwordError}
            hint={isRegister ? t("auth.password.hint") : undefined}
            label={t("auth.password.label")}
            onChange={(event) => form.setPassword(event.target.value)}
            ref={passwordRef}
            value={form.password}
          />

          {isRegister && (
            <div className={`auth__consent ${errors.consent ? "auth__consent--error" : ""}`.trim()}>
              <label className="auth__consent-row">
                <input
                  aria-describedby={errors.consent ? consentErrorId : undefined}
                  aria-invalid={errors.consent ? true : undefined}
                  checked={form.consent}
                  className="auth__checkbox"
                  onChange={(event) => form.setConsent(event.target.checked)}
                  ref={consentRef}
                  type="checkbox"
                />
                <span>
                  <ConsentLabel text={t("auth.consent.label")} />
                </span>
              </label>
              {errors.consent && (
                <p className="auth__consent-error" id={consentErrorId}>
                  <AlertCircleIcon className="auth__consent-icon" />
                  {t(errorMessageKey(errors.consent))}
                </p>
              )}
            </div>
          )}

          <PrimaryButton disabled={form.blocked} loading={form.submitting} type="submit">
            {form.submitting
              ? t(isRegister ? "auth.register.loading" : "auth.login.loading")
              : t(isRegister ? "auth.register.submit" : "auth.login.submit")}
          </PrimaryButton>
        </form>

        <p className="auth__switch">
          {t(isRegister ? "auth.haveAccount" : "auth.noAccount")}{" "}
          <Link to={isRegister ? "/login" : "/register"}>
            {t(isRegister ? "auth.login.submit" : "auth.register.submit")}
          </Link>
        </p>
      </section>
    </div>
  );
}

/** "This email is registered. Log in?": the question is a link to the login, with the email typed in */
function EmailTaken({ email }: { readonly email: string }) {
  const { t } = useI18n();
  const [sentence, question] = splitLastSentence(t("auth.email.taken"));

  return (
    <>
      {sentence}
      <Link state={{ email }} to="/login">
        {question}
      </Link>
    </>
  );
}

/** "I agree with [the privacy policy]": the part in square brackets is the link */
function ConsentLabel({ text }: { readonly text: string }) {
  const match = /^(.*)\[(.+)\](.*)$/s.exec(text);
  if (!match) return <>{text}</>;

  return (
    <>
      {match[1]}
      <Link className="auth__policy-link" target="_blank" to="/privacy">
        {match[2]}
      </Link>
      {match[3]}
    </>
  );
}

export default AuthForm;
