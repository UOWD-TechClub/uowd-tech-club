"use client";

import { useActionState, useState } from "react";
import { deleteEvent, saveEvent } from "@/app/admin/(portal)/events/actions";
import { EVENT_TOPICS, type ClubEvent } from "@/components/events/eventData";
import type { FormState } from "@/lib/admin/forms";
import { ConfirmButton, FormMessage, PublishButtons } from "./FormBits";
import { ImageField } from "./ImageField";

const field = (id: string, label: string, required = false) => (
  <label htmlFor={id} className={required ? "adm-required" : undefined}>
    {label}
  </label>
);

export function EventEditor({ event, version, saved, builtIn }: {
  event?: ClubEvent;
  version: number;
  saved: boolean;
  /** The event came with the site, so it has a card photo and poster in /images/events. */
  builtIn: boolean;
}) {
  const [state, action] = useActionState<FormState, FormData>(saveEvent, {});
  const [title, setTitle] = useState(event?.title ?? "");

  return (
    <div>
      <div className="adm-event-editor">
        <h2 className="adm-event-editor-title">{event ? "Edit event" : "New event"}</h2>
        <form action={action} className="adm-event-editor-form" key={event?.slug ?? "new"}>
          <FormMessage error={state.error} saved={!state.error && saved && "Saved. The website shows the change now."} />
          <input type="hidden" name="original" value={event?.slug ?? ""} />
          <input type="hidden" name="version" value={version} />

          <Group title="Details">
            <div className="adm-field">
              {field("title", "Title", true)}
              <input id="title" name="title" className="adm-input adm-input-title" required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="adm-field">
              {field("slug", "Slug")}
              <div>
                <input id="slug" name="slug" className="adm-input" defaultValue={event?.slug} placeholder={title ? title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") : "made-from-the-title"} />
                <p className="adm-hint">The event&apos;s address: /events/<strong>slug</strong>. Leave empty to make it from the title.</p>
              </div>
            </div>
            <div className="adm-field">
              {field("type", "Type", true)}
              <input id="type" name="type" className="adm-input adm-input-title" required defaultValue={event?.type ?? "Workshop"} list="event-types" />
              <datalist id="event-types">
                <option value="Workshop" />
                <option value="Hackathon" />
                <option value="Competition" />
                <option value="Talk" />
                <option value="Social" />
              </datalist>
            </div>
            <div className="adm-field">
              {field("topic", "Topic", true)}
              <select id="topic" name="topic" className="adm-select" defaultValue={event?.topic ?? EVENT_TOPICS[0]}>
                {EVENT_TOPICS.map((topic) => (
                  <option key={topic}>{topic}</option>
                ))}
              </select>
            </div>
          </Group>

          <Group title="Schedule" inline>
            <div className="adm-field">
              {field("date", "Date", true)}
              <input id="date" name="date" type="date" className="adm-input" required defaultValue={event?.date} />
            </div>
            <div className="adm-field">
              {field("time", "Time")}
              <input id="time" name="time" className="adm-input" placeholder="e.g. 6–8 PM" defaultValue={event?.time} />
            </div>
            <div className="adm-field">
              {field("location", "Location")}
              <input id="location" name="location" className="adm-input" placeholder="TBA" defaultValue={event?.location} />
            </div>
          </Group>

          <Group title="About">
            <div className="adm-field">
              {field("summary", "Summary", true)}
              <div>
                <input id="summary" name="summary" className="adm-input" required maxLength={160} defaultValue={event?.summary} />
                <p className="adm-hint">One line under the title on the ticket.</p>
              </div>
            </div>
            <div className="adm-field">
              {field("description", "Description", true)}
              <textarea id="description" name="description" className="adm-textarea" required maxLength={1200} defaultValue={event?.description} />
            </div>
            <div className="adm-field">
              <span className="adm-label adm-required">What you&apos;ll do</span>
              <div className="adm-form" style={{ gap: 8 }}>
                {[0, 1, 2].map((i) => (
                  <input key={i} aria-label={`Step ${i + 1}`} name={`step${i + 1}`} className="adm-input" required maxLength={120} defaultValue={event?.steps[i]} placeholder={`Step ${i + 1}`} />
                ))}
              </div>
            </div>
            <div className="adm-field">
              {field("registerUrl", "Register link", true)}
              <input id="registerUrl" name="registerUrl" type="url" className="adm-input" required defaultValue={event?.registerUrl} placeholder="https://forms.gle/…" />
            </div>
          </Group>

          <Group title="Media">
            <ImageField compact name="poster" label="Poster" required={!builtIn} value={event?.poster} fallback={builtIn && event ? `/images/events/posters/${event.slug}.avif` : undefined} />
            <ImageField compact name="image" label="Card photo" required={!builtIn} value={event?.image} fallback={builtIn && event ? `/images/events/${event.slug}.avif` : undefined} />
            <div className="adm-field adm-field-color">
              {field("accent", "Poster colour", true)}
              <input id="accent" name="accent" type="color" className="adm-input" defaultValue={event?.accent ?? "#1072eb"} />
            </div>
          </Group>

          <div className="adm-event-actions">
            <PublishButtons publishLabel={event && event.status !== "draft" ? "Save" : "Publish"} />
            {event && <p className="adm-event-state">Now {event.status === "draft" ? "a draft" : "published"}</p>}
          </div>
        </form>
      </div>

      {event && (
        <form action={deleteEvent} className="adm-event-delete">
          <input type="hidden" name="slug" value={event.slug} />
          <ConfirmButton label="Delete event" confirm={`Delete “${event.title}”? It comes off the website straight away.`} />
        </form>
      )}
    </div>
  );
}

/** One section of the editor: a boxed heading over its fields. */
function Group({ title, inline = false, children }: { title: string; inline?: boolean; children: React.ReactNode }) {
  const id = `event-group-${title.toLowerCase()}`;
  return (
    <section className="adm-event-group" data-inline={inline || undefined} aria-labelledby={id}>
      <h3 className="adm-event-group-title" id={id}>
        {title}
      </h3>
      {children}
    </section>
  );
}
