import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/og";

// The Contact page's link preview. A page that sets its own Open Graph text
// does not inherit the root image, so each section has its own.
export const alt = "UOWD Tech Club Contact: Get in touch";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return ogImage({
    kicker: ">_ UOWD Tech Club / Contact",
    title: "Get in touch",
    footer: "Joining / Partnerships / Sponsorships",
  });
}
