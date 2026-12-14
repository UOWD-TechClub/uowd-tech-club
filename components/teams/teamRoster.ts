import type { BoardPerson } from "@/lib/cms/types";
import type { Member } from "./TeamBoard";

// Who is pinned on each team board: their name and role (the card's alt text)
// and the handwritten note beside the card. The boards' layout, and the card
// art that carries each member's photo, stay in the team components; this is
// the part the admin portal can edit. Keys are `<board>:<slug>`.

export type TeamBoardKey = "core" | "programming" | "ai" | "cyber" | "events" | "media" | "projects" | "research";

export type BoardPeople = Record<string, BoardPerson>;

/** Each board's heading and its members' slugs, left to right, top row first. */
export const TEAM_BOARDS: readonly { key: TeamBoardKey; heading: string; slugs: readonly string[] }[] = [
  { key: "core", heading: "The Core Team", slugs: ["rohan", "aaron", "raheel", "sumaiya", "sanjar"] },
  { key: "programming", heading: "The Programming Team", slugs: ["arshia", "mahed"] },
  { key: "ai", heading: "The AI Team", slugs: ["bhargav", "sanmeet"] },
  { key: "cyber", heading: "The Cyber Team", slugs: ["suhayb", "maryam"] },
  { key: "events", heading: "The Events Team", slugs: ["ishan", "rida"] },
  { key: "media", heading: "The Media Team", slugs: ["anjali", "harshada", "maria"] },
  { key: "projects", heading: "The Projects Team", slugs: ["ayaan", "lloyd", "navnisha", "maximuz"] },
  { key: "research", heading: "The Research & Outreach Team", slugs: ["hani", "haniya", "iswarya"] },
];

export const DEFAULT_BOARD_PEOPLE: BoardPeople = {
  "core:rohan": { name: "Rohan Rao", role: "President", note: "runs the show" },
  "core:aaron": { name: "Aaron Abraham", role: "Vice President", note: "keeps it moving" },
  "core:raheel": { name: "Raheel Ahmed", role: "Deputy President", note: "right hand" },
  "core:sumaiya": { name: "Sumaiya Irfan", role: "Secretary", note: "has it in writing" },
  "core:sanjar": { name: "Sanjar Ghazanfar", role: "Coordinator", note: "gets it done" },
  "programming:arshia": { name: "Arshia Najafi", role: "Head of Programming", note: "leads the code" },
  "programming:mahed": { name: "Mahed Shenava", role: "Deputy Head of Programming", note: "fixes the bugs" },
  "ai:bhargav": { name: "Bhargav", role: "Head of AI", note: "trains the AI" },
  "ai:sanmeet": { name: "Sanmeet", role: "Deputy Head of AI", note: "prompts it all" },
  "cyber:suhayb": { name: "Suhayb", role: "Head of Cyber", note: "keeps us safe" },
  "cyber:maryam": { name: "Maryam", role: "Deputy Head of Cyber", note: "stops the hacks" },
  "events:ishan": { name: "Ishan", role: "Head of Events", note: "plans the fun" },
  "events:rida": { name: "Rida", role: "Deputy Head of Events", note: "makes it happen" },
  "media:anjali": { name: "Anjali", role: "Head of Media", note: "frames it all" },
  "media:harshada": { name: "Harshada", role: "Deputy Head of Media", note: "shoots it all" },
  "media:maria": { name: "Maria", role: "Deputy Head of Design", note: "makes it pop" },
  "projects:ayaan": { name: "Ayaan Khan", role: "Head of Projects", note: "ships it all" },
  "projects:lloyd": { name: "Lloyd Lewis", role: "Project Lead", note: "plans it out" },
  "projects:navnisha": { name: "Navnisha Konath", role: "Project Lead", note: "builds from scratch" },
  "projects:maximuz": { name: "Maximuz Dias", role: "Project Lead", note: "makes it real" },
  "research:hani": { name: "Hani Moustafa", role: "Research Director", note: "digs deeper" },
  "research:haniya": { name: "Haniya Wasim", role: "Head of Outreach", note: "spreads the word" },
  "research:iswarya": { name: "Iswarya K.", role: "Deputy Head of Outreach", note: "builds bridges" },
};

/** One board member's name, role and note, from `people` or the built-in roster. */
export function boardPerson(board: TeamBoardKey, slug: string, people: BoardPeople = DEFAULT_BOARD_PEOPLE): BoardPerson {
  return people[`${board}:${slug}`] ?? DEFAULT_BOARD_PEOPLE[`${board}:${slug}`];
}

/** A board's laid-out members with each one's name, role and note filled in. */
export function withPeople(
  board: TeamBoardKey,
  members: readonly (Omit<Member, "name" | "role" | "note"> & { note: Omit<Member["note"], "text"> })[],
  people?: BoardPeople,
): Member[] {
  return members.map((member) => {
    const { name, role, note, card } = boardPerson(board, member.slug, people);
    return { ...member, name, role, note: { ...member.note, text: note }, ...(card ? { art: { light: card.light, dark: card.dark } } : {}) };
  });
}
