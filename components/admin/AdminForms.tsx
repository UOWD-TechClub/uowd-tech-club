"use client";

import { useActionState, useState } from "react";
import { addAdmin, updateAccount } from "@/app/admin/(portal)/admins/actions";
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

/** Your name, and your password: leave the password fields empty to keep it. */
export function AccountForm({ name }: { name: string }) {
  const [state, action] = useActionState<FormState, FormData>(updateAccount, {});
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  // The current password is needed only to set a new one.
  const changingPassword = Boolean(next || confirm);
  return (
    <form action={action} className="adm-form">
      <FormMessage error={state.error} />
      <div className="adm-field">
        <label htmlFor="account-name" className="adm-required">Name</label>
        <div>
          <input id="account-name" name="name" className="adm-input" required maxLength={80} defaultValue={name} autoComplete="name" />
          <p className="adm-hint">How you show in the portal and its activity log.</p>
        </div>
      </div>
      <div className="adm-field">
        <label htmlFor="current" className={changingPassword ? "adm-required" : undefined}>Current</label>
        <input id="current" name="current" type="password" className="adm-input" required={changingPassword} autoComplete="current-password" />
      </div>
      <div className="adm-field">
        <label htmlFor="next" className={changingPassword ? "adm-required" : undefined}>New</label>
        <div>
          <input id="next" name="next" type="password" className="adm-input" required={changingPassword} minLength={10} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
          <p className="adm-hint">Leave empty to keep your password.</p>
        </div>
      </div>
      <div className="adm-field">
        <label htmlFor="confirm" className={changingPassword ? "adm-required" : undefined}>Again</label>
        <input id="confirm" name="confirm" type="password" className="adm-input" required={changingPassword} minLength={10} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </div>
      <div className="adm-actions">
        <SaveButton label="Save changes" />
      </div>
    </form>
  );
}
