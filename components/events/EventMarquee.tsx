import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { BARCODE_HEIGHT, barcodeBars } from "./eventBarcode";
import { isUploadedImage } from "@/lib/media";
import { eventPoster, formatEventDate, type ClubEvent } from "./eventData";
import "./EventMarquee.css";

// Each copy of the list repeats the tickets until it holds at least this
// many, so it is wider than any screen and the band never shows an end.
const MIN_TICKETS = 10;
// Seconds each ticket takes to pass, so the speed holds whatever the count.
const SECONDS_PER_TICKET = 5.5;

const pad = (n: number) => String(n).padStart(2, "0");

/** A small ticket for one event: its poster as the stub, past a dashed
    perforation its title and date, and a barcode drawn from its slug. */
function MiniTicket({ event }: { event: ClubEvent }) {
  return (
    <span className="utc-marquee-ticket">
      <span className="utc-marquee-stub">
        <Image
          src={eventPoster(event)}
          unoptimized={isUploadedImage(eventPoster(event))}
          alt=""
          width={900}
          height={1350}
          sizes="8rem"
          className="utc-marquee-poster"
        />
      </span>
      <span className="utc-marquee-details">
        <span className="utc-marquee-title">{event.title}</span>
        <time className="utc-marquee-date" dateTime={event.date}>{formatEventDate(event.date)}</time>
        {/* The main ticket's barcode, turned to run across. */}
        <svg className="utc-marquee-barcode" viewBox={`0 0 ${BARCODE_HEIGHT} 82`} preserveAspectRatio="none" aria-hidden="true">
          {barcodeBars(event.slug).map((bar) => (
            <rect key={bar.y} x={bar.y} y="0" width={bar.height} height="82" />
          ))}
        </svg>
      </span>
    </span>
  );
}

function MarqueeItems({ events, count, copy }: { events: readonly ClubEvent[]; count: number; copy: boolean }) {
  return (
    <ul className="utc-marquee-group" aria-hidden={copy || undefined}>
      {events.map((event, index) => {
        // Only the first run of the first copy is read out and reachable by keyboard.
        const repeat = copy || index >= count;
        return (
          <li key={`${event.slug}-${index}`} className="utc-marquee-item" aria-hidden={(!copy && repeat) || undefined}>
            <Link href={`/events/${event.slug}`} className="utc-marquee-link" tabIndex={repeat ? -1 : undefined}>
              <MiniTicket event={event} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * The other upcoming events as small tickets, scrolling past endlessly in a
 * band: from the one after `current` round to the one before it, over and
 * over. The list is drawn twice, each copy as wide as the screen or more, so
 * moving the track by one copy's width loops without a seam.
 */
export function EventMarquee({ current, events }: { current: string; events: readonly ClubEvent[] }) {
  const at = events.findIndex((event) => event.slug === current);
  const others = events.slice(at + 1).concat(events.slice(0, Math.max(at, 0)));
  if (!others.length) return null;
  const run = Array.from({ length: Math.ceil(MIN_TICKETS / others.length) }, () => others).flat();
  const speed = { "--marquee-duration": `${(run.length * SECONDS_PER_TICKET).toFixed(1)}s` } as CSSProperties;

  return (
    // The space below sits inside the wrapper, so the page (and its grid)
    // reaches down to the footer rather than the gap falling outside it.
    <div className="utc-marquee-wrap">
      <section aria-labelledby="utc-marquee-title">
        <div className="utc-marquee-head">
          <h2 id="utc-marquee-title" className="utc-marquee-heading">
            <span aria-hidden="true">&gt;_ </span>More upcoming events
          </h2>
          <p className="utc-marquee-count">
            {pad(others.length)} {others.length === 1 ? "session" : "sessions"}
          </p>
        </div>
        <div className="utc-marquee" style={speed}>
          <div className="utc-marquee-track">
            <MarqueeItems events={run} count={others.length} copy={false} />
            <MarqueeItems events={run} count={others.length} copy />
          </div>
        </div>
      </section>
    </div>
  );
}
