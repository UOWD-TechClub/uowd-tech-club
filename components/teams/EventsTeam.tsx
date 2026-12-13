import { PairTeam } from "./PairTeam";
import type { BoardPeople } from "./teamRoster";

export function EventsTeam({ people }: { people?: BoardPeople }) {
  return (
    <PairTeam
      id="events-team-heading"
      heading="The Events Team"
      cardDir="/images/teams/events/cards"
      board="events"
      head="ishan"
      deputy="rida"
      people={people}
    />
  );
}
