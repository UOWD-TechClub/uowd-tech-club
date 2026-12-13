import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/og";

// The Events page's link preview. A page that sets its own Open Graph text
// does not inherit the root image, so each section has its own.
export const alt = "UOWD Tech Club Events: Upcoming workshops";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return ogImage({
    kicker: ">_ UOWD Tech Club / Events",
    title: "Upcoming workshops",
    footer: "Development / AI & Machine Learning",
  });
}
