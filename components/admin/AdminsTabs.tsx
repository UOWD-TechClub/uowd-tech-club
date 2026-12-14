"use client";

import { Fragment, useId, useRef, useState, type KeyboardEvent } from "react";
import { removeAdmin } from "@/app/admin/(portal)/admins/actions";
import { ROLE_LABELS, type Role } from "@/lib/auth/roles";
import { AccountForm, AddAdminForm, RolesForm } from "./AdminForms";
import { ConfirmButton } from "./FormBits";

export type AdminListItem = { id: string; name: string; email: string; roles: Role[]; added: string; lastSignIn: string };

type Tab = "admins" | "add" | "password";

/** Two letters for the name's tile: first and last initials, or a single name's first two letters. */
function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

/**
 * The users page below its heading: tabs for the list (with each user's
 * roles), adding a user and your own name and password. Every panel stays mounted (only hidden), so a
 * half-filled form or its error survives a look at another tab.
 */
export function AdminsTabs({
  admins,
  meId,
  meName,
  initialTab = "admins",
  added,
  rolesSaved,
  passwordChanged,
}: {
  admins: AdminListItem[];
  meId: string;
  meName: string;
  initialTab?: Tab;
  added?: string;
  /** The user whose roles were just saved. */
  rolesSaved?: string;
  passwordChanged?: boolean;
}) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [query, setQuery] = useState("");
  // The user whose roles are open for editing under their row.
  const [editing, setEditing] = useState<string | null>(null);
  const base = useId();
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ admins: null, add: null, password: null });

  const tabs: { id: Tab; label: string }[] = [
    { id: "admins", label: `Users (${admins.length})` },
    { id: "add", label: "Add a user" },
    { id: "password", label: "Your account" },
  ];

  // Arrow keys, Home and End move between the tabs (the WAI-ARIA tabs pattern).
  function onTabKey(event: KeyboardEvent<HTMLButtonElement>) {
    const at = tabs.findIndex((t) => t.id === tab);
    const next =
      event.key === "ArrowRight" ? (at + 1) % tabs.length
      : event.key === "ArrowLeft" ? (at - 1 + tabs.length) % tabs.length
      : event.key === "Home" ? 0
      : event.key === "End" ? tabs.length - 1
      : -1;
    if (next < 0) return;
    event.preventDefault();
    setTab(tabs[next].id);
    tabRefs.current[tabs[next].id]?.focus();
  }

  const needle = query.trim().toLowerCase();
  const shown = needle
    ? admins.filter(
        (a) =>
          a.name.toLowerCase().includes(needle) ||
          a.email.toLowerCase().includes(needle) ||
          a.roles.some((role) => ROLE_LABELS[role].toLowerCase().includes(needle)),
      )
    : admins;
  const savedName = rolesSaved && admins.find((a) => a.id === rolesSaved)?.name;

  return (
    <>
      <div className="adm-tabs" role="tablist" aria-label="Users">
        {tabs.map((t) => (
          <button
            key={t.id}
            ref={(el) => {
              tabRefs.current[t.id] = el;
            }}
            type="button"
            role="tab"
            id={`${base}-tab-${t.id}`}
            aria-controls={`${base}-panel-${t.id}`}
            aria-selected={tab === t.id}
            tabIndex={tab === t.id ? 0 : -1}
            className="adm-tab"
            data-viewing
            onClick={() => setTab(t.id)}
            onKeyDown={onTabKey}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`${base}-panel-admins`} aria-labelledby={`${base}-tab-admins`} hidden={tab !== "admins"} className="adm-tab-panel">
        {added && <p className="adm-flash" style={{ marginBottom: 20 }}>Added {added}.</p>}
        {savedName && <p className="adm-flash" style={{ marginBottom: 20 }}>Saved {savedName}&apos;s roles.</p>}
        <div className="adm-admins-tools">
          <label className="adm-admins-search">
            <span className="adm-sr">Search names, emails and roles</span>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="m15.5 15.5 5 5" />
            </svg>
            <input className="adm-input" data-viewing type="search" placeholder="Search names, emails and roles" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
        </div>
        <table className="adm-table adm-admins-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Roles</th>
              <th className="adm-hide-sm">Added</th>
              <th>Last sign-in</th>
              <th>
                <span className="adm-sr">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((admin) => (
              <Fragment key={admin.id}>
              <tr className="adm-row">
                <td>
                  <div className="adm-admin-cell">
                    <span className="adm-monogram" aria-hidden="true">{initials(admin.name)}</span>
                    <div>
                      <p className="adm-row-title adm-admin-name">
                        {admin.name} {admin.id === meId && <span className="adm-tag">You</span>}
                      </p>
                      <p className="adm-note adm-admin-email">{admin.email}</p>
                    </div>
                  </div>
                </td>
                <td>
                  <ul className="adm-role-tags" aria-label={`${admin.name}'s roles`}>
                    {admin.roles.length ? (
                      admin.roles.map((role) => (
                        <li key={role} className="adm-tag" data-role={role}>
                          {ROLE_LABELS[role]}
                        </li>
                      ))
                    ) : (
                      <li className="adm-note">None</li>
                    )}
                  </ul>
                </td>
                <td className="adm-cell-mono adm-hide-sm">{admin.added}</td>
                <td className="adm-cell-mono">{admin.lastSignIn}</td>
                <td>
                  {/* No one changes their own roles or removes themselves. */}
                  {admin.id !== meId && (
                    <div className="adm-row-actions adm-admins-actions">
                      <button
                        type="button"
                        className="adm-btn adm-btn-ghost adm-admins-roles"
                        aria-expanded={editing === admin.id}
                        onClick={() => setEditing(editing === admin.id ? null : admin.id)}
                      >
                        Roles
                      </button>
                      <form action={removeAdmin}>
                        <input type="hidden" name="id" value={admin.id} />
                        <ConfirmButton label="Remove" className="adm-btn adm-btn-danger adm-admins-remove" confirm={`Remove ${admin.name}? They are signed out straight away.`} />
                      </form>
                    </div>
                  )}
                </td>
              </tr>
              {editing === admin.id && (
                <tr className="adm-roles-row">
                  <td colSpan={5}>
                    <RolesForm id={admin.id} roles={admin.roles} onCancel={() => setEditing(null)} />
                  </td>
                </tr>
              )}
              </Fragment>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={5} className="adm-cell-mono adm-admins-none">
                  No users match “{query.trim()}”
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div role="tabpanel" id={`${base}-panel-add`} aria-labelledby={`${base}-tab-add`} hidden={tab !== "add"} className="adm-tab-panel">
        <div className="adm-tab-form adm-form-card">
          <h2 className="adm-form-card-title">Add a user</h2>
          <div className="adm-form-card-body">
            <AddAdminForm />
          </div>
        </div>
      </div>

      <div role="tabpanel" id={`${base}-panel-password`} aria-labelledby={`${base}-tab-password`} hidden={tab !== "password"} className="adm-tab-panel">
        <div className="adm-tab-form adm-form-card">
          <h2 className="adm-form-card-title">Your account</h2>
          <div className="adm-form-card-body">
            {passwordChanged && <p className="adm-flash" style={{ marginBottom: 16 }}>Saved.</p>}
            <AccountForm name={meName} />
          </div>
        </div>
      </div>
    </>
  );
}
