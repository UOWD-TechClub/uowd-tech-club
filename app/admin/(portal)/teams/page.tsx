import type { Metadata } from "next";
import { BackToTop } from "@/components/admin/BackToTop";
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
      <TeamsEditor title={<AdminTitle>Teams</AdminTitle>} initial={doc} version={version} />
      <BackToTop />
    </>
  );
}
