import type { Metadata } from "next";
import { AdminTitle } from "@/components/admin/Brand";
import { GalleryManager } from "@/components/admin/GalleryManager";
import { requireAdmin } from "@/lib/auth/session";
import { readForAdmin } from "@/lib/cms/content";

export const metadata: Metadata = { title: "Gallery" };

// Reads the session and the database on every request.
export const instant = false;

export default async function AdminGalleryPage() {
  await requireAdmin();
  const { doc, version } = await readForAdmin("gallery");
  return (
    <>
      <div className="adm-head" style={{ marginBottom: 12 }}>
        <AdminTitle>Gallery</AdminTitle>
      </div>
      <GalleryManager initial={doc} version={version} />
    </>
  );
}
