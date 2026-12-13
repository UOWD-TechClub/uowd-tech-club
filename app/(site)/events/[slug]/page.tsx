import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { InteractiveGrid } from "@/components/InteractiveGrid";
import { EventArrow } from "@/components/events/EventCard";
import { EventMarquee } from "@/components/events/EventMarquee";
import { EventTicket } from "@/components/events/EventTicket";
import { PosterZoom } from "@/components/events/PosterZoom";
import { eventPoster, formatEventDate, formatEventDay } from "@/components/events/eventData";
import { getEvent, getEvents } from "@/lib/cms/content";
import { isUploadedImage } from "@/lib/media";
import "@/components/events/EventTicket.css";

// Events are edited in the admin portal, so each one is read on request.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/events/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event) notFound();
  return pageMetadata({ title: event.title, description: event.summary, path: `/events/${event.slug}` });
}

const pad = (n: number) => String(n).padStart(2, "0");

export default async function EventPage({ params }: PageProps<"/events/[slug]">) {
  const { slug } = await params;
  const events = await getEvents();
  const event = events.find((item) => item.slug === slug);
  if (!event) notFound();

  // Time and place stay "TBA" until they are set in the admin portal.
  const fields = [
    { label: "Date", value: <time dateTime={event.date}>{formatEventDate(event.date)}</time> },
    { label: "Day", value: formatEventDay(event.date) },
    { label: "Time", value: event.time || "TBA" },
    { label: "Location", value: event.location || "TBA" },
  ];

  // The title and summary each keep to one line, scaled down by their length
  // when they would not fit, so every event's ticket is the same height.
  const fit = { "--title-chars": event.title.length, "--lead-chars": event.summary.length } as CSSProperties;

  return (
    <main className="utc-events-page">
      <InteractiveGrid />
      <div className="utc-events-container utc-ticket-page">
        {/* Back to the list on the left; on the right, in line with the
            ticket's right edge, how to tear off its strip. */}
        <div className="utc-ticket-bar">
          <Link href="/events" className="utc-ticket-back"><EventArrow back /> All events</Link>
          <p className="utc-ticket-hint" aria-hidden="true">Drag to tear</p>
        </div>

        {/* The event as a ticket: poster stub and details, and a barcode
            strip that tears off to go to the registration form. */}
        <div className="utc-ticket-shadow">
          <EventTicket slug={event.slug} title={event.title} registerUrl={event.registerUrl} style={fit}>
            <div className="utc-ticket-stub">
              <PosterZoom
                src={eventPoster(event)}
                unoptimized={isUploadedImage(eventPoster(event))}
                alt={`${event.title} ${event.type.toLowerCase()} poster`}
                width={900}
                height={1350}
                sizes="(max-width: 900px) 60vw, 18rem"
                priority
              />
            </div>
            <div className="utc-ticket-main">
              <p className="utc-ticket-eyebrow">&gt;_ {event.type} / {event.topic}</p>
              <h1 id="utc-ticket-title" className="utc-ticket-title">{event.title}</h1>
              <p className="utc-ticket-lead">{event.summary}</p>
              <dl className="utc-ticket-fields">
                {fields.map((field) => (
                  <div key={field.label}>
                    <dt>{field.label}</dt>
                    <dd>{field.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </EventTicket>
        </div>

        <a href={event.registerUrl} className="utc-ticket-register">
          Register interest <span aria-hidden="true">→</span>
        </a>

        <div className="utc-ticket-info">
          <section aria-labelledby="utc-ticket-about">
            <h2 id="utc-ticket-about" className="utc-ticket-about-title">About this session</h2>
            <p className="utc-ticket-about-text">{event.description}</p>
          </section>
          <section className="utc-ticket-steps" aria-labelledby="utc-ticket-steps-title">
            <h2 id="utc-ticket-steps-title" className="utc-ticket-steps-title">What you’ll do</h2>
            <ol>
              {event.steps.map((step, index) => (
                <li key={step}>
                  <span className="utc-ticket-step-number" aria-hidden="true">{pad(index + 1)}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      {/* The other upcoming events, scrolling past across the full width. */}
      <EventMarquee current={event.slug} events={events} />
    </main>
  );
}
