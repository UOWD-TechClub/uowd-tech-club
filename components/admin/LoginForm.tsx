"use client";

import { useActionState, useState } from "react";
import { signIn, type LoginState } from "@/app/admin/login/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, {});
  const [shown, setShown] = useState(false);
  return (
    <form action={action} className="adm-login-form">
      {state.error && (
        <p className="adm-login-error" role="alert">
          {state.error}
        </p>
      )}
      <div className="adm-login-field adm-login-step">
        <label htmlFor="email">Email</label>
        <div className="adm-login-input">
          <input id="email" name="email" type="email" autoComplete="username" required defaultValue={state.email} />
        </div>
      </div>
      <div className="adm-login-field adm-login-step">
        <label htmlFor="password">Password</label>
        <div className="adm-login-input">
          <input id="password" name="password" type={shown ? "text" : "password"} autoComplete="current-password" required />
          <button
            type="button"
            className="adm-login-show"
            aria-pressed={shown}
            aria-controls="password"
            onClick={() => setShown((value) => !value)}
          >
            {shown ? "Hide" : "Show"}
          </button>
        </div>
      </div>
      <button type="submit" className="adm-login-submit adm-login-step" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"} <span aria-hidden="true">→</span>
      </button>
    </form>
  );
}
