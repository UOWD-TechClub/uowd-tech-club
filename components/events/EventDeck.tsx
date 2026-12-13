"use client";

import { motion, useReducedMotion, type PanInfo } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type RefObject } from "react";
import { STARTUP_INTRO_FINISHED_EVENT } from "@/components/site/motionEvents";
import { isUploadedImage } from "@/lib/media";
import { eventPoster, formatEventDate, formatEventDay, type ClubEvent } from "./eventData";
import "./EventDeck.css";

const EASE = [0.22, 1, 0.36, 1] as const;

/** The length of a title's longest word, which the title is sized to fit on one line. */
const longestWord = (title: string) => Math.max(...title.split(" ").map((word) => word.length));

/** True once the startup intro has handed the page over, so the entrance isn't spent under it. */
function useIntroDone() {
  const [done, setDone] = useState(false);
  useEffect(() => {
    // The intro marks itself as playing a frame or two after hydration.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        if (!document.querySelector(".startup-intro[data-playing]")) setDone(true);
      });
    });
    const finish = () => setDone(true);
    window.addEventListener(STARTUP_INTRO_FINISHED_EVENT, finish);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener(STARTUP_INTRO_FINISHED_EVENT, finish);
    };
  }, []);
  return done;
}

/** Keeps `--events-top` on the events page at how far down the document it
    starts (the header's height, less the overlap of its chipped corners), so
    the page can be exactly one screen tall beneath the header. */
function useEventsTop(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const page = ref.current?.closest<HTMLElement>(".utc-events-page");
    const header = document.querySelector<HTMLElement>(".site-header");
    if (!page || !header) return;
    const measure = () => page.style.setProperty("--events-top", `${page.getBoundingClientRect().top + window.scrollY}px`);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    return () => {
      observer.disconnect();
      page.style.removeProperty("--events-top");
    };
  }, [ref]);
}

/** One reel: a ring with a cross of small squares for spokes, turning by `turns`. */
function Reel({ cx, cy, r, size, turns, reduced }: { cx: number; cy: number; r: number; size: number; turns: number; reduced: boolean }) {
  const offsets = [-2, -1, 1, 2].map((step) => step * size * 1.45);
  const squares = [[0, 0], ...offsets.map((o) => [o, 0]), ...offsets.map((o) => [0, o])];
  return (
    <motion.g
      initial={false}
      animate={{ rotate: turns * 180 }}
      transition={reduced ? { duration: 0 } : { duration: 0.9, ease: [0.45, 0, 0.2, 1] }}
    >
      <circle cx={cx} cy={cy} r={r} />
      {squares.map(([x, y]) => (
        <rect key={`${x},${y}`} className="utc-reel-spoke" x={cx + x - size / 2} y={cy + y - size / 2} width={size} height={size} />
      ))}
    </motion.g>
  );
}

/** The projector, in white line art; its reels turn whenever the event changes. */
function Projector({ turns, reduced }: { turns: number; reduced: boolean }) {
  return (
    <svg className="utc-reel-projector" viewBox="0 0 200 170" aria-hidden="true">
      <path d="M46 84 56 104M60 84 72 104M124 80 112 104M138 80 128 104" />
      <Reel cx={52} cy={50} r={34} size={7} turns={turns} reduced={reduced} />
      <Reel cx={130} cy={42} r={39} size={8} turns={-turns} reduced={reduced} />
      <path d="M32 104H140V158H18V118Z" />
      <path d="M46 121H96M46 131H96M46 141H96" />
      <path d="M140 119H151V143H140Z" />
      <path d="M151 112 178 101V161L151 150Z" />
      <path d="M44 158 34 168M118 158 128 168M12 168H152" />
    </svg>
  );
}

/** Phones' projector, in the same line art: the reels on top, the lens
    underneath pointing straight down at the ticket below it. */
