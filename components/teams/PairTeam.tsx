import { TeamBoard } from "./TeamBoard";
import { withPeople, type BoardPeople, type TeamBoardKey } from "./teamRoster";

// A team of two (Head and Deputy) in one row, laid out like the core team's top
// row: the Head on the left with the note off the left side, the Deputy on the
// right with it off the right.
const BOARD = { x: 40, y: 0, w: 1610, h: 780 };

// The cards use Sumaiya's straightened frame and tape, with their own photos,
// so the art frame is measured from 0,0 at that scale. Cards are drawn 430
// board px wide (1.28 board px per art unit), so the arrows (54x132 board px)
// and notes (46 board px) come out the same size as Rohan's and Aaron's.
const CARD = { x: 0, y: 0, w: 335, h: 494 };

// Bump when this board's art changes (see CARD_ART_VERSION in TeamBoard.tsx).
const CARD_VERSION = "v5";

export function PairTeam({ id, heading, cardDir, board, head, deputy, people }: {
  id: string;
  heading: string;
  /** Public folder the card art is served from. */
  cardDir: string;
  /** The board's key in the roster (./teamRoster), which names each member. */
  board: TeamBoardKey;
  /** The Head's and the Deputy's slugs. */
  head: string;
  deputy: string;
  people?: BoardPeople;
}) {
  const members = withPeople(board, [
    {
      slug: head,
      slot: { x: 300, y: 90, w: 430 },
      turn: -2,
      card: CARD,
      // Mirrors Rohan's: Aaron's stroke, flipped, dropping into the photo's top-left corner.
      arrow: { x: 17, y: -24, w: 42, h: 103, art: "aaron", flip: true },
      note: { x: -192, y: -12, rotate: -6 },
      noteSize: 36,
      // Sumaiya's phone placement (same frame).
      phone: { arrow: { x: 4, y: -14, w: 66, h: 97, art: "rohan" }, note: { x: -19, y: -20, rotate: -6 } },
    },
    {
      slug: deputy,
      slot: { x: 940, y: 100, w: 430 },
      turn: 2,
      card: CARD,
      // Mirrors Aaron's: the arrow drops into the photo's top-right corner and
      // the note runs on from its tail.
      arrow: { x: 241, y: -40, w: 42, h: 103, art: "aaron" },
      note: { x: 292, y: -36, rotate: -7 },
      noteSize: 36,
      // Aaron's phone placement.
      phone: { arrow: { x: 49, y: -43, w: 45, h: 110, art: "aaron" }, note: { x: 104, y: -38, rotate: -7 } },
    },
  ], people);

  return (
    <TeamBoard id={id} heading={heading} board={BOARD} members={members} cardDir={cardDir} cardVersion={CARD_VERSION} />
  );
}
