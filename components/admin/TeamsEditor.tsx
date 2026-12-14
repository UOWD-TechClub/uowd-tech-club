"use client";

import Image from "next/image";
import { type ReactNode, useActionState, useEffect, useRef, useState } from "react";
import { ImageUp, Search } from "lucide-react";
import { saveTeams } from "@/app/admin/(portal)/teams/actions";
import { originalCardSrc } from "@/components/teams/cardFrames";
import { DEFAULT_BOARD_PEOPLE, TEAM_BOARDS, type TeamBoardKey } from "@/components/teams/teamRoster";
import type { FormState } from "@/lib/admin/forms";
import { EXECUTIVE_TEAMS, type BoardPerson, type Executive, type ExecutiveTeam, type TeamCard, type TeamsDoc } from "@/lib/cms/types";
import { CARD_FONT_CLASSES, CARD_FONTS } from "./cardFonts";
import { FormMessage } from "./FormBits";
import { canvasBlob, drawTeamCard, type CardPhoto, type CardTheme } from "./teamCard";
import { uploadBlob } from "./uploadImage";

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

const THEMES: CardTheme[] = ["light", "dark"];

const splitKey = (key: string) => key.split(":") as [TeamBoardKey, string];

/** The name and role written on a member's card art: their own card's, or the original's. */
const cardText = (key: string, person: BoardPerson) => person.card ?? DEFAULT_BOARD_PEOPLE[key];

/** The card art no longer shows the member's name or role: it is redrawn to publish. */
const needsRedraw = (key: string, person: BoardPerson) => {
  const text = cardText(key, person);
  return text.name !== person.name || text.role !== person.role;
};

/** The art a member's card starts from: their own card, or the original. */
const cardBase = (key: string, person: BoardPerson | undefined, theme: CardTheme) => {
  const [board, slug] = splitKey(key);
  return person?.card?.[theme] ?? originalCardSrc(board, slug, theme);
};

/** Draws `key`'s card in both themes and uploads the two images. */
async function makeCard(key: string, name: string, role: string, base: (theme: CardTheme) => string, photo?: CardPhoto | null): Promise<TeamCard> {
  const [, slug] = splitKey(key);
  const [light, dark] = await Promise.all(
    THEMES.map(async (theme) => {
      const canvas = await drawTeamCard({ key, name, role, theme, fonts: CARD_FONTS, photo, base: base(theme) });
      return uploadBlob(await canvasBlob(canvas), `${slug}-card-${theme}.webp`, canvas.width, canvas.height);
    }),
  );
  return { light: light.src, dark: dark.src, name, role };
}

/**
 * A member's card drawn in the browser as it will be published: `name` and
 * `role` on the art `base` starts from, with `photo` in its window if given.
 * Redrawn a moment after each change.
 */
