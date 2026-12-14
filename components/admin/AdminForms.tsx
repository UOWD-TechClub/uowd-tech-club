"use client";

import { useActionState, useState } from "react";
import { addAdmin, updateAccount, updateRoles } from "@/app/admin/(portal)/admins/actions";
import type { FormState } from "@/lib/admin/forms";
import { ROLE_HINTS, ROLE_LABELS, ROLES, type Role } from "@/lib/auth/roles";
import { ALWAYS_ALLOWED } from "./AccessGate";
import { FormMessage, SaveButton } from "./FormBits";

/**
 * The role checkboxes, sent as `roles`. Admin covers every section, so while
 * it is ticked the others show ticked and can't be changed (and aren't sent).
 */
export function RolePicker({ initial = [], idPrefix }: { initial?: Role[]; idPrefix: string }) {
  const [picked, setPicked] = useState<Role[]>(initial);
  const admin = picked.includes("admin");
  const toggle = (role: Role, on: boolean) => setPicked((list) => (on ? [...list, role] : list.filter((r) => r !== role)));
  return (
    <div className="adm-roles" role="group" aria-labelledby={`${idPrefix}-roles`}>
      {ROLES.map((role) => (
        <label key={role} className="adm-role" data-role={role} title={ROLE_HINTS[role]}>
          <input
            type="checkbox"
            name="roles"
            value={role}
            checked={picked.includes(role) || (admin && role !== "admin")}
            disabled={admin && role !== "admin"}
            onChange={(e) => toggle(role, e.target.checked)}
          />
          <span>{ROLE_LABELS[role]}</span>
        </label>
      ))}
    </div>
  );
}

/** A user's roles, edited under their row in the list. */
export function RolesForm({ id, roles, onCancel }: { id: string; roles: Role[]; onCancel: () => void }) {
  const [state, action] = useActionState<FormState, FormData>(updateRoles, {});
  const prefix = `roles-${id}`;
  return (
    <form action={action} className="adm-roles-form">
      <input type="hidden" name="id" value={id} />
      <FormMessage error={state.error} />
      <p id={`${prefix}-roles`} className="adm-roles-label">Roles</p>
      <RolePicker initial={roles} idPrefix={prefix} />
      <div className="adm-roles-form-actions">
        <button type="button" className="adm-btn adm-btn-ghost" onClick={onCancel}>Cancel</button>
        <SaveButton label="Save roles" />
      </div>
    </form>
  );
}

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
      <div className="adm-field">
        <label id="new-roles" className="adm-required">Roles</label>
        <div>
          <RolePicker idPrefix="new" />
          <p className="adm-hint">What they can change. An events user changes only Events, and so on; Admin changes everything, users included. Everyone can still look at every page.</p>
        </div>
      </div>
      <div className="adm-actions">
        <SaveButton label="Add user" />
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
    // Your own account: open to every role.
    <form action={action} className="adm-form" {...{ [ALWAYS_ALLOWED]: "" }}>
      <FormMessage error={state.error} />
      <div className="adm-field">
        <label htmlFor="account-name" className="adm-required">Name</label>
        <div>
          <input id="account-name" name="name" className="adm-input" required maxLength={80} defaultValue={name} autoComplete="name" />
          <p className="adm-hint">How you show in the portal and its activity log.</p>
        </div>
      </div>
      <div className="adm-field">
        <label htmlFor="current" className={changingPassword ? "adm-required" : undefined}>Current password</label>
        <input id="current" name="current" type="password" className="adm-input" required={changingPassword} autoComplete="current-password" />
      </div>
      <div className="adm-field">
        <label htmlFor="next" className={changingPassword ? "adm-required" : undefined}>New password</label>
        <div>
          <input id="next" name="next" type="password" className="adm-input" required={changingPassword} minLength={10} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
          <p className="adm-hint">Leave empty to keep your password.</p>
        </div>
      </div>
      <div className="adm-field">
        <label htmlFor="confirm" className={changingPassword ? "adm-required" : undefined}>Reconfirm new password</label>
        <input id="confirm" name="confirm" type="password" className="adm-input" required={changingPassword} minLength={10} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </div>
      <div className="adm-actions">
        <SaveButton label="Save changes" />
      </div>
    </form>
  );
}
