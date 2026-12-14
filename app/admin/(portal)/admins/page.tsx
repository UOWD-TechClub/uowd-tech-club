import type { Metadata } from "next";
import { AdminsTabs } from "@/components/admin/AdminsTabs";
import { AdminTitle } from "@/components/admin/Brand";
import { parseRoles } from "@/lib/auth/roles";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/cms/db";

export const metadata: Metadata = { title: "Users" };

// Reads the session and the database on every request.
export const instant = false;

const when = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Dubai" });

type AdminRow = { id: string; email: string; name: string; roles: string; created_at: number; last_login_at: number | null };

export default async function AdminsPage({ searchParams }: PageProps<"/admin/admins">) {
  const me = await requireAdmin();
  const params = await searchParams;
  const db = await getDb();
  const { results: rows } = await db
    .prepare("SELECT id, email, name, roles, created_at, last_login_at FROM admins ORDER BY created_at")
    .all<AdminRow>();

  const admins = rows.map((admin) => ({
    id: admin.id,
    name: admin.name,
    email: admin.email,
    roles: parseRoles(admin.roles),
    added: when.format(admin.created_at),
    lastSignIn: admin.last_login_at ? when.format(admin.last_login_at) : "Never",
  }));
  const added = params.added ? String(params.added) : undefined;
  const rolesSaved = params.roles ? String(params.roles) : undefined;
  const passwordChanged = Boolean(params.account);

  return (
    <section aria-labelledby="admins-title">
      <div className="adm-head">
        <AdminTitle>
          <span id="admins-title">Users</span>
        </AdminTitle>
      </div>
      {/* A new key after adding someone or saving your account puts the tabs
          back where that flash message shows, with the forms cleared. */}
      <AdminsTabs
        key={`${added ?? ""}|${rolesSaved ?? ""}|${passwordChanged}`}
        admins={admins}
        meId={me.id}
        meName={me.name}
        initialTab={passwordChanged ? "password" : "admins"}
        added={added}
        rolesSaved={rolesSaved}
        passwordChanged={passwordChanged}
      />
    </section>
  );
}
