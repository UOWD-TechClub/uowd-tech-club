"use client";

import { useActionState } from "react";
import { signIn, type LoginState } from "@/app/admin/login/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, {});
  return (
    <form action={action} className="adm-form" style={{ marginTop: 26 }}>
      {state.error && (
        <p className="adm-error" role="alert">
          {state.error}
        </p>
      )}
      <div className="adm-field adm-field-stack">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required className="adm-input" defaultValue={state.email} />
      </div>
      <div className="adm-field adm-field-stack">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="adm-input" />
      </div>
      <button type="submit" className="adm-btn" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
