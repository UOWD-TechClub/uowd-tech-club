import { PairTeam } from "./PairTeam";
import type { BoardPeople } from "./teamRoster";

export function ProgrammingTeam({ people }: { people?: BoardPeople }) {
  return (
    <PairTeam
      id="programming-team-heading"
      heading="The Programming Team"
      cardDir="/images/teams/programming/cards"
      board="programming"
      head="arshia"
      deputy="mahed"
      people={people}
    />
  );
}
