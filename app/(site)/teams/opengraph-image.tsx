import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/og";

// The Teams page's link preview. A page that sets its own Open Graph text
// does not inherit the root image, so each section has its own.
export const alt = "UOWD Tech Club Teams: Meet the 2026–27 team";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return ogImage({
    kicker: ">_ UOWD Tech Club / Teams",
    title: "Meet the 2026–27 team",
    footer: "The board and seven teams",
  });
}
