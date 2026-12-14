"use server";

import { redirect } from "next/navigation";
import { EVENTS, EVENT_TOPICS, type ClubEvent } from "@/components/events/eventData";
import { choice, date, FormError, image, link, slug, status, text, version, type FormState } from "@/lib/admin/forms";
import { requireAdmin } from "@/lib/auth/session";
import { logActivity } from "@/lib/cms/activity";
import { ContentConflictError, readForAdmin, writeContent } from "@/lib/cms/content";

function readEvent(form: FormData): ClubEvent {
  const title = text(form, "title", { required: true, label: "Title", max: 80 });
  const accent = String(form.get("accent") ?? "");
  if (!/^#[0-9a-f]{6}$/i.test(accent)) throw new FormError("Pick a poster colour.");
  const steps = [1, 2, 3].map((n) => text(form, `step${n}`, { required: true, label: `What you'll do, line ${n}`, max: 120 }));
  const event: ClubEvent = {
    slug: slug(form, "slug", title),
    title,
    type: text(form, "type", { required: true, label: "Type", max: 40 }),
    topic: choice(form, "topic", EVENT_TOPICS, "Topic"),
    date: date(form, "date", { label: "Date" }),
    accent: accent.toLowerCase(),
    summary: text(form, "summary", { required: true, label: "Summary", max: 160 }),
    description: text(form, "description", { required: true, label: "Description", max: 1200 }),
    steps: steps as [string, string, string],
    registerUrl: link(form, "registerUrl", { required: true, label: "Registration link" }),
    status: status(form),
  };
  const time = text(form, "time", { label: "Time", max: 40 });
  const location = text(form, "location", { label: "Location", max: 80 });
  const photo = image(form, "image", { label: "Card photo" });
  const poster = image(form, "poster", { label: "Poster" });
  if (time) event.time = time;
  if (location) event.location = location;
  if (photo) event.image = photo;
  if (poster) event.poster = poster;
  return event;
}

/** Events that came with the site have a card photo and poster in /images/events, named by slug. */
const BUILT_IN = new Set(EVENTS.map((event) => event.slug));

/** Keeps a built-in event's images when its slug changes, and makes new events bring their own. */
function settleImages(event: ClubEvent, original: string) {
  if (original && original !== event.slug && BUILT_IN.has(original)) {
    event.image ||= `/images/events/${original}.avif`;
    event.poster ||= `/images/events/posters/${original}.avif`;
  }
  if (!BUILT_IN.has(event.slug) || (original && original !== event.slug)) {
    if (!event.poster) throw new FormError("Upload a poster for this event.");
    // The editor has no card photo field: a new event's card shows its poster.
    event.image ||= event.poster;
  }
}

function failure(error: unknown): FormState {
  if (error instanceof FormError || error instanceof ContentConflictError) return { error: error.message };
  throw error;
}

export async function saveEvent(_previous: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const original = String(form.get("original") ?? "");
  let saved: ClubEvent;
  try {
    const event = readEvent(form);
    settleImages(event, original);
    const { doc } = await readForAdmin("events");
    if (doc.some((other) => other.slug === event.slug && other.slug !== original)) {
      throw new FormError(`Another event already uses the link /events/${event.slug}. Change the slug.`);
    }
    if (original && !doc.some((other) => other.slug === original)) {
      throw new FormError("This event was deleted by someone else. Reload the page.");
    }
    // The site lists events by date, soonest first.
    const events = (original ? doc.map((other) => (other.slug === original ? event : other)) : [...doc, event]).sort(
      (a, b) => a.date.localeCompare(b.date),
    );
    await writeContent("events", events, version(form), admin.email);
    await logActivity(admin.name, original ? (event.status === "draft" ? "saved draft" : "updated") : "created", `event “${event.title}”`);
    saved = event;
  } catch (error) {
    return failure(error);
  }
  // The lightbox closes, and the list says it was saved.
  redirect(`/admin/events?saved=${encodeURIComponent(saved.slug)}`);
}

export async function deleteEvent(form: FormData) {
  const admin = await requireAdmin();
  const target = String(form.get("slug") ?? "");
  const { doc, version: current } = await readForAdmin("events");
  const event = doc.find((item) => item.slug === target);
  if (event) {
    await writeContent(
      "events",
      doc.filter((item) => item.slug !== target),
      current,
      admin.email,
    );
    await logActivity(admin.name, "deleted", `event “${event.title}”`);
  }
  redirect("/admin/events?deleted=1");
}

/** The events page's Publish: every draft event goes live. */
export async function publishDrafts() {
  const admin = await requireAdmin();
  const { doc, version: current } = await readForAdmin("events");
  const drafts = doc.filter((event) => event.status === "draft");
  if (drafts.length) {
    await writeContent(
      "events",
      doc.map((event) => (event.status === "draft" ? { ...event, status: "published" as const } : event)),
      current,
      admin.email,
    );
    await logActivity(admin.name, "published", drafts.length === 1 ? `event “${drafts[0].title}”` : `${drafts.length} draft events`);
  }
  redirect(`/admin/events?published=${drafts.length}`);
}
