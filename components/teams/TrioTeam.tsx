import { SECOND_ROW } from "./CoreTeam";
import { TeamBoard, type Member } from "./TeamBoard";
import { withPeople, type BoardPeople, type TeamBoardKey } from "./teamRoster";

// A team of three, laid out exactly like the core team's second row (Raheel,
// Sumaiya, Sanjar): same card slots, sizes, tilts, spacing, arrows and notes.
// The spots are in the core board's coordinates, so this board is the band of
// it that holds that row, from just above its notes to the core board's bottom.
const BOARD = { x: 40, y: 1100, w: 1610, h: 770 };

// Card art for the left and right cards is built on Raheel's and Sanjar's
// frames, the middle one on Sumaiya's, so each fits its spot as theirs do.
// Bump when this board's art changes (see CARD_ART_VERSION in TeamBoard.tsx).
const CARD_VERSION = "v6";

/** Three members in the core second row's spots (core board coordinates), left to right. */
export const placeTrio = (
  board: TeamBoardKey,
  slugs: readonly [string, string, string],
  people?: BoardPeople,
): Member[] => withPeople(board, slugs.map((slug, i) => ({ slug, ...SECOND_ROW[i] })), people);

export function TrioTeam({ id, heading, cardDir, cardVersion = CARD_VERSION, board, members, people }: {
  id: string;
  heading: string;
  /** Public folder the card art is served from. */
  cardDir: string;
  /** Card art filename version for this board (defaults to the Media Team's). */
  cardVersion?: string;
  /** The board's key in the roster (./teamRoster), which names each member. */
  board: TeamBoardKey;
  /** Slugs, left to right, which is also the order on phones. */
  members: readonly [string, string, string];
  people?: BoardPeople;
}) {
  return (
    <TeamBoard id={id} heading={heading} board={BOARD} members={placeTrio(board, members, people)} cardDir={cardDir} cardVersion={cardVersion} />
  );
}
