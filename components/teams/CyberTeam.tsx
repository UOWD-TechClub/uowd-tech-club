import { PairTeam } from "./PairTeam";
import type { BoardPeople } from "./teamRoster";

export function CyberTeam({ people }: { people?: BoardPeople }) {
  return (
    <PairTeam
      id="cyber-team-heading"
      heading="The Cyber Team"
      cardDir="/images/teams/cyber/cards"
      board="cyber"
      head="suhayb"
      deputy="maryam"
      people={people}
    />
  );
}
