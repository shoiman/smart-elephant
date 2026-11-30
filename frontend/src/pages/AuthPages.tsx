import { useLocation } from "react-router-dom";

import { AuthForm } from "../modules/auth/AuthForm";

/** The login screen; opened from "this email is taken" with the email already typed (router state) */
export function LoginPage() {
  const state: unknown = useLocation().state;
  const email =
    typeof state === "object" && state !== null && "email" in state && typeof state.email === "string"
      ? state.email
      : "";

  return <AuthForm initialEmail={email} mode="login" />;
}

export function RegisterPage() {
  return <AuthForm mode="register" />;
}