function DrawnCard({ cardKey, name, role, theme, base, photo, className }: {
  cardKey: string;
  name: string;
  role: string;
  theme: CardTheme;
  base: string;
  photo?: CardPhoto | null;
  className?: string;
}) {
  const [src, setSrc] = useState<string | null>(null);
  const focusX = photo?.focus?.x;
  const focusY = photo?.focus?.y;
  const zoom = photo?.zoom;
  useEffect(() => {
    let cancelled = false;
    let made: string | null = null;
    const timer = setTimeout(async () => {
      try {
        const canvas = await drawTeamCard({ key: cardKey, name, role, theme, fonts: CARD_FONTS, base, photo });
        made = URL.createObjectURL(await canvasBlob(canvas));
        if (cancelled) URL.revokeObjectURL(made);
        else setSrc(made);
      } catch {
        // The art could not be loaded: the last drawing stays.
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // The photo's image is new only when a photo is picked; its focus moves it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardKey, name, role, theme, base, photo?.image, focusX, focusY, zoom]);
  // Each drawing replaces the last.
  useEffect(() => () => {
    if (src) URL.revokeObjectURL(src);
  }, [src]);
  // eslint-disable-next-line @next/next/no-img-element -- a drawing made in the browser
  return src ? <img className={className} src={src} alt={`${name}, ${role}`} /> : null;
}

/** A member's card on the wall: their art, or, while their name or role is being changed, the card redrawn with it. */
function CardArt({ cardKey, person }: { cardKey: string; person: BoardPerson }) {
  if (needsRedraw(cardKey, person)) {
    return (
      <span className="adm-teams-art">
        {THEMES.map((theme) => (
          <DrawnCard key={theme} cardKey={cardKey} name={person.name} role={person.role} theme={theme} base={cardBase(cardKey, person, theme)} className={`adm-teams-drawn theme-${theme}-only`} />
        ))}
      </span>
    );
  }
  return (
    <span className="adm-teams-art">
      {THEMES.map((theme) => (
        <Image
          key={theme}
          className={`theme-${theme}-only`}
          src={cardBase(cardKey, person, theme)}
          // A member's own card is an upload, which skips the optimizer (lib/media.ts).
          unoptimized={Boolean(person.card)}
          alt={person.name}
          fill
          sizes="200px"
        />
      ))}
    </span>
  );
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/**
 * The Update member lightbox: the card on its board on the left, as it will
 * look (light or dark), with the caption beside it; the form on the right.
 * Pick a board member (executives have no card), change their name, role,
 * caption and photo; a new photo is zoomed with the slider and moved by
 * dragging it on the card. It fits the window: nothing scrolls. Done puts
 * the changes on the page, to publish with the rest.
 */
function UpdateMember({ doc, onClose, onDone }: {
  doc: TeamsDoc;
  onClose: () => void;
  onDone: (key: string, person: BoardPerson) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const first = `${TEAM_BOARDS[0].key}:${TEAM_BOARDS[0].slugs[0]}`;
  const [key, setKey] = useState(first);
  const person = doc.people[key];
  const [name, setName] = useState(person.name);
  const [role, setRole] = useState(person.role);
  const [note, setNote] = useState(person.note);
  // A new photo, the point of it kept in view (0 to 1) and how far in it is zoomed.
  const [photo, setPhoto] = useState<{ image: ImageBitmap; file: string } | null>(null);
  const [focus, setFocus] = useState({ x: 0.5, y: 0.35 });
  const [zoom, setZoom] = useState(1);
  // Back to the photo the card came with.
  const [original, setOriginal] = useState(false);
  const [theme, setTheme] = useState<CardTheme>("light");
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const drag = useRef<{ x: number; y: number; focus: { x: number; y: number }; width: number } | null>(null);

  useEffect(() => {
    const box = dialog.current;
    if (!box) return;
    box.setAttribute("closedby", "none");
    if (!box.open) box.showModal();
  }, []);

  const choose = (next: string) => {
    const chosen = doc.people[next];
    setKey(next);
    setName(chosen.name);
    setRole(chosen.role);
    setNote(chosen.note);
    setPhoto(null);
    setOriginal(false);
    setError(null);
  };

  async function pick(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("That file is not an image.");
    try {
      setPhoto({ image: await createImageBitmap(file), file: file.name });
      setFocus({ x: 0.5, y: 0.35 });
      setZoom(1);
      setOriginal(false);
      setError(null);
    } catch {
      setError("That image could not be opened.");
    }
  }

  const base = (t: CardTheme) => (original ? cardBase(key, undefined, t) : cardBase(key, person, t));
  const cardPhoto: CardPhoto | null = photo ? { image: photo.image, focus, zoom } : null;
  const team = TEAM_BOARDS.find((board) => key.startsWith(`${board.key}:`))!;

  async function done() {
    const next = { name: name.trim(), role: role.trim(), note: note.trim() };
    if (!next.name || !next.role || !next.note) return setError("Give them a name, a role and a caption.");
    setBusy(true);
    setError(null);
    try {
      let card = person.card;
      const defaults = DEFAULT_BOARD_PEOPLE[key];
      if (photo) card = await makeCard(key, next.name, next.role, base, cardPhoto);
      else if (original) card = next.name === defaults.name && next.role === defaults.role ? undefined : await makeCard(key, next.name, next.role, base);
      const updated: BoardPerson = { ...next };
      if (card) updated.card = card;
      onDone(key, updated);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "The card could not be saved.");
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} className={`adm-lb adm-tm-lb ${CARD_FONT_CLASSES}`} aria-labelledby="adm-tm-heading" onCancel={(e) => e.preventDefault()}>
      <div className="adm-lb-frame adm-tm-frame">
        <header className="adm-lb-head">
          <h2 id="adm-tm-heading" className="adm-lb-heading">
            Update member
            <span className="adm-title-underscore" aria-hidden="true" />
          </h2>
          <button type="button" className="adm-lb-close" data-viewing onClick={onClose} aria-label="Close without saving">
            ×
          </button>
        </header>
        <div className="adm-tm-body">
          {/* The card on its board, as it will look; a new photo is moved by dragging it. */}
          <div className="adm-tm-stage" data-theme-preview={theme}>
            <div
              className="adm-tm-card"
              data-draggable={photo ? "" : undefined}
              onPointerDown={(e) => {
                if (!photo) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                const img = e.currentTarget.querySelector("img:not([hidden])");
                drag.current = { x: e.clientX, y: e.clientY, focus, width: img?.getBoundingClientRect().width || 300 };
              }}
              onPointerMove={(e) => {
                const start = drag.current;
                if (!start) return;
                // The photo follows the pointer: dragging right shows more of its left.
                const span = start.width * 0.9 * zoom;
                setFocus({ x: clamp01(start.focus.x - (e.clientX - start.x) / span), y: clamp01(start.focus.y - (e.clientY - start.y) / span) });
              }}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
            >
              {THEMES.map((t) => (
                <span key={t} className="adm-tm-card-art" hidden={t !== theme}>
                  <DrawnCard cardKey={key} name={name || " "} role={role || " "} theme={t} base={base(t)} photo={cardPhoto} />
                </span>
              ))}
            </div>
            <p className="adm-tm-caption" aria-label="Caption">
              <span>{note || "caption"}</span>
              <svg aria-hidden="true" viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 42c14-2 26-12 32-30" />
                <path d="M28 14l8-4 3 9" />
              </svg>
            </p>
            <div className="adm-tm-toggle" role="group" aria-label="Show the card">
              {THEMES.map((t) => (
                <button key={t} type="button" aria-pressed={theme === t} onClick={() => setTheme(t)}>
                  {t === "light" ? "Light" : "Dark"}
                </button>
              ))}
            </div>
          </div>

          <div className="adm-tm-fields">
            <label className="adm-tm-field">
              <span className="adm-tm-label"><span className="adm-tm-num">01</span>Member</span>
              <span className="adm-tm-select">
                <select className="adm-select" value={key} onChange={(e) => choose(e.target.value)}>
                  {TEAM_BOARDS.map((board) => (
                    <optgroup key={board.key} label={shortName(board.heading)}>
                      {board.slugs.map((slug) => (
                        <option key={slug} value={`${board.key}:${slug}`}>
                          {doc.people[`${board.key}:${slug}`].name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <span className="adm-tm-team" aria-hidden="true">{shortName(team.heading)}</span>
              </span>
            </label>
            <label className="adm-tm-field">
              <span className="adm-tm-label"><span className="adm-tm-num">02</span>Name</span>
              <input className="adm-input" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="adm-tm-field">
              <span className="adm-tm-label"><span className="adm-tm-num">03</span>Role</span>
              <input className="adm-input" maxLength={60} value={role} onChange={(e) => setRole(e.target.value)} />
            </label>
            <label className="adm-tm-field">
              <span className="adm-tm-label"><span className="adm-tm-num">04</span>Caption</span>
              <span className="adm-tm-counted">
                <input className="adm-input" maxLength={32} value={note} onChange={(e) => setNote(e.target.value)} />
                <span className="adm-num">{note.length}/32</span>
              </span>
            </label>
            <div className="adm-tm-field adm-tm-field-photo">
              <span className="adm-tm-label"><span className="adm-tm-num">05</span>Photo</span>
              <div className="adm-tm-control">
              <input ref={fileInput} type="file" accept="image/*" className="adm-sr" tabIndex={-1} aria-hidden="true" onChange={(e) => {
                pick(e.target.files?.[0]);
                e.target.value = "";
              }} />
              <span className="adm-tm-drop-wrap">
              <button
                type="button"
                className="adm-tm-drop"
                data-over={over || undefined}
                onClick={() => fileInput.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setOver(true);
                }}
                onDragLeave={() => setOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setOver(false);
                  pick(e.dataTransfer.files[0]);
                }}
              >
                <ImageUp aria-hidden="true" />
                <span>{photo ? photo.file : "Drop a photo or browse"}</span>
              </button>
              {/* Takes the new photo off again: the card keeps the one it has. */}
              {photo && (
                <button type="button" className="adm-tm-drop-clear" aria-label="Remove the new photo" title="Remove the new photo" onClick={() => setPhoto(null)}>
                  <svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              )}
              </span>
              {!photo && person.card && !original && (
                <span className="adm-tm-photo-links">
                  <button type="button" onClick={() => setOriginal(true)}>
                    Use the original photo
                  </button>
                </span>
              )}
              <label className="adm-tm-zoom">
                <span>Zoom</span>
                <input type="range" min={100} max={300} value={Math.round(zoom * 100)} disabled={!photo} onChange={(e) => setZoom(Number(e.target.value) / 100)} />
              </label>
              <span className="adm-tm-hint">{photo ? "Drag the photo on the card to move it" : "Upload a photo to zoom and position it"}</span>
              </div>
            </div>
          </div>
        </div>
        <footer className="adm-tm-foot">
          <button type="button" className="adm-btn adm-btn-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <div className="adm-lb-message">
            <FormMessage error={error ?? undefined} />
          </div>
          <button type="button" className="adm-btn" onClick={done} disabled={busy}>
            {busy ? "Saving…" : "Done"}
          </button>
        </footer>
      </div>
    </dialog>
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
  const [updating, setUpdating] = useState(false);
  const [state, action, pending] = useActionState<FormState & { saved?: number }, FormData>(async (previous, form) => {
    // A card whose name or role was changed on the wall is redrawn and
    // uploaded first, so the site's card says what was published.
    try {
      const current = JSON.parse(String(form.get("teams"))) as TeamsDoc;
      const stale = Object.entries(current.people).filter(([key, person]) => needsRedraw(key, person));
      if (stale.length) {
        const cards = await Promise.all(
          stale.map(([key, person]) => makeCard(key, person.name, person.role, (theme) => cardBase(key, person, theme))),
        );
        stale.forEach(([key], i) => {
          current.people[key] = { ...current.people[key], card: cards[i] };
        });
        form.set("teams", JSON.stringify(current));
        setDoc(current);
      }
    } catch (problem) {
      return { error: problem instanceof Error ? problem.message : "The cards could not be redrawn." };
    }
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
    <>
    <form action={action} className={`adm-form ${CARD_FONT_CLASSES}`}>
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
          <button type="button" className="adm-btn adm-teams-update" onClick={() => setUpdating(true)}>
            Update member
          </button>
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
                    <CardArt cardKey={key} person={person} />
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
    {/* Outside the form, so Enter in its fields doesn't publish. */}
    {updating && (
      <UpdateMember
        doc={doc}
        onClose={() => setUpdating(false)}
        onDone={(key, person) => {
          update((current) => ({ ...current, people: { ...current.people, [key]: person } }));
          setUpdating(false);
        }}
      />
    )}
    </>
  );
}
