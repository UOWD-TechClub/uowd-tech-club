import type { Metadata } from "next";
import { AdminTitle } from "@/components/admin/Brand";
import { TeamsEditor } from "@/components/admin/TeamsEditor";
import { requireAdmin } from "@/lib/auth/session";
import { readForAdmin } from "@/lib/cms/content";

export const metadata: Metadata = { title: "Teams" };

// Reads the session and the database on every request.
export const instant = false;

export default async function AdminTeamsPage() {
  await requireAdmin();
  const { doc, version } = await readForAdmin("teams");
  return (
    <>
      <div className="adm-head" style={{ marginBottom: 8 }}>
        <AdminTitle>Teams</AdminTitle>
      </div>
      <TeamsEditor initial={doc} version={version} />
    </>
  );
}
