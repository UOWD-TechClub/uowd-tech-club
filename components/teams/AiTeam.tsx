import { PairTeam } from "./PairTeam";
import type { BoardPeople } from "./teamRoster";

export function AiTeam({ people }: { people?: BoardPeople }) {
  return (
    <PairTeam
      id="ai-team-heading"
      heading="The AI Team"
      cardDir="/images/teams/ai/cards"
      board="ai"
      head="bhargav"
      deputy="sanmeet"
      people={people}
    />
  );
}
