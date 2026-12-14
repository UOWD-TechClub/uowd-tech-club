import type { TeamBoardKey } from "./teamRoster";

// The board cards' frames, measured from the card art: every card is one of
// five frames (white border, blue tape, photo window, name and role band),
// each at its own tilt. The admin portal draws a member's new card on the
// original art with these (components/admin/teamCard.ts): a new photo in the
// window, and the name and role redrawn in the label, so the frame, tape,
// size and tilt stay exactly as they were.
//
// Boxes are in the card's own upright space: pixels from the image's centre,
// before the frame's tilt (`angle`, degrees, clockwise) is applied.

export type FrameBox = { u0: number; u1: number; v0: number; v1: number };

export type CardFrame = {
  angle: number;
  /** The photo window. */
  photo: FrameBox;
  /** The strip of tape across the top, where it lies over the photo. */
  tape: FrameBox;
  /** The name's capitals: top and baseline; `scaleX` is how much narrower (or wider) the art sets it than Anton. */
  name: { v0: number; v1: number; scaleX: number };
  /** The role band: top and bottom. */
  tag: { v0: number; v1: number };
  /** The role's capitals: their height, the band's room either side of them, and their width against Oswald. */
  role: { cap: number; padX: number; scaleX: number };
};

export type FrameKey = "straight" | "raheel" | "sanjar" | "rohan" | "aaron";

export const CARD_FRAMES: Record<FrameKey, CardFrame> = {
  // 608 × 896: the pair teams' cards, Sumaiya's, and the middle card of each trio.
  straight: { angle: 0.945, photo: { u0: -279.7, u1: 275.5, v0: -383.8, v1: 213 }, tape: { u0: -96.6, u1: 97.7, v0: -425, v1: -378 }, name: { v0: 247, v1: 313, scaleX: 0.886 }, tag: { v0: 327, v1: 407 }, role: { cap: 30, padX: 23, scaleX: 0.888 } },
  // 806 × 1100: Raheel's, and the left card of each trio.
  raheel: { angle: 3.309, photo: { u0: -345.9, u1: 342.8, v0: -467.8, v1: 240 }, tape: { u0: -118.4, u1: 101.8, v0: -520, v1: -463 }, name: { v0: 279, v1: 368, scaleX: 0.97 }, tag: { v0: 393, v1: 479 }, role: { cap: 49, padX: 47, scaleX: 0.926 } },
  // 668 × 922: Sanjar's, and the right card of each trio.
  sanjar: { angle: 5.094, photo: { u0: -279.5, u1: 275.1, v0: -389.5, v1: 204 }, tape: { u0: -97.1, u1: 99.5, v0: -433, v1: -383 }, name: { v0: 239, v1: 303, scaleX: 0.926 }, tag: { v0: 321, v1: 396 }, role: { cap: 42, padX: 45, scaleX: 0.904 } },
  // 854 × 1128: Rohan's.
  rohan: { angle: -4.31, photo: { u0: -354.9, u1: 360.8, v0: -477.9, v1: 246 }, tape: { u0: -135.8, u1: 119.1, v0: -525, v1: -469 }, name: { v0: 285, v1: 380, scaleX: 0.98 }, tag: { v0: 401, v1: 486 }, role: { cap: 47, padX: 47, scaleX: 1.02 } },
  // 670 × 914: Aaron's.
  aaron: { angle: -2.839, photo: { u0: -285.6, u1: 285.8, v0: -391.8, v1: 194 }, tape: { u0: -100.9, u1: 95.5, v0: -432, v1: -379 }, name: { v0: 229, v1: 297, scaleX: 0.991 }, tag: { v0: 316, v1: 392 }, role: { cap: 41, padX: 49, scaleX: 0.968 } },
};

/** Each board member's frame, and its scale (Ayaan's card is the straight frame at twice the size). */
export const MEMBER_FRAMES: Record<string, { frame: FrameKey; scale?: number }> = {
  "core:rohan": { frame: "rohan" },
  "core:aaron": { frame: "aaron" },
  "core:raheel": { frame: "raheel" },
  "core:sumaiya": { frame: "straight" },
  "core:sanjar": { frame: "sanjar" },
  "programming:arshia": { frame: "straight" },
  "programming:mahed": { frame: "straight" },
  "ai:bhargav": { frame: "straight" },
  "ai:sanmeet": { frame: "straight" },
  "cyber:suhayb": { frame: "straight" },
  "cyber:maryam": { frame: "straight" },
  "events:ishan": { frame: "straight" },
  "events:rida": { frame: "straight" },
  "media:anjali": { frame: "raheel" },
  "media:harshada": { frame: "straight" },
  "media:maria": { frame: "sanjar" },
  "projects:ayaan": { frame: "straight", scale: 2 },
  "projects:lloyd": { frame: "raheel" },
  "projects:navnisha": { frame: "straight" },
  "projects:maximuz": { frame: "sanjar" },
  "research:hani": { frame: "raheel" },
  "research:haniya": { frame: "straight" },
  "research:iswarya": { frame: "sanjar" },
};

/** The colours on the card art, sampled from it. */
export const CARD_COLORS = {
  text: "#12154d",
  band: { light: "#98d7fa", dark: "#c7e746" },
  tape: { light: "#9dd5fb", dark: "#c6e646" },
};

/** The card art filename version each board's original art uses (see the board components). */
export const CARD_VERSION: Record<TeamBoardKey, string> = {
  core: "v4",
  programming: "v5",
  ai: "v5",
  cyber: "v5",
  events: "v5",
  media: "v6",
  projects: "v10",
  research: "v1",
};

/** A member's original card art, as it came with the site. */
export const originalCardSrc = (board: TeamBoardKey, slug: string, theme: "light" | "dark") =>
  `/images/teams/${board}/cards/${slug}-${CARD_VERSION[board]}${theme === "dark" ? "-dark" : ""}.avif`;
