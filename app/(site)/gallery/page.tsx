import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { InteractiveGrid } from "@/components/InteractiveGrid";
import { Gallery } from "@/components/gallery/Gallery";
import { getGallery } from "@/lib/cms/content";
import "@/components/gallery/Gallery.css";

export const metadata: Metadata = pageMetadata({
  title: "Gallery",
  description: "Photos from UOWD Tech Club workshops, hackathons and events.",
  path: "/gallery",
});

// The photos are managed in the admin portal and read on each visit.
export const instant = false;

export default async function GalleryPage() {
  const view = await getGallery();
  return (
    <main className="utc-gallery-page">
      <InteractiveGrid />
      <div className="utc-gallery-container">
        <Gallery view={view} />
      </div>
    </main>
  );
}
