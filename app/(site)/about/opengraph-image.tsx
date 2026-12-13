import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/og";

// The About page's link preview. A page that sets its own Open Graph text
// does not inherit the root image, so each section has its own.
export const alt = "UOWD Tech Club About: Built by students, shaped by doing";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return ogImage({
    kicker: ">_ UOWD Tech Club / About",
    title: "Built by students, shaped by doing",
    footer: "Our story, 2022 to 2026",
  });
}
