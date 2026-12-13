import type { Metadata } from "next";
import { AddAdminForm, ChangePasswordForm } from "@/components/admin/AdminForms";
import { AdminTitle } from "@/components/admin/Brand";
import { ConfirmButton } from "@/components/admin/FormBits";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/cms/db";
import { removeAdmin } from "./actions";

export const metadata: Metadata = { title: "Admins" };

// Reads the session and the database on every request.
export const instant = false;

const when = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Dubai" });

type AdminRow = { id: string; email: string; name: string; created_at: number; last_login_at: number | null };

export default async function AdminsPage({ searchParams }: PageProps<"/admin/admins">) {
  const me = await requireAdmin();
  const params = await searchParams;
  const db = await getDb();
  const { results: admins } = await db
    .prepare("SELECT id, email, name, created_at, last_login_at FROM admins ORDER BY created_at")
    .all<AdminRow>();

  return (
    <div className="adm-split">
      <section aria-labelledby="admins-title">
        <div className="adm-head">
          <AdminTitle>
            <span id="admins-title">Admins</span>
          </AdminTitle>
        </div>
        <p className="adm-note" style={{ marginBottom: 20 }}>
          Everyone here can edit the whole website and read the inbox. Only add people who need to.
        </p>
        {params.added && <p className="adm-flash" style={{ marginBottom: 20 }}>Added {String(params.added)}.</p>}
        <table className="adm-table">
          <thead>
            <tr>
              <th>Admin</th>
              <th className="adm-hide-sm">Added</th>
              <th>Last sign-in</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {admins.map((admin) => (
              <tr key={admin.id} className="adm-row">
                <td>
                  <p className="adm-row-title" style={{ fontSize: 16 }}>
                    {admin.name} {admin.id === me.id && <span className="adm-tag">You</span>}
                  </p>
                  <p className="adm-note" style={{ margin: "4px 0 0" }}>{admin.email}</p>
                </td>
                <td className="adm-cell-mono adm-hide-sm">{when.format(admin.created_at)}</td>
                <td className="adm-cell-mono">{admin.last_login_at ? when.format(admin.last_login_at) : "Never"}</td>
                <td>
                  {admin.id !== me.id && (
                    <form action={removeAdmin} className="adm-row-actions">
                      <input type="hidden" name="id" value={admin.id} />
                      <ConfirmButton label="Remove" className="adm-btn adm-btn-danger adm-btn-sm" confirm={`Remove ${admin.name}? They are signed out straight away.`} />
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section aria-label="Add an admin and change your password">
        <h2 className="adm-subtitle" style={{ marginBottom: 20 }}>Add an admin</h2>
        <AddAdminForm />
        <h2 className="adm-subtitle adm-section" style={{ marginBottom: 20 }}>Your password</h2>
        {params.password && <p className="adm-flash" style={{ marginBottom: 16 }}>Password changed.</p>}
        <ChangePasswordForm />
      </section>
    </div>
  );
}
