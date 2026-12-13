"use client";

import { useActionState } from "react";
import { addAdmin, changePassword } from "@/app/admin/(portal)/admins/actions";
import type { FormState } from "@/lib/admin/forms";
import { FormMessage, SaveButton } from "./FormBits";

export function AddAdminForm() {
  const [state, action] = useActionState<FormState, FormData>(addAdmin, {});
  return (
    <form action={action} className="adm-form">
      <FormMessage error={state.error} />
      <div className="adm-field">
        <label htmlFor="new-name" className="adm-required">Name</label>
        <input id="new-name" name="name" className="adm-input" required maxLength={80} autoComplete="off" />
      </div>
      <div className="adm-field">
        <label htmlFor="new-email" className="adm-required">Email</label>
        <input id="new-email" name="email" type="email" className="adm-input" required autoComplete="off" />
      </div>
      <div className="adm-field">
        <label htmlFor="new-password" className="adm-required">Password</label>
        <div>
          <input id="new-password" name="password" type="password" className="adm-input" required minLength={10} autoComplete="new-password" />
          <p className="adm-hint">At least 10 characters. Share it with them privately; they can change it here after signing in.</p>
        </div>
      </div>
      <div className="adm-actions">
        <SaveButton label="Add admin" />
      </div>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, action] = useActionState<FormState, FormData>(changePassword, {});
  return (
    <form action={action} className="adm-form">
      <FormMessage error={state.error} />
      <div className="adm-field">
        <label htmlFor="current" className="adm-required">Current</label>
        <input id="current" name="current" type="password" className="adm-input" required autoComplete="current-password" />
      </div>
      <div className="adm-field">
        <label htmlFor="next" className="adm-required">New</label>
        <input id="next" name="next" type="password" className="adm-input" required minLength={10} autoComplete="new-password" />
      </div>
      <div className="adm-field">
        <label htmlFor="confirm" className="adm-required">Again</label>
        <input id="confirm" name="confirm" type="password" className="adm-input" required minLength={10} autoComplete="new-password" />
      </div>
      <div className="adm-actions">
        <SaveButton label="Change password" />
      </div>
    </form>
  );
}
