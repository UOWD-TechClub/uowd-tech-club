"use client";

import { useActionState, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { deleteEvent, saveEvent } from "@/app/admin/(portal)/events/actions";
import { BARCODE_HEIGHT, barcodeBars } from "@/components/events/eventBarcode";
import { EVENT_TOPICS, type ClubEvent } from "@/components/events/eventData";
import type { FormState } from "@/lib/admin/forms";
import { FormMessage, PublishButtons } from "./FormBits";
import { uploadImage } from "./uploadImage";
import "@/components/events/EventTicket.css";

const EVENT_TYPES = ["Workshop", "Hackathon", "Competition", "Talk", "Social"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const pad = (n: number) => String(n).padStart(2, "0");

/** The weekday of a YYYY-MM-DD date, Monday first (0–6). */
function weekday(date: string) {
  return (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7;
}

/** The date moved to another weekday in its own Monday-to-Sunday week. */
function moveToDay(date: string, day: number) {
  const moved = new Date(`${date}T12:00:00Z`);
  moved.setUTCDate(moved.getUTCDate() + day - weekday(date));
  return moved.toISOString().slice(0, 10);
}

/** The next date on that weekday, from today. */
function nextDay(day: number) {
  const today = new Date().toISOString().slice(0, 10);
  const ahead = (day - weekday(today) + 7) % 7;
  const next = new Date(`${today}T12:00:00Z`);
  next.setUTCDate(next.getUTCDate() + ahead);
  return next.toISOString().slice(0, 10);
}

const EXAMPLE = {
  title: "e.g. Vibe Coding",
  summary: "e.g. Turn an idea into a starting point with AI-assisted coding.",
  about:
    "e.g. Explore a different way to build: describe an idea, experiment with AI-generated code, and understand the result. A starting point for thinking about where AI fits into your development process.",
  steps: [
    "e.g. Turn an idea into a working starting point with AI",
    "e.g. Experiment with AI-generated code and shape it",
    "e.g. Understand the result and where AI fits your process",
  ],
};

/**
 * An event's editor as a lightbox: the event page's ticket, About this
 * session and What you'll do, with every piece of text, the poster and the
 * date an editable field. Closing it goes back to `closeHref`.
 */
export function EventLightbox({ event, version, builtIn, closeHref }: {
  event?: ClubEvent;
  version: number;
  /** The event came with the site, so its poster is in /images/events/posters. */
  builtIn: boolean;
  closeHref: string;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, action] = useActionState<FormState, FormData>(saveEvent, {});
  const [title, setTitle] = useState(event?.title ?? "");
  const [summary, setSummary] = useState(event?.summary ?? "");
  const [date, setDate] = useState(event?.date ?? "");
  const types = event && !EVENT_TYPES.includes(event.type) ? [event.type, ...EVENT_TYPES] : EVENT_TYPES;
  const bars = useMemo(() => barcodeBars(event?.slug || "new-event"), [event?.slug]);

  // It closes only from the × or by saving or deleting (which leave the
  // page): not on Esc, nor on a click outside it. closedby="none" tells the
  // browser so; where that is not supported, Esc is cancelled, and if the
  // browser closes it anyway, it opens again.
  useEffect(() => {
    const box = dialog.current;
    if (!box) return;
    box.setAttribute("closedby", "none");
    if (!box.open) box.showModal();
    const reopen = () => {
      if (box.isConnected && !box.open) box.showModal();
    };
    box.addEventListener("close", reopen);
    return () => box.removeEventListener("close", reopen);
  }, []);

  const close = () => router.replace(closeHref, { scroll: false });

  // The title and summary keep to one line, scaled by their length, as on the
  // event page (EventTicket.css); an empty field sizes to its example.
  const fit = {
    "--title-chars": Math.max(title.length, 8),
    "--lead-chars": Math.max(summary.length || EXAMPLE.summary.length, 24),
  } as CSSProperties;

  return (
    <dialog
      ref={dialog}
      className="adm-lb"
      aria-labelledby="adm-lb-heading"
      onCancel={(e) => e.preventDefault()}
    >
      <form action={action} className="adm-lb-frame">
        <input type="hidden" name="original" value={event?.slug ?? ""} />
        <input type="hidden" name="version" value={version} />
        {/* An event keeps its address (/events/<slug>), its poster colour and
            its card photo; a new event takes its address from the title and
            its card photo from the poster. */}
        <input type="hidden" name="slug" value={event?.slug ?? ""} />
        <input type="hidden" name="accent" value={event?.accent ?? "#1072eb"} />
        <input type="hidden" name="image" value={event?.image ?? ""} />

        <header className="adm-lb-head">
          <h2 id="adm-lb-heading" className="adm-lb-heading">
            {event ? "Edit event" : "New event"}
            <span className="adm-title-underscore" aria-hidden="true" />
          </h2>
          <button type="button" className="adm-lb-close" data-viewing onClick={close} aria-label="Close without saving">
            ×
          </button>
        </header>

        <div className="adm-lb-page utc-ticket-page">
          <div className="utc-ticket-shadow">
            <article className="utc-ticket" style={fit}>
              <div className="utc-ticket-body">
                <div className="utc-ticket-stub">
                  <PosterField value={event?.poster} fallback={builtIn && event ? `/images/events/posters/${event.slug}.avif` : undefined} required={!builtIn} />
                </div>
                <div className="utc-ticket-main">
                  <p className="utc-ticket-eyebrow">
                    <span aria-hidden="true">&gt;_ </span>
                    <select name="type" aria-label="Type" className="adm-lb-field adm-lb-select" required defaultValue={event?.type ?? "Workshop"}>
                      {types.map((type) => (
                        <option key={type}>{type}</option>
                      ))}
                    </select>
                    <span aria-hidden="true"> / </span>
                    <select name="topic" aria-label="Topic" className="adm-lb-field adm-lb-select" required defaultValue={event?.topic ?? EVENT_TOPICS[0]}>
                      {EVENT_TOPICS.map((topic) => (
                        <option key={topic}>{topic}</option>
                      ))}
                    </select>
                  </p>
                  <div className="utc-ticket-title">
                    <input name="title" aria-label="Title" className="adm-lb-field" required maxLength={80} placeholder={EXAMPLE.title} value={title} onChange={(e) => setTitle(e.target.value)} />
                  </div>
                  <div className="utc-ticket-lead">
                    <input name="summary" aria-label="One-line summary" className="adm-lb-field" required maxLength={160} placeholder={EXAMPLE.summary} value={summary} onChange={(e) => setSummary(e.target.value)} />
                  </div>
                  <dl className="utc-ticket-fields">
                    <div>
                      <dt><label htmlFor="adm-lb-date">Date</label></dt>
                      <dd>
                        <input id="adm-lb-date" name="date" type="date" className="adm-lb-field" required value={date} onChange={(e) => setDate(e.target.value)} />
                      </dd>
                    </div>
                    <div>
                      <dt><label htmlFor="adm-lb-day">Day</label></dt>
                      <dd>
                        {/* The day follows the date; picking one moves the date to
                            that day of the same week. */}
                        <select
                          id="adm-lb-day"
                          className="adm-lb-field adm-lb-select"
                          value={date ? String(weekday(date)) : ""}
                          onChange={(e) => {
                            const day = Number(e.target.value);
                            setDate(date ? moveToDay(date, day) : nextDay(day));
                          }}
                        >
                          {!date && <option value="">Day</option>}
                          {DAYS.map((day, index) => (
                            <option key={day} value={index}>{day}</option>
                          ))}
                        </select>
                      </dd>
                    </div>
                    <div>
                      <dt><label htmlFor="adm-lb-time">Time</label></dt>
                      <dd>
                        <input id="adm-lb-time" name="time" className="adm-lb-field" maxLength={40} placeholder="6–8 PM" defaultValue={event?.time} />
                      </dd>
                    </div>
                    <div>
                      <dt><label htmlFor="adm-lb-location">Location</label></dt>
                      <dd>
                        <input id="adm-lb-location" name="location" className="adm-lb-field" maxLength={80} placeholder="UTC Lab" defaultValue={event?.location} />
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              <span className="utc-ticket-scissors" aria-hidden="true">
                <svg viewBox="0 0 32 24">
                  <g transform="rotate(-16 13 12)">
                    <circle className="utc-ticket-scissors-ring" cx="5.5" cy="18.5" r="3.4" />
                    <path className="utc-ticket-scissors-arm" d="M8.3 16.4 13 12" />
                    <path className="utc-ticket-scissors-blade" d="M11.5 9.4 31 11.8 11.5 12.6Z" />
                  </g>
                  <g transform="rotate(16 13 12)">
                    <circle className="utc-ticket-scissors-ring" cx="5.5" cy="5.5" r="3.4" />
                    <path className="utc-ticket-scissors-arm" d="M8.3 7.6 13 12" />
                    <path className="utc-ticket-scissors-blade" d="M11.5 11.4 31 12.2 11.5 14.6Z" />
                  </g>
                  <circle className="utc-ticket-scissors-pivot" cx="13" cy="12" r="1.3" />
                </svg>
              </span>

              <div className="utc-ticket-strip adm-lb-strip" aria-hidden="true">
                <svg className="utc-ticket-barcode" viewBox={`0 0 82 ${BARCODE_HEIGHT}`} preserveAspectRatio="none">
                  {bars.map((bar) => (
                    <rect key={bar.y} x="0" y={bar.y} width="82" height={bar.height} />
                  ))}
                </svg>
                <svg className="utc-ticket-barcode utc-ticket-barcode-wide" viewBox={`0 0 ${BARCODE_HEIGHT} 82`} preserveAspectRatio="none">
                  {bars.map((bar) => (
                    <rect key={bar.y} x={bar.y} y="0" width={bar.height} height="82" />
                  ))}
                </svg>
                <span>Admit one</span>
              </div>
            </article>
          </div>

          <div className="utc-ticket-info">
            <section aria-labelledby="adm-lb-about">
              <h3 id="adm-lb-about" className="utc-ticket-about-title">About this session</h3>
              <div className="utc-ticket-about-text">
                <textarea name="description" aria-labelledby="adm-lb-about" className="adm-lb-field adm-lb-textarea" required maxLength={1200} rows={5} placeholder={EXAMPLE.about} defaultValue={event?.description} />
              </div>
            </section>
            <section className="utc-ticket-steps" aria-labelledby="adm-lb-steps">
              <h3 id="adm-lb-steps" className="utc-ticket-steps-title">What you’ll do</h3>
              <ol>
                {EXAMPLE.steps.map((example, index) => (
                  <li key={index}>
                    <span className="utc-ticket-step-number" aria-hidden="true">{pad(index + 1)}</span>
                    <input name={`step${index + 1}`} aria-label={`What you'll do, line ${index + 1}`} className="adm-lb-field" required maxLength={120} placeholder={example} defaultValue={event?.steps[index]} />
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>

        <footer className="adm-lb-foot">
          <label className="adm-lb-register">
            <span className="adm-required">Register link</span>
            <input name="registerUrl" type="url" className="adm-input" required placeholder="e.g. https://forms.gle/…" defaultValue={event?.registerUrl} />
          </label>
          <div className="adm-lb-message">
            <FormMessage error={state.error} />
          </div>
          <div className="adm-lb-actions">
            {event && <DeleteButton title={event.title} />}
            <PublishButtons publishLabel="Done" />
          </div>
        </footer>
      </form>
    </dialog>
  );
}

/** Deletes the event with the form's slug, after asking. */
function DeleteButton({ title }: { title: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      formAction={deleteEvent}
      formNoValidate
      className="adm-btn adm-btn-danger"
      disabled={pending}
      onClick={(e) => {
        if (!window.confirm(`Delete “${title}”? It comes off the website when you press Publish.`)) e.preventDefault();
      }}
    >
      Delete
    </button>
  );
}

/** The poster in the ticket's stub: click or drop an image to upload a new one. */
function PosterField({ value: initial, fallback, required }: { value?: string; fallback?: string; required: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(initial ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const shown = value || fallback;

  async function take(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      setValue((await uploadImage(file)).src);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "The upload failed.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="adm-lb-poster-wrap">
      <input type="hidden" name="poster" value={value} />
      <input ref={input} type="file" accept="image/*" className="adm-sr" tabIndex={-1} aria-hidden="true" onChange={(e) => take(e.target.files?.[0])} />
      <button
        type="button"
        className="adm-lb-poster"
        data-over={over || undefined}
        data-empty={!shown || undefined}
        disabled={busy}
        aria-label={shown ? "Upload a new poster" : `Upload a poster${required ? " (required)" : ""}`}
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          take(e.dataTransfer.files[0]);
        }}
      >
        {shown && (
          // eslint-disable-next-line @next/next/no-img-element -- a live preview of any upload
          <img src={shown} alt="" />
        )}
        <span className="adm-lb-poster-label">{busy ? "Uploading…" : shown ? "Upload image" : "Upload poster image"}</span>
      </button>
      {error && <p className="adm-lb-poster-error">{error}</p>}
    </div>
  );
}
