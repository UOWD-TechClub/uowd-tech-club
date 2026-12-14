import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/admin/AdminForms";
import { AdminTitle } from "@/components/admin/Brand";
import { canEdit } from "@/lib/auth/roles";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Settings" };

// Reads the session on every request.
export const instant = false;

// Your own account's name and password (updateAccount in ../admins/actions.ts).
// Only admins have Settings: anyone else is sent to the overview.
export default async function SettingsPage({ searchParams }: PageProps<"/admin/settings">) {
  const me = await requireAdmin();
  if (!canEdit(me.roles, "admin")) redirect("/admin");
  const saved = Boolean((await searchParams).saved);
  return (
    <section aria-labelledby="settings-title">
      <div className="adm-head">
        <AdminTitle>
          <span id="settings-title">Settings</span>
        </AdminTitle>
      </div>
      <div className="adm-tab-panel">
        <div className="adm-tab-form adm-form-card">
          <h2 className="adm-form-card-title">Your account</h2>
          <div className="adm-form-card-body">
            {saved && <p className="adm-flash" style={{ marginBottom: 16 }}>Saved.</p>}
            {/* A new key after saving clears the password fields. */}
            <AccountForm key={String(saved)} name={me.name} />
          </div>
        </div>
      </div>
    </section>
  );
}
