import type { CSSProperties } from "react";
import Image from "next/image";
import { Kalam } from "next/font/google";

const kalam = Kalam({
  variable: "--font-hand",
  subsets: ["latin"],
  weight: ["400"],
});

// A pinboard of member cards. Everything is measured in the reference
// pinboard's pixel space (1672px wide), so cards, arrows and notes land exactly
// where the design puts them and scale together. The board's aspect ratio comes
// from its own box.
export type Box = { x: number; y: number; w: number; h: number };
export type Note = { text: string; x: number; y: number; rotate: number };
export type Arrow = Box & {
  /** Slug of the card whose arrow stroke to use (defaults to this card's own). */
  art?: string;
  /** Mirror the stroke left to right. */
  flip?: boolean;
};

export type Member = {
  name: string;
  role: string;
  slug: string;
  /** Their own card art from the admin portal, in place of the original (same size). */
  art?: { light: string; dark: string };
  /** Where the card sits on the board; its art keeps its own frame and scales into it. */
  slot: { x: number; y: number; w: number };
  /**
   * Board area the arrow and note are laid out in, when the card has grown
   * past it (defaults to the slot): keeps them exactly where they were.
   */
  noteFrame?: { x: number; y: number; w: number };
  /** Degrees to turn the card art so it matches its slot's tilt (the art has its own tilt baked in). */
  turn?: number;
  /** The card art's own frame; the arrow and note are measured in it. */
  card: Box;
  arrow: Arrow;
  note: Note;
  /** Board note font size in the card art's units (default 38). Phones use one size for all. */
  noteSize?: number;
  /**
   * Arrow and note on phones, when they differ from the board: there the
   * cards stack full width, so a note hanging off the outer side would run
   * off screen.
   */
  phone?: { arrow: Arrow; note: Omit<Note, "text"> };
};

/** Where a card sits and how its arrow and note lie, without who it is. */
export type Spot = Omit<Member, "name" | "role" | "slug" | "note"> & { note: Omit<Note, "text"> };

/** A spot's layout with the note's words filled in. */
export const withNote = (spot: Spot, text: string) => ({ ...spot, note: { ...spot.note, text } });

// Part of the card and arrow filenames. next/image caches optimized images by URL (for
// hours, and in the dev server's memory), so bump this and rename the files
// whenever the card art changes, or the old art keeps being served.
const CARD_ART_VERSION = "v4";

const pct = (value: number, of: number) => `${(value / of) * 100}%`;

function NoteMarks({ slug, arrow, note, text, className }: {
  slug: string; arrow: Arrow; note: Omit<Note, "text">; text: string; className?: string;
}) {
  return (
    <g className={className}>
      <image
        href={`/images/teams/core/arrows/${arrow.art ?? slug}-${CARD_ART_VERSION}.avif`}
        x={arrow.x}
        y={arrow.y}
        width={arrow.w}
        height={arrow.h}
        transform={arrow.flip ? `matrix(-1 0 0 1 ${2 * arrow.x + arrow.w} 0)` : undefined}
      />
      <text x={note.x} y={note.y} transform={`rotate(${note.rotate} ${note.x} ${note.y})`}>
        {text}
      </text>
    </g>
  );
}

export function TeamBoard({ id, heading, board, members, cardDir, cardVersion = CARD_ART_VERSION }: {
  /** Id of the heading, which labels the section. */
  id: string;
  heading: string;
  /** The board's box in the reference pinboard's pixel space. */
  board: Box;
  /** Listed left to right, top row first, which is also the order on phones. */
  members: Member[];
  /** Public folder the card art is served from. */
  cardDir: string;
  /** Card art filename version for this board (bump it when that art changes; see CARD_ART_VERSION). */
  cardVersion?: string;
}) {
  return (
    <section className={`utc-core-team ${kalam.variable}`} aria-labelledby={id}>
      <h2 id={id} className="utc-core-team-heading">
        {heading}
      </h2>
      <ul className="utc-core-team-cards" style={{ "--board-aspect": `${board.w} / ${board.h}` } as CSSProperties}>
        {members.map(({ name, role, slug, art, slot, noteFrame = slot, turn = 0, card, arrow, note, noteSize = 38, phone }) => (
          <li
            key={slug}
            className="utc-core-team-member"
            style={
              {
                "--card-left": pct(slot.x - board.x, board.w),
                "--card-top": pct(slot.y - board.y, board.h),
                "--card-width": pct(slot.w, board.w),
                // The note layer, relative to the card (the art keeps its aspect ratio).
                "--note-left": pct(noteFrame.x - slot.x, slot.w),
                "--note-top": pct(noteFrame.y - slot.y, (slot.w * card.h) / card.w),
                "--note-scale": pct(noteFrame.w, slot.w),
                "--note-size": `${noteSize}px`,
                "--card-turn": `${turn}deg`,
              } as CSSProperties
            }
          >
            <div className="utc-core-team-card">
              <Image
                className="theme-light-only"
                src={art?.light ?? `${cardDir}/${slug}-${cardVersion}.avif`}
                // Uploads skip the optimizer (lib/media.ts).
                unoptimized={Boolean(art)}
                alt={`${name}, ${role}`}
                width={card.w * 2}
                height={card.h * 2}
                sizes="(max-width: 700px) 80vw, 35vw"
              />
              {/* The same card with neon tape and label, for the dark theme. */}
              <Image
                className="theme-dark-only"
                src={art?.dark ?? `${cardDir}/${slug}-${cardVersion}-dark.avif`}
                unoptimized={Boolean(art)}
                alt={`${name}, ${role}`}
                width={card.w * 2}
                height={card.h * 2}
                sizes="(max-width: 700px) 80vw, 35vw"
              />
              <svg
                className="utc-core-team-note"
                viewBox={`${card.x} ${card.y} ${card.w} ${card.h}`}
                aria-hidden="true"
              >
                <NoteMarks
                  slug={slug}
                  arrow={arrow}
                  note={note}
                  text={note.text}
                  className={phone ? "utc-core-team-note-board" : undefined}
                />
                {phone && (
                  <NoteMarks
                    slug={slug}
                    arrow={phone.arrow}
                    note={phone.note}
                    text={note.text}
                    className="utc-core-team-note-phone"
                  />
                )}
              </svg>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
