import { TeamBoard } from "./TeamBoard";
import { withPeople, type BoardPeople } from "./teamRoster";
import { placeTrio } from "./TrioTeam";

// Two rows, like the core team: the Head of Projects on his own, straight, then
// the three Project Leads exactly like the core team's second row. Everything is
// in the core board's coordinates (that's where the second row's spots live), so
// this board is the band from just above the head's note to the core board's
// bottom, with the head's card placed to end a little above the leads' notes.
const BOARD = { x: 40, y: 300, w: 1610, h: 1570 };

// Bump when this board's art changes (see CARD_ART_VERSION in TeamBoard.tsx).
const CARD_VERSION = "v10";

const HEAD = {
  slug: "ayaan",
  // Centred and upright, the size of the two-card teams' cards (430 board px,
  // 1.28 board px per art unit), on Sumaiya's straight frame.
  slot: { x: 630, y: 386, w: 430 },
  card: { x: 0, y: 0, w: 335, h: 494 },
  // Like the two-card teams' Head: the note off the left side, Aaron's stroke
  // flipped into the photo's top-left corner.
  arrow: { x: 17, y: -24, w: 42, h: 103, art: "aaron", flip: true },
  note: { x: -192, y: -12, rotate: -6 },
  noteSize: 36,
  phone: { arrow: { x: 4, y: -14, w: 66, h: 97, art: "rohan" }, note: { x: -19, y: -20, rotate: -6 } },
};

export function ProjectsTeam({ people }: { people?: BoardPeople }) {
  return (
    <TeamBoard
      id="projects-team-heading"
      heading="The Projects Team"
      board={BOARD}
      members={[...withPeople("projects", [HEAD], people), ...placeTrio("projects", ["lloyd", "navnisha", "maximuz"], people)]}
      cardDir="/images/teams/projects/cards"
      cardVersion={CARD_VERSION}
    />
  );
}
