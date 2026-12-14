"use server";

import { DEFAULT_BOARD_PEOPLE } from "@/components/teams/teamRoster";
import { FormError, type FormState } from "@/lib/admin/forms";
import { requireRole } from "@/lib/auth/session";
import { logActivity } from "@/lib/cms/activity";
import { ContentConflictError, writeContent } from "@/lib/cms/content";
import { MEDIA_PREFIX } from "@/lib/media";
import { EXECUTIVE_TEAMS, type Executive, type TeamCard, type TeamsDoc } from "@/lib/cms/types";

type Loose = Record<string, unknown>;

function str(value: unknown, label: string, max: number) {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) throw new FormError(`${label} is missing.`);
  if (text.length > max) throw new FormError(`${label} is too long.`);
  return text;
}

function executives(raw: unknown, team: string): Executive[] {
  if (!Array.isArray(raw)) throw new FormError(`The ${team} executives could not be read.`);
  if (raw.length > 60) throw new FormError(`The ${team} list is too long.`);
  return raw
    .map((item) => item as Loose)
    .filter((item) => String(item.name ?? "").trim())
    .map((item, i) => ({
      name: str(item.name, `${team} executive ${i + 1}'s name`, 80),
      role: str(item.role, `${String(item.name).trim()}'s role`, 60),
    }));
}

/** A member's own card art: both images must be uploads. */
function cardOf(raw: unknown, name: string): TeamCard | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const { light, dark, name: on, role } = raw as Loose;
  const upload = (src: unknown) => typeof src === "string" && src.startsWith(MEDIA_PREFIX) && src.length < 300;
  if (!upload(light) || !upload(dark)) throw new FormError(`${name}'s card could not be read. Update it again.`);
  return { light: String(light), dark: String(dark), name: str(on, `${name}'s card name`, 60), role: str(role, `${name}'s card role`, 60) };
}

function teamsOf(json: string): TeamsDoc {
  let raw: Loose;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new FormError("The teams could not be read. Reload the page and try again.");
  }
  const people = (raw.people ?? {}) as Record<string, Loose>;
  const rawExecutives = (raw.executives ?? {}) as Record<string, unknown>;
  return {
    // Only the members pinned on the boards: their card art is part of the site.
    people: Object.fromEntries(
      Object.keys(DEFAULT_BOARD_PEOPLE).map((key) => {
        const person = people[key] ?? {};
        const name = str(person.name, `A board member's name (${key})`, 60);
        const card = cardOf(person.card, name);
        return [key, { name, role: str(person.role, `${name}'s role`, 60), note: str(person.note, `${name}'s note`, 32), ...(card ? { card } : {}) }];
      }),
    ),
    executives: Object.fromEntries(EXECUTIVE_TEAMS.map((team) => [team, executives(rawExecutives[team], team)])) as TeamsDoc["executives"],
    projectGroups: (Array.isArray(raw.projectGroups) ? raw.projectGroups : []).map((group, i) => {
      const { lead, executives: list } = group as Loose;
      const name = str(lead, `Project group ${i + 1}'s lead`, 80);
      return { lead: name, executives: executives(list, `${name}'s project`) };
    }),
  };
}

export async function saveTeams(_previous: FormState, form: FormData): Promise<FormState & { saved?: number }> {
  const admin = await requireRole("teams");
  try {
    const doc = teamsOf(String(form.get("teams") ?? ""));
    const version = await writeContent("teams", doc, Number(form.get("version")) || 0, admin.email);
    await logActivity(admin.name, "updated", "the Teams page");
    return { saved: version };
  } catch (error) {
    if (error instanceof FormError || error instanceof ContentConflictError) return { error: error.message };
    throw error;
  }
}
