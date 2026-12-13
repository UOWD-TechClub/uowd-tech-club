import type { Metadata } from "next";
import { AdminsTabs } from "@/components/admin/AdminsTabs";
import { AdminTitle } from "@/components/admin/Brand";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/cms/db";

export const metadata: Metadata = { title: "Admins" };

// Reads the session and the database on every request.
export const instant = false;

const when = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Dubai" });

type AdminRow = { id: string; email: string; name: string; created_at: number; last_login_at: number | null };

export default async function AdminsPage({ searchParams }: PageProps<"/admin/admins">) {
  const me = await requireAdmin();
  const params = await searchParams;
  const db = await getDb();
  const { results: rows } = await db
    .prepare("SELECT id, email, name, created_at, last_login_at FROM admins ORDER BY created_at")
    .all<AdminRow>();

  const admins = rows.map((admin) => ({
    id: admin.id,
    name: admin.name,
    email: admin.email,
    added: when.format(admin.created_at),
    lastSignIn: admin.last_login_at ? when.format(admin.last_login_at) : "Never",
  }));
  const added = params.added ? String(params.added) : undefined;
  const passwordChanged = Boolean(params.password);

  return (
    <section aria-labelledby="admins-title">
      <div className="adm-head">
        <AdminTitle>
          <span id="admins-title">Admins</span>
        </AdminTitle>
      </div>
      <p className="adm-note adm-admins-intro">
        Everyone here can edit the whole website and read the inbox. Only add people who need to.
      </p>
      {/* A new key after adding someone or changing the password puts the tabs
          back where that flash message shows, with the forms cleared. */}
      <AdminsTabs
        key={`${added ?? ""}|${passwordChanged}`}
        admins={admins}
        meId={me.id}
        initialTab={passwordChanged ? "password" : "admins"}
        added={added}
        passwordChanged={passwordChanged}
      />
    </section>
  );
}
