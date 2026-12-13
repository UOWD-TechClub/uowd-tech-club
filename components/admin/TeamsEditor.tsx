"use client";

import { useActionState, useEffect, useState } from "react";
import { saveTeams } from "@/app/admin/(portal)/teams/actions";
import { TEAM_BOARDS } from "@/components/teams/teamRoster";
import type { FormState } from "@/lib/admin/forms";
import { EXECUTIVE_TEAMS, type Executive, type ExecutiveTeam, type TeamsDoc } from "@/lib/cms/types";
import { FormMessage } from "./FormBits";

const TEAM_LABELS: Record<ExecutiveTeam, string> = {
  programming: "Programming",
  ai: "AI",
  cyber: "Cyber",
  events: "Events",
  media: "Media",
  outreach: "Research & Outreach",
};

function ExecutiveList({ list, defaultRole, onChange }: { list: Executive[]; defaultRole: string; onChange: (list: Executive[]) => void }) {
  const set = (index: number, patch: Partial<Executive>) => onChange(list.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  const move = (index: number, by: -1 | 1) => {
    const to = index + by;
    if (to < 0 || to >= list.length) return;
    const next = [...list];
    [next[index], next[to]] = [next[to], next[index]];
    onChange(next);
  };
  return (
    <div className="adm-board">
      {list.map((item, index) => (
        <div key={index} className="adm-exec-row">
          <span className="adm-num">{String(index + 1).padStart(2, "0")}</span>
          <input className="adm-input" aria-label="Name" placeholder="Name" value={item.name} onChange={(e) => set(index, { name: e.target.value })} />
          <input className="adm-input" aria-label="Role" placeholder="Role" value={item.role} onChange={(e) => set(index, { role: e.target.value })} />
          <div className="adm-list-tools">
            <button type="button" className="adm-icon-btn" aria-label="Move up" disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
            <button type="button" className="adm-icon-btn" aria-label="Move down" disabled={index === list.length - 1} onClick={() => move(index, 1)}>↓</button>
            <button type="button" className="adm-icon-btn" aria-label={`Remove ${item.name || "row"}`} onClick={() => onChange(list.filter((_, i) => i !== index))}>×</button>
          </div>
        </div>
      ))}
      <div>
        <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => onChange([...list, { name: "", role: defaultRole }])}>
          + Add executive
        </button>
      </div>
    </div>
  );
}

export function TeamsEditor({ initial, version: initialVersion }: { initial: TeamsDoc; version: number }) {
  const [doc, setDoc] = useState(initial);
  const [version, setVersion] = useState(initialVersion);
  const [dirty, setDirty] = useState(false);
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

  return (
    <form action={action} className="adm-form">
      <input type="hidden" name="teams" value={JSON.stringify(doc)} />
      <input type="hidden" name="version" value={version} />
      <div className="adm-head adm-sticky">
        <span className="adm-mono" style={{ fontSize: 13, color: dirty ? "var(--adm-amber)" : "var(--adm-muted)" }}>
          {dirty ? "● Unsaved changes" : state.saved ? "✓ Published" : "Up to date"}
        </span>
        <button type="submit" className="adm-btn" disabled={pending || !dirty}>
          {pending ? "Publishing…" : "Publish"}
        </button>
      </div>
      <FormMessage error={state.error} />

      <section className="adm-panel" aria-labelledby="boards-title">
        <h2 id="boards-title" className="adm-section-title">Team boards</h2>
        <p className="adm-note" style={{ marginBottom: 18 }}>
          Each card on the Teams page is artwork with the member&apos;s photo in it. Here you can change the handwritten note beside a card, and the
          name and role screen readers announce. A new member on a board needs new card art: send the photo to whoever looks after the website.
        </p>
        {TEAM_BOARDS.map((board) => (
          <fieldset key={board.key} style={{ border: 0, padding: 0, margin: "0 0 24px" }}>
            <legend className="adm-cell-mono" style={{ fontWeight: 700, marginBottom: 10, color: "var(--adm-cobalt)" }}>{board.heading}</legend>
            <div className="adm-board">
              <div className="adm-board-row adm-hide-sm" aria-hidden="true">
                <span />
                <span className="adm-num">Name</span>
                <span className="adm-num">Role</span>
                <span className="adm-num">Note</span>
              </div>
              {board.slugs.map((slug) => {
                const key = `${board.key}:${slug}`;
                const person = doc.people[key];
                return (
                  <div key={key} className="adm-board-row">
                    <span className="adm-num">{slug}</span>
                    <input className="adm-input" aria-label={`${slug}: name`} value={person.name} onChange={(e) => setPerson(key, "name", e.target.value)} />
                    <input className="adm-input" aria-label={`${slug}: role`} value={person.role} onChange={(e) => setPerson(key, "role", e.target.value)} />
                    <input className="adm-input" aria-label={`${slug}: note`} maxLength={32} value={person.note} onChange={(e) => setPerson(key, "note", e.target.value)} style={{ fontFamily: "var(--font-hand, cursive)" }} />
                  </div>
                );
              })}
            </div>
          </fieldset>
        ))}
      </section>

      <section className="adm-section" aria-labelledby="execs-title">
        <h2 id="execs-title" className="adm-subtitle" style={{ marginBottom: 20 }}>Executives</h2>
        <div className="adm-grid-2">
          {EXECUTIVE_TEAMS.map((team) => (
            <section key={team} className="adm-panel" aria-label={`${TEAM_LABELS[team]} executives`}>
              <h3 className="adm-section-title">
                {TEAM_LABELS[team]} <span className="adm-num">{doc.executives[team].length}</span>
              </h3>
              <ExecutiveList
                list={doc.executives[team]}
                defaultRole={team === "outreach" ? "Outreach Executive" : `${TEAM_LABELS[team]} Executive`}
                onChange={(list) => update((current) => ({ ...current, executives: { ...current.executives, [team]: list } }))}
              />
            </section>
          ))}
          {doc.projectGroups.map((group, index) => (
            <section key={index} className="adm-panel" aria-label={`Projects with ${group.lead}`}>
              <h3 className="adm-section-title">Projects</h3>
              <label className="adm-field" style={{ marginBottom: 12 }}>
                <span className="adm-label">Project lead</span>
                <input
                  className="adm-input"
                  value={group.lead}
                  onChange={(e) => update((current) => ({ ...current, projectGroups: current.projectGroups.map((item, i) => (i === index ? { ...item, lead: e.target.value } : item)) }))}
                />
              </label>
              <ExecutiveList
                list={group.executives}
                defaultRole="Project Executive"
                onChange={(list) => update((current) => ({ ...current, projectGroups: current.projectGroups.map((item, i) => (i === index ? { ...item, executives: list } : item)) }))}
              />
            </section>
          ))}
        </div>
      </section>
    </form>
  );
}
