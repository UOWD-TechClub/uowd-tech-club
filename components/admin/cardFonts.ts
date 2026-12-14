import { Anton, Oswald } from "next/font/google";
import type { CardFonts } from "./teamCard";

// The typefaces on the team cards: Anton for the name, Oswald for the role.
// The editor puts these classes on the page so the browser has the fonts to
// draw cards with.

export const cardNameFont = Anton({ weight: "400", subsets: ["latin"], variable: "--font-card-name" });
export const cardRoleFont = Oswald({ weight: "600", subsets: ["latin"], variable: "--font-card-role" });

export const CARD_FONTS: CardFonts = { name: cardNameFont.style.fontFamily, role: cardRoleFont.style.fontFamily };
export const CARD_FONT_CLASSES = `${cardNameFont.variable} ${cardRoleFont.variable}`;
