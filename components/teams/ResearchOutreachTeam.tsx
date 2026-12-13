import { TrioTeam } from "./TrioTeam";
import type { BoardPeople } from "./teamRoster";

export function ResearchOutreachTeam({ people }: { people?: BoardPeople }) {
  return (
    <TrioTeam
      id="research-outreach-team-heading"
      heading="The Research & Outreach Team"
      cardDir="/images/teams/research/cards"
      cardVersion="v1"
      board="research"
      members={["hani", "haniya", "iswarya"]}
      people={people}
    />
  );
}