function ProjectorDown({ turns, reduced }: { turns: number; reduced: boolean }) {
  return (
    <svg className="utc-reel-projector utc-reel-projector-down" viewBox="0 0 200 188" aria-hidden="true">
      <path d="M44 78 52 96M68 76 62 96M132 78 138 96M156 76 148 96" />
      <Reel cx={56} cy={44} r={34} size={7} turns={turns} reduced={reduced} />
      <Reel cx={144} cy={40} r={38} size={8} turns={-turns} reduced={reduced} />
      <path d="M30 96H170V146H44L30 132Z" />
      <path d="M52 110H104M52 120H104M52 130H104" />
      <path d="M88 146H112V157H88Z" />
      <path d="M80 157H120L131 184H69Z" />
    </svg>
  );
}

export function EventDeck({ events }: { events: readonly ClubEvent[] }) {
  const COUNT = events.length;
  const router = useRouter();
  const reduced = useReducedMotion() ?? false;
  const play = useIntroDone();
  const sectionRef = useRef<HTMLElement>(null);
  useEventsTop(sectionRef);
  // How far through the list the reels have wound: a step forward or back per move.
  // `moves` counts every change, so the beam knows whether it is first coming on.
  const [{ active, turns, moves }, setReel] = useState({ active: 0, turns: 0, moves: 0 });
  // Next keeps this page alive (React <Activity>) while another page is open,
  // and its animated parts come back reset to their hidden starting pose. A
  // new key each time the page is shown again lets them play their entrance.
  const [visit, setVisit] = useState(0);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setVisit((count) => count + 1));
    return () => cancelAnimationFrame(frame);
  }, []);

  const go = useCallback((to: number) => {
    setReel((reel) => {
      const next = ((to % COUNT) + COUNT) % COUNT;
      if (next === reel.active) return reel;
      // The reels turn the short way round: forward for next, back for previous.
      const forward = (next - reel.active + COUNT) % COUNT;
      const step = forward <= COUNT / 2 ? 1 : -1;
      return { active: next, turns: reel.turns + step, moves: reel.moves + 1 };
    });
  }, [COUNT]);

  // An admin may have removed events since this page loaded.
  const event = events[Math.min(active, COUNT - 1)];
  const href = `/events/${event.slug}`;

  function onKeyDown(keyEvent: KeyboardEvent<HTMLElement>) {
    if (keyEvent.key === "ArrowRight") go(active + 1);
    else if (keyEvent.key === "ArrowLeft") go(active - 1);
    else return;
    keyEvent.preventDefault();
  }

  function onDragEnd(_: unknown, info: PanInfo) {
    if (info.offset.x < -60 || info.velocity.x < -450) go(active + 1);
    else if (info.offset.x > 60 || info.velocity.x > 450) go(active - 1);
  }

  // Where the strip scrolls sideways (narrower screens), it follows the
  // event on screen, its frame slid to the middle. Only once the reel has
  // moved, so the strip starts at its first frame.
  const stripRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const strip = stripRef.current;
    const frame = strip?.children[active] as HTMLElement | undefined;
    if (!strip || !frame || !moves || strip.scrollWidth <= strip.clientWidth) return;
    const offset = frame.getBoundingClientRect().left - strip.getBoundingClientRect().left;
    strip.scrollTo({
      left: strip.scrollLeft + offset - (strip.clientWidth - frame.offsetWidth) / 2,
      behavior: reduced ? "auto" : "smooth",
    });
  }, [active, moves, reduced]);

  const shown = play ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 };

  return (
    <section
      ref={sectionRef}
      className="utc-reel"
      aria-roledescription="carousel"
      aria-label="Upcoming events"
      onKeyDown={onKeyDown}
      style={{ "--accent": event.accent } as CSSProperties}
    >
      <div className="utc-reel-stage">
        {/* The projector at the top, the arrows at the bottom: lined up
            with the top and bottom of the screen beside them. On phones a
            projector pointing down sits above the screen instead, and the
            arrows go under it. */}
        <div className="utc-reel-side">
          <motion.div key={`projector-${visit}`} className="utc-reel-mount" initial={{ opacity: 0, y: 16 }} animate={shown} transition={{ duration: 0.5, ease: EASE }}>
            <Projector turns={turns + (play ? 1 : 0)} reduced={reduced} />
            <ProjectorDown turns={turns + (play ? 1 : 0)} reduced={reduced} />
          </motion.div>
          <motion.div
            key={`actions-${visit}`}
            className="utc-reel-actions"
            initial={{ opacity: 0, y: 16 }}
            animate={shown}
            transition={{ duration: 0.5, delay: 0.25, ease: EASE }}
          >
            {/* Phones only: the ticket's own button moves out here, under it. */}
            <Link href={href} className="utc-reel-go">
              View event <span aria-hidden="true">→</span>
            </Link>
            <div className="utc-reel-arrows">
              <button type="button" className="utc-reel-arrow" aria-label="Previous event" onClick={() => go(active - 1)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" /></svg>
              </button>
              <button type="button" className="utc-reel-arrow" aria-label="Next event" onClick={() => go(active + 1)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
              </button>
            </div>
          </motion.div>
        </div>

        {/* The light from the lens onto the screen; it flickers back on with each change. */}
        {play && (
          <span
            key={`beam-${visit}-${active}`}
            className="utc-reel-beam"
            aria-hidden="true"
            // The first time, the lamp waits for the projector to appear.
            style={{ animationDelay: moves ? "0.05s" : "0.45s" }}
          />
        )}

        {/* The screen: every event's slide sits in the same spot, the current one showing. */}
        <motion.div
          key={`screen-${visit}`}
          className="utc-reel-screen"
          initial={{ opacity: 0 }}
          animate={{ opacity: play ? 1 : 0 }}
          transition={{ duration: 0.45, delay: 0.1 }}
          drag={play ? "x" : false}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.3}
          dragSnapToOrigin
          onDragEnd={onDragEnd}
          // Anywhere on the ticket opens the event; its button does so itself.
          onTap={(tap) => {
            if (!(tap.target instanceof Element && tap.target.closest("a"))) router.push(href);
          }}
        >
          {events.map((item, index) => {
            const current = index === active;
            return (
              <motion.div
                key={item.slug}
                className="utc-reel-slide"
                aria-hidden={!current || undefined}
                inert={!current}
                initial={false}
                // Like a cut on the projector: the old slide goes dark, the new
                // one comes up from a flash of light.
                animate={current ? { opacity: 1, filter: "brightness(1)" } : { opacity: 0, filter: "brightness(1.9)" }}
                transition={reduced ? { duration: 0.15 } : current ? { duration: 0.42, delay: 0.14, ease: EASE } : { duration: 0.18 }}
              >
                <div className="utc-reel-poster">
                  <Image
                    src={eventPoster(item)}
                    unoptimized={isUploadedImage(eventPoster(item))}
                    alt={`${item.title} ${item.type.toLowerCase()} poster`}
                    width={900}
                    height={1200}
                    sizes="(max-width: 900px) 35vw, 24rem"
                    priority={index === 0}
                    draggable={false}
                  />
                </div>
                <div className="utc-reel-text">
                  <p className="utc-reel-eyebrow">&gt;_ {item.type} / {item.topic}</p>
                  <h2 className="utc-reel-title" style={{ "--word": longestWord(item.title) } as CSSProperties}>
                    {item.title}
                  </h2>
                  <p className="utc-reel-when">
                    <time dateTime={item.date}>{formatEventDate(item.date)}</time> / {formatEventDay(item.date)}
                  </p>
                  <Link href={`/events/${item.slug}`} className="utc-reel-cta" draggable={false}>
                    View event <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>

      {/* The film strip: a frame per event, in its poster's colours, to pick from. */}
      <motion.div
        key={`strip-${visit}`}
        ref={stripRef}
        className="utc-reel-strip"
        role="group"
        aria-label="Choose an event"
        initial={{ opacity: 0, y: 24 }}
        animate={play ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
        transition={{ duration: 0.55, delay: 0.35, ease: EASE }}
      >
        {events.map((item, index) => (
          <button
            type="button"
            key={item.slug}
            className="utc-reel-frame"
            style={{ "--accent": item.accent } as CSSProperties}
            aria-label={`${item.title}, ${formatEventDate(item.date)}`}
            aria-current={index === active ? "true" : undefined}
            onClick={() => go(index)}
          >
            <span aria-hidden="true">{item.title}</span>
          </button>
        ))}
      </motion.div>

      <p className="sr-only" aria-live="polite">
        {`Event ${active + 1} of ${COUNT}: ${event.title}, ${formatEventDate(event.date)}`}
      </p>
    </section>
  );
}
