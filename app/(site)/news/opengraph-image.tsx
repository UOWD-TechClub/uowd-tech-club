import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/og";

// The News page's link preview. A page that sets its own Open Graph text
// does not inherit the root image, so each section has its own.
export const alt = "UOWD Tech Club News: Stories, recaps and announcements";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return ogImage({
    kicker: ">_ UOWD Tech Club / News",
    title: "Stories, recaps and announcements",
    footer: "From UOWD Tech Club",
  });
}
