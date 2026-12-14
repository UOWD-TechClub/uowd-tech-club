import { Anton, Kalam, Oswald } from "next/font/google";
import type { CardFonts } from "./teamCard";

// The typefaces on the team cards: Anton for the name, Oswald for the role.
// The editor puts these classes on the page so the browser has the fonts to
// draw cards with.

export const cardNameFont = Anton({ weight: "400", subsets: ["latin"], variable: "--font-card-name" });
export const cardRoleFont = Oswald({ weight: "600", subsets: ["latin"], variable: "--font-card-role" });
/** The handwritten caption beside a card, as on the site's boards. */
export const cardCaptionFont = Kalam({ weight: "400", subsets: ["latin"], variable: "--font-card-caption" });

export const CARD_FONTS: CardFonts = { name: cardNameFont.style.fontFamily, role: cardRoleFont.style.fontFamily };
export const CARD_FONT_CLASSES = `${cardNameFont.variable} ${cardRoleFont.variable} ${cardCaptionFont.variable}`;
