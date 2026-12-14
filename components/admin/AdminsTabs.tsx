"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { removeAdmin } from "@/app/admin/(portal)/admins/actions";
import { AccountForm, AddAdminForm } from "./AdminForms";
import { ConfirmButton } from "./FormBits";

export type AdminListItem = { id: string; name: string; email: string; added: string; lastSignIn: string };

type Tab = "admins" | "add" | "password";

/** Two letters for the name's tile: first and last initials, or a single name's first two letters. */
function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

/**
 * The admins page below its heading: tabs for the list, adding an admin and
 * your own name and password. Every panel stays mounted (only hidden), so a
 * half-filled form or its error survives a look at another tab.
 */
export function AdminsTabs({
  admins,
  meId,
  meName,
  initialTab = "admins",
  added,
  passwordChanged,
}: {
  admins: AdminListItem[];
  meId: string;
  meName: string;
  initialTab?: Tab;
  added?: string;
  passwordChanged?: boolean;
}) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [query, setQuery] = useState("");
  const base = useId();
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ admins: null, add: null, password: null });

  const tabs: { id: Tab; label: string }[] = [
    { id: "admins", label: `Admins (${admins.length})` },
    { id: "add", label: "Add an admin" },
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
  const shown = needle ? admins.filter((a) => a.name.toLowerCase().includes(needle) || a.email.toLowerCase().includes(needle)) : admins;

  return (
    <>
      <div className="adm-tabs" role="tablist" aria-label="Admins">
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
            onClick={() => setTab(t.id)}
            onKeyDown={onTabKey}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`${base}-panel-admins`} aria-labelledby={`${base}-tab-admins`} hidden={tab !== "admins"} className="adm-tab-panel">
        {added && <p className="adm-flash" style={{ marginBottom: 20 }}>Added {added}.</p>}
        <div className="adm-admins-tools">
          <label className="adm-admins-search">
            <span className="adm-sr">Search names and emails</span>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="m15.5 15.5 5 5" />
            </svg>
            <input className="adm-input" type="search" placeholder="Search names and emails" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
        </div>
        <table className="adm-table adm-admins-table">
          <thead>
            <tr>
              <th>Admin</th>
              <th className="adm-hide-sm">Added</th>
              <th>Last sign-in</th>
              <th>
                <span className="adm-sr">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((admin) => (
              <tr key={admin.id} className="adm-row">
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
                <td className="adm-cell-mono adm-hide-sm">{admin.added}</td>
                <td className="adm-cell-mono">{admin.lastSignIn}</td>
                <td>
                  {admin.id !== meId && (
                    <form action={removeAdmin} className="adm-row-actions adm-admins-actions">
                      <input type="hidden" name="id" value={admin.id} />
                      <ConfirmButton label="Remove" className="adm-btn adm-btn-danger adm-admins-remove" confirm={`Remove ${admin.name}? They are signed out straight away.`} />
                    </form>
                  )}
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={4} className="adm-cell-mono adm-admins-none">
                  No admins match “{query.trim()}”
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div role="tabpanel" id={`${base}-panel-add`} aria-labelledby={`${base}-tab-add`} hidden={tab !== "add"} className="adm-tab-panel">
        <div className="adm-tab-form adm-form-card">
          <h2 className="adm-form-card-title">Add an admin</h2>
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
