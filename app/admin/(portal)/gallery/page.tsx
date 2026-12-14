import type { Metadata } from "next";
import { AdminTitle } from "@/components/admin/Brand";
import { GalleryManager } from "@/components/admin/GalleryManager";
import { requireAdmin } from "@/lib/auth/session";
import { readStaged } from "@/lib/cms/content";

export const metadata: Metadata = { title: "Gallery" };

// Reads the session and the database on every request.
export const instant = false;

export default async function AdminGalleryPage() {
  await requireAdmin();
  // The admin copy: what Done saved, live or not yet.
  const { doc, version, pending } = await readStaged("gallery");
  return (
    <>
      <GalleryManager title={<AdminTitle>Gallery</AdminTitle>} initial={doc} version={version} unpublished={pending} />
    </>
  );
}
