import { TeamBoard, type Spot } from "./TeamBoard";
import { withPeople, type BoardPeople } from "./teamRoster";

// Two rows: the President and Vice President, then (about a screen further
// down) the Deputy President, Secretary and Coordinator.
const BOARD = { x: 40, y: 250, w: 1610, h: 1620 };

/**
 * The second row's three spots (Raheel's, Sumaiya's and Sanjar's): card slot,
 * tilt, arrow and note placement. Shared with three-card team boards, which
 * copy this row exactly; their left and right cards are built on Raheel's and
 * Sanjar's card frames, the middle one on Sumaiya's.
 */
export const SECOND_ROW: [Spot, Spot, Spot] = [
  {
    slot: { x: 111, y: 1253, w: 436 },
    // His art leans +2.8deg; this slot leans -3.4deg.
    turn: -6.2,
    card: { x: 510, y: 326, w: 403, h: 550 },
    arrow: { x: 778, y: 282, w: 57, h: 126, art: "raheel" },
    // Same size and height on the board as Sanjar's note (his art is drawn
    // at 1.3x, Raheel's at 1.08x, so 38 * 1.3 / 1.08 = 46).
    note: { x: 608, y: 258, rotate: -3 },
    noteSize: 46,
    phone: { arrow: { x: 778, y: 282, w: 57, h: 126, art: "raheel" }, note: { x: 608, y: 296, rotate: -3 } },
  },
  {
    slot: { x: 667, y: 1254, w: 358 },
    // Her art (Sanjar's frame and tape, straightened, with her photo) has no
    // spot in the design, so its frame is measured from 0,0 at Sanjar's scale;
    // that keeps her note the same size as everyone else's on phones.
    card: { x: 0, y: 0, w: 335, h: 494 },
    // Rohan's stroke, placed on her card the way it sits on his.
    arrow: { x: 4, y: -39, w: 66, h: 97, art: "rohan" },
    // Same size and height on the board as Sanjar's note (38 * 1.3 / 1.07 = 46);
    // the arrow rises with it.
    note: { x: -19, y: -58, rotate: -6 },
    noteSize: 46,
    phone: { arrow: { x: 4, y: -14, w: 66, h: 97, art: "rohan" }, note: { x: -19, y: -20, rotate: -6 } },
  },
  {
    slot: { x: 1145, y: 1236, w: 434 },
    card: { x: 1289, y: 395, w: 334, h: 461 },
    arrow: { x: 1534, y: 356, w: 68, h: 118, art: "sanjar" },
    note: { x: 1424, y: 344, rotate: 2 },
  },
];

// Card art (tape, rounded corners, photos) is cut straight from the design;
// the arrows are the design's own strokes, laid back over the same spot.
// Listed left to right, top row first, which is also the order on phones.
// Names, roles and notes come from the roster (./teamRoster).
const CORE_TEAM = [
  {
    slug: "rohan",
    // Grown 25% into the gap between the two cards: left edge and top stay put.
    slot: { x: 267, y: 319, w: 534 },
    noteFrame: { x: 267, y: 319, w: 427 },
    card: { x: 72, y: 319, w: 427, h: 564 },
    // Outer (left) side. The arrow mirrors Aaron's (his stroke, flipped, same
    // size): it starts under the "w" of "show" and drops into the photo's
    // top-left corner.
    arrow: { x: 94, y: 288, w: 54, h: 132, art: "aaron", flip: true },
    // Same on-screen size as Aaron's note (his art is drawn at 403/335 = 1.2x):
    // 38 * 1.2 = 46.
    note: { x: -174, y: 303, rotate: -6 },
    noteSize: 46,
    phone: { arrow: { x: 80, y: 309, w: 69, h: 101 }, note: { x: 48, y: 303, rotate: -6 } },
  },
  {
    slug: "aaron",
    // Grown 25% into the gap between the two cards: right edge and top stay put.
    slot: { x: 908, y: 326, w: 504 },
    noteFrame: { x: 1009, y: 326, w: 403 },
    // His art leans -3.4deg; this slot leans +2.8deg.
    turn: 6.2,
    card: { x: 942, y: 394, w: 335, h: 457 },
    // Outer (right) side: the arrow drops into the photo's top-right corner
    // and the note runs on from its tail.
    arrow: { x: 1199, y: 351, w: 45, h: 110 },
    note: { x: 1254, y: 356, rotate: -7 },
    phone: { arrow: { x: 991, y: 351, w: 45, h: 110 }, note: { x: 1046, y: 356, rotate: -7 } },
  },
  { slug: "raheel", ...SECOND_ROW[0] },
  { slug: "sumaiya", ...SECOND_ROW[1] },
  { slug: "sanjar", ...SECOND_ROW[2] },
];

export function CoreTeam({ people }: { people?: BoardPeople }) {
  return (
    <TeamBoard
      id="core-team-heading"
      heading="The Core Team"
      board={BOARD}
      members={withPeople("core", CORE_TEAM, people)}
      cardDir="/images/teams/core/cards"
    />
  );
}
