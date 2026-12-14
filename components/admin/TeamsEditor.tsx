"use client";

import Image from "next/image";
import { type ReactNode, useActionState, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { saveTeams } from "@/app/admin/(portal)/teams/actions";
import { TEAM_BOARDS, type TeamBoardKey } from "@/components/teams/teamRoster";
import type { FormState } from "@/lib/admin/forms";
import { EXECUTIVE_TEAMS, type Executive, type ExecutiveTeam, type TeamsDoc } from "@/lib/cms/types";
import { FormMessage } from "./FormBits";

// The Teams editor as a card wall: each board's members as the site shows
// them (card art, then name, role and note), then the executive lists. A row
// team dropdown and a search narrow it down.

const TEAM_LABELS: Record<ExecutiveTeam, string> = {
  programming: "Programming",
  ai: "AI",
  cyber: "Cyber",
  events: "Events",
  media: "Media",
  outreach: "Research & Outreach",
};

/** The role a new executive in `team` starts with. */
const defaultExecRole = (team: ExecutiveTeam) => (team === "outreach" ? "Outreach Executive" : `${TEAM_LABELS[team]} Executive`);

/** Which executive list belongs to each board (Core has none; Projects has its groups). */
const EXECS_OF: Partial<Record<TeamBoardKey, ExecutiveTeam>> = {
  programming: "programming",
  ai: "ai",
  cyber: "cyber",
  events: "events",
  media: "media",
  research: "outreach",
};

/** The board whose executives `team` lists. */
const boardOfExecs = (team: ExecutiveTeam) => (Object.keys(EXECS_OF) as TeamBoardKey[]).find((key) => EXECS_OF[key] === team)!;

/** The card art each board shows on the site (see the board components in components/teams). */
const CARD_VERSION: Record<TeamBoardKey, string> = {
  core: "v4",
  programming: "v5",
  ai: "v5",
  cyber: "v5",
  events: "v5",
  media: "v6",
  projects: "v10",
  research: "v1",
};

const shortName = (heading: string) => heading.replace(/^The /, "").replace(/ Team$/, "");

/** True when `query` is empty or one of `text` contains it. */
const matchesQuery = (query: string, ...text: string[]) => {
  const q = query.trim().toLowerCase();
  return !q || text.some((value) => value.toLowerCase().includes(q));
};

type ProjectGroup = TeamsDoc["projectGroups"][number];

/** Whether a project group has a match for `query`: its lead or one of its executives. */
const groupMatches = (group: ProjectGroup, query: string) =>
  matchesQuery(query, group.lead) || group.executives.some((item) => matchesQuery(query, item.name, item.role));

/** How many people a board's team has: its board plus its executives. */
function teamCount(doc: TeamsDoc, board: TeamBoardKey, slugs: readonly string[]) {
  const execs = EXECS_OF[board];
  if (execs) return slugs.length + doc.executives[execs].length;
  if (board === "projects") return slugs.length + doc.projectGroups.reduce((sum, group) => sum + group.executives.length, 0);
  return slugs.length;
}

/** Every executive, project groups included. */
const executiveCount = (doc: TeamsDoc) =>
  Object.values(doc.executives).reduce((sum, list) => sum + list.length, 0) + doc.projectGroups.reduce((sum, group) => sum + group.executives.length, 0);

function CardArt({ board, slug, name }: { board: TeamBoardKey; slug: string; name: string }) {
  const src = `/images/teams/${board}/cards/${slug}-${CARD_VERSION[board]}`;
  return (
    <span className="adm-teams-art">
      <Image className="theme-light-only" src={`${src}.avif`} alt={name} fill sizes="200px" />
      <Image className="theme-dark-only" src={`${src}-dark.avif`} alt={name} fill sizes="200px" />
    </span>
  );
}

/** `query`, when given, shows only the rows whose name or role contains it (and hides "+ Add executive"). */
function ExecutiveList({ list, defaultRole, onChange, query = "" }: { list: Executive[]; defaultRole: string; onChange: (list: Executive[]) => void; query?: string }) {
  const searching = Boolean(query.trim());
  const set = (index: number, patch: Partial<Executive>) => onChange(list.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  return (
    <div className="adm-board">
      {list.map((item, index) =>
        !matchesQuery(query, item.name, item.role) ? null : (
          <div key={index} className="adm-exec-row">
            <span className="adm-num">{String(index + 1).padStart(2, "0")}</span>
            <input className="adm-input" aria-label="Name" placeholder="Name" value={item.name} onChange={(e) => set(index, { name: e.target.value })} />
            <input className="adm-input" aria-label="Role" placeholder="Role" value={item.role} onChange={(e) => set(index, { role: e.target.value })} />
            <div className="adm-list-tools">
              <button type="button" className="adm-icon-btn" aria-label={`Remove ${item.name || "row"}`} onClick={() => onChange(list.filter((_, i) => i !== index))}>×</button>
            </div>
          </div>
        ),
      )}
      {!searching && (
        <div className="adm-exec-add">
          <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => onChange([...list, { name: "", role: defaultRole }])}>
            + Add executive
          </button>
        </div>
      )}
    </div>
  );
}

/** The project groups: each lead with their executives. A lead that matches `query` shows their whole group. */
function ProjectGroups({ groups, onChange, query }: { groups: ProjectGroup[]; onChange: (index: number, patch: Partial<ProjectGroup>) => void; query: string }) {
  return (
    <>
      {groups.map((group, index) =>
        !groupMatches(group, query) ? null : (
          <div key={index} className="adm-teams-group">
            <label className="adm-field-stack">
              <span className="adm-label">Project lead</span>
              <input className="adm-input" value={group.lead} onChange={(e) => onChange(index, { lead: e.target.value })} />
            </label>
            <ExecutiveList
              list={group.executives}
              defaultRole="Project Executive"
              query={matchesQuery(query, group.lead) ? "" : query}
              onChange={(list) => onChange(index, { executives: list })}
            />
          </div>
        ),
      )}
    </>
  );
}

/** Which part of the page shows: everyone (null), one team (its board and executives), or only the executives. */
type Filter = TeamBoardKey | "executives" | null;

/** `title` is the page heading, with the save status and Publish on its right; under it the filter and search share one row. */
export function TeamsEditor({ title, initial, version: initialVersion }: { title: ReactNode; initial: TeamsDoc; version: number }) {
  const [doc, setDoc] = useState(initial);
  const [version, setVersion] = useState(initialVersion);
  const [dirty, setDirty] = useState(false);
  const [filter, setFilter] = useState<Filter>(null);
  const [query, setQuery] = useState("");
  const [state, action, pending] = useActionState<FormState & { saved?: number }, FormData>(async (previous, form) => {
    const result = await saveTeams(previous, form);
    // The next save must name the version this one made.
    if (result.saved) {
      setVersion(result.saved);
      setDirty(false);
    }
    return result;
  }, {});

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const update = (next: (doc: TeamsDoc) => TeamsDoc) => {
    setDoc(next);
    setDirty(true);
  };
  const setPerson = (key: string, field: "name" | "role" | "note", value: string) =>
    update((current) => ({ ...current, people: { ...current.people, [key]: { ...current.people[key], [field]: value } } }));
  const setExecutives = (team: ExecutiveTeam, list: Executive[]) =>
    update((current) => ({ ...current, executives: { ...current.executives, [team]: list } }));
  const setGroup = (index: number, patch: Partial<ProjectGroup>) =>
    update((current) => ({ ...current, projectGroups: current.projectGroups.map((item, i) => (i === index ? { ...item, ...patch } : item)) }));

  const searching = Boolean(query.trim());
  const boards =
    filter === "executives"
      ? []
      : TEAM_BOARDS.filter((board) => !filter || board.key === filter)
          .map((board) => ({
            ...board,
            slugs: board.slugs.filter((slug) => {
              const person = doc.people[`${board.key}:${slug}`];
              return matchesQuery(query, person.name, person.role, person.note);
            }),
          }))
          .filter((board) => board.slugs.length);
  const showsExecsOf = (board: TeamBoardKey) => !filter || filter === "executives" || filter === board;
  // Without a search every list shows, even an empty one, so a first executive can be added.
  const execTeams = EXECUTIVE_TEAMS.filter(
    (team) => showsExecsOf(boardOfExecs(team)) && (!searching || doc.executives[team].some((item) => matchesQuery(query, item.name, item.role))),
  );
  const showsProjects = showsExecsOf("projects") && (!searching || doc.projectGroups.some((group) => groupMatches(group, query)));

  return (
    <form action={action} className="adm-form">
      <input type="hidden" name="teams" value={JSON.stringify(doc)} />
      <input type="hidden" name="version" value={version} />
      <div className="adm-head">
        {title}
        <div className="adm-head-end">
          <span className="adm-status-text" data-dirty={dirty || undefined}>
            {dirty ? "● Unsaved changes" : state.saved ? "✓ Published" : "Up to date"}
          </span>
          <button type="submit" className="adm-btn" disabled={pending || !dirty}>
            {pending ? "Publishing…" : "Publish"}
          </button>
        </div>
      </div>
      <div className="adm-head adm-teams-head">
        <div className="adm-teams-tools">
          <select className="adm-select adm-teams-filter" data-viewing aria-label="Show team" value={filter ?? ""} onChange={(e) => setFilter((e.target.value || null) as Filter)}>
            <option value="">All teams ({TEAM_BOARDS.reduce((sum, board) => sum + teamCount(doc, board.key, board.slugs), 0)})</option>
            {TEAM_BOARDS.map((board) => (
              <option key={board.key} value={board.key}>
                {shortName(board.heading)} ({teamCount(doc, board.key, board.slugs)})
              </option>
            ))}
            <option value="executives">Executives ({executiveCount(doc)})</option>
          </select>
          <div className="adm-search adm-teams-search">
            <Search aria-hidden="true" className="adm-search-icon" />
            <input className="adm-input adm-search-input" data-viewing type="search" placeholder="Search names and roles" aria-label="Search names and roles" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </div>
      </div>
      <FormMessage error={state.error} />

      <>
        {boards.map((board) => (
          <section key={board.key} className="adm-teams-wall" aria-labelledby={`teams-${board.key}`}>
            <h2 id={`teams-${board.key}`} className="adm-section-title adm-teams-wall-title">
              {board.heading} <span className="adm-num">{board.slugs.length}</span>
            </h2>
            <ul className="adm-teams-cards">
              {board.slugs.map((slug) => {
                const key = `${board.key}:${slug}`;
                const person = doc.people[key];
                return (
                  <li key={key} className="adm-teams-card">
                    <CardArt board={board.key} slug={slug} name={person.name} />
                    <input className="adm-teams-card-name" aria-label={`${slug}: name`} value={person.name} onChange={(e) => setPerson(key, "name", e.target.value)} />
                    <input className="adm-input" aria-label={`${slug}: role`} value={person.role} onChange={(e) => setPerson(key, "role", e.target.value)} />
                    <div className="adm-teams-card-note">
                      <input className="adm-input" aria-label={`${slug}: note`} maxLength={32} value={person.note} onChange={(e) => setPerson(key, "note", e.target.value)} />
                      <span className="adm-num">{person.note.length}/32</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        {(execTeams.length > 0 || showsProjects) && (
          <section className="adm-section" aria-labelledby="teams-execs">
            <h2 id="teams-execs" className="adm-subtitle" style={{ marginBottom: 20 }}>Executives</h2>
            <div className="adm-teams-grid">
              {execTeams.map((team) => (
                <section key={team} className="adm-panel adm-exec-card adm-cut" aria-label={`${TEAM_LABELS[team]} executives`}>
                  <h3 className="adm-section-title">
                    {TEAM_LABELS[team]} Team <span className="adm-num">{doc.executives[team].length}</span>
                  </h3>
                  <ExecutiveList list={doc.executives[team]} defaultRole={defaultExecRole(team)} query={query} onChange={(list) => setExecutives(team, list)} />
                </section>
              ))}
              {showsProjects && (
                <section className="adm-panel adm-exec-card adm-cut" aria-label="Project executives">
                  <h3 className="adm-section-title">Projects Team</h3>
                  <ProjectGroups groups={doc.projectGroups} onChange={setGroup} query={query} />
                </section>
              )}
            </div>
          </section>
        )}

        {boards.length === 0 && execTeams.length === 0 && !showsProjects && <p className="adm-empty">No one matches &ldquo;{query.trim()}&rdquo;</p>}
      </>
    </form>
  );
}
