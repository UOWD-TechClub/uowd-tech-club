import { TrioTeam } from "./TrioTeam";
import type { BoardPeople } from "./teamRoster";

export function MediaTeam({ people }: { people?: BoardPeople }) {
  return (
    <TrioTeam
      id="media-team-heading"
      heading="The Media Team"
      cardDir="/images/teams/media/cards"
      board="media"
      members={["anjali", "harshada", "maria"]}
      people={people}
    />
  );
}
