import { ImageResponse } from "next/og";
import chakra from "@/assets/fonts/ChakraPetch-Bold.ttf";

// Shared look for the generated Open Graph images: the brand blue with the
// site's grid, the >_UTC mark, a mono kicker line, a large title and a
// footer line. They are PNGs, as social sites and chat apps do not reliably
// read AVIF. The font is part of the bundle (the *.ttf rule in next.config.ts):
// events and stories make theirs on request, and the Worker has no file system.

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

const COBALT = "#1042d6";

// The >_UTC command mark (same shapes as app/icon.svg).
const MARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="67 373 1120 448" fill="#ffffff"><polygon points="67,488 250,598 250,650 67,760 67,683 165,624 67,566"/><polygon points="183,760 322,760 322,821 183,821"/><polygon points="322,489 416,489 416,694 533,694 533,489 634,489 634,775 387,775 322,720"/><polygon points="433,373 996,373 996,451 780,451 780,821 674,821 674,451 433,451"/><polygon points="825,489 1187,489 1187,571 931,571 931,697 1187,697 1187,781 825,781"/></svg>`;
const MARK_SRC = `data:image/svg+xml;base64,${Buffer.from(MARK).toString("base64")}`;

type OgCard = {
  kicker: string;
  title: string;
  footer: string;
  /** A wedge of colour in the bottom-right corner, like the event posters. */
  accent?: string;
};

export function ogImage({ kicker, title, footer, accent }: OgCard) {
  // Long titles step down so they stay within three lines.
  const size = title.length > 48 ? 64 : title.length > 28 ? 80 : 104;

  return new ImageResponse(
    (
      <div
        style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: "64px 72px",
          background: COBALT,
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.12) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.12) 2px, transparent 2px)",
          backgroundSize: "120px 120px",
          color: "#ffffff",
          fontFamily: "Chakra Petch",
        }}
      >
        {accent ? (
          <svg width="360" height="300" viewBox="0 0 360 300" style={{ position: "absolute", right: 0, bottom: 0 }}>
            <polygon points="360,0 360,300 0,300" fill={accent} />
          </svg>
        ) : null}
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain <img>. */}
        <img src={MARK_SRC} width={250} height={100} alt="" />
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 1000 }}>
          <div style={{ fontSize: 30, letterSpacing: 6, textTransform: "uppercase", opacity: 0.85 }}>{kicker}</div>
          <div
            style={{
              marginTop: 18,
              fontSize: size,
              lineHeight: 1,
              textTransform: "uppercase",
            }}
          >
            {title}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", fontSize: 28, letterSpacing: 4, textTransform: "uppercase" }}>
          <div style={{ width: 56, height: 5, marginRight: 20, background: "#ffffff" }} />
          {footer}
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [{ name: "Chakra Petch", data: Buffer.from(chakra), style: "normal", weight: 700 }],
    },
  );
}
