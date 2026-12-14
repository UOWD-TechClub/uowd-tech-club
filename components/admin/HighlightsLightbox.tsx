"use client";

import { useActionState, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { Link2 } from "lucide-react";
import { saveHighlights } from "@/app/admin/(portal)/news/actions";
import { EventArrow } from "@/components/events/EventCard";
import { BOARD, TRENDING_SLOTS, type NewsPhoto } from "@/components/news/newsContent";
import type { FormState } from "@/lib/admin/forms";
import type { NewsDoc } from "@/lib/cms/types";
import { FormMessage, SaveButton } from "./FormBits";
import { uploadImage } from "./uploadImage";
import "@/components/news/News.css";

/** Headlines stay on one line of text: Enter does not add a line break. */
const noBreaks = (e: KeyboardEvent) => {
  if (e.key === "Enter") e.preventDefault();
};

/**
 * The News page's top tiles as a lightbox, drawn as the page draws them
 * (NewsHero.tsx), with every piece of text, both photos and each tile's
 * link an editable field. Closing it goes back to `closeHref`.
 */
export function HighlightsLightbox({ news, version, closeHref }: { news: NewsDoc; version: number; closeHref: string }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, action] = useActionState<FormState, FormData>(saveHighlights, {});
  const { featured, announcement, recap, stat, trending } = news;
  const board = news.board ?? BOARD;

  // It closes only from the × or by saving, as the events editor does.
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

  return (
    <dialog ref={dialog} className="adm-lb adm-hl-lb" aria-labelledby="adm-hl-heading" onCancel={(e) => e.preventDefault()}>
      <form action={action} className="adm-lb-frame">
        <input type="hidden" name="version" value={version} />

        <header className="adm-lb-head">
          <h2 id="adm-hl-heading" className="adm-lb-heading">
            Page highlights
            <span className="adm-title-underscore" aria-hidden="true" />
          </h2>
          <button type="button" className="adm-lb-close" data-viewing onClick={close} aria-label="Close without saving">
            ×
          </button>
        </header>

        <div className="adm-lb-page adm-hl-page">
          <div className="utc-news-hero adm-hl-hero">
            <div className="utc-news-bento">
              {/* Featured story */}
              <div className="utc-news-tile utc-news-featured" style={{ "--i": 0 } as CSSProperties}>
                <TilePhoto prefix="featuredPhoto" photo={featured.photo} fallbackAlt={featured.title} />
                <span className="utc-news-tag">
                  <input name="featuredTag" aria-label="Featured label" className="adm-lb-field adm-hl-fit" required maxLength={24} defaultValue={featured.tag} placeholder="Featured" />
                </span>
                <div className="utc-news-featured-copy">
                  <p className="utc-news-kicker">
                    <input name="featuredKicker" aria-label="Featured category" className="adm-lb-field adm-hl-fit" required maxLength={40} defaultValue={featured.kicker} placeholder="Category" />{" "}
                    <span aria-hidden="true">/</span>{" "}
                    <input name="featuredDate" type="date" aria-label="Featured date" className="adm-lb-field adm-hl-fit" required defaultValue={featured.date} />
                  </p>
                  <h2>
                    <textarea name="featuredTitle" aria-label="Featured title" className="adm-lb-field adm-hl-lines" rows={1} required maxLength={140} defaultValue={featured.title} placeholder="Headline" onKeyDown={noBreaks} />
                  </h2>
                  <p className="utc-news-featured-summary">
                    <textarea name="featuredSummary" aria-label="Featured summary" className="adm-lb-field adm-hl-lines" rows={1} required maxLength={300} defaultValue={featured.summary} placeholder="A line or two about the story." onKeyDown={noBreaks} />
                  </p>
                  <p className="utc-news-meta">
                    <input name="featuredReadTime" aria-label="Featured read time" className="adm-lb-field adm-hl-fit" required maxLength={20} defaultValue={featured.readTime} placeholder="5 min read" />
                    <span className="utc-news-read">
                      Read story <EventArrow />
                      <LinkField name="featuredHref" label="Featured story link" value={featured.href} />
                    </span>
                  </p>
                </div>
              </div>

              {/* Announcement */}
              <div className="utc-news-tile utc-news-announcement" style={{ "--i": 1 } as CSSProperties}>
                <p className="utc-news-kicker">
                  <input name="announcementKicker" aria-label="Announcement label" className="adm-lb-field adm-hl-fit" required maxLength={40} defaultValue={announcement.kicker} placeholder="Up next" />{" "}
                  <span aria-hidden="true">/</span>{" "}
                  <input name="announcementDate" type="date" aria-label="Announcement date" className="adm-lb-field adm-hl-fit" required defaultValue={announcement.date} />
                </p>
                <h2>
                  <textarea name="announcementTitle" aria-label="Announcement" className="adm-lb-field adm-hl-lines" rows={1} required maxLength={140} defaultValue={announcement.title} placeholder="What's coming up" onKeyDown={noBreaks} />
                </h2>
                <div className="adm-hl-cta">
                  <span className="utc-news-arrow-button">
                    View details <EventArrow />
                  </span>
                  <LinkField name="announcementHref" label="Announcement link" value={announcement.href} />
                </div>
              </div>

              {/* Recap */}
              <div className="utc-news-tile utc-news-recap" style={{ "--i": 2 } as CSSProperties}>
                <TilePhoto prefix="recapPhoto" photo={recap.photo} fallbackAlt={recap.title} />
                <div className="utc-news-recap-copy">
                  <p className="utc-news-kicker">
                    <input name="recapKicker" aria-label="Recap label" className="adm-lb-field adm-hl-fit" required maxLength={40} defaultValue={recap.kicker} placeholder="Workshop recap" />
                  </p>
                  <h2>
                    <textarea name="recapTitle" aria-label="Recap title" className="adm-lb-field adm-hl-lines" rows={1} required maxLength={140} defaultValue={recap.title} placeholder="Headline" onKeyDown={noBreaks} />
                  </h2>
                  <LinkField name="recapHref" label="Recap link" value={recap.href} />
                </div>
              </div>

              {/* The number */}
              <div className="utc-news-tile utc-news-stat" style={{ "--i": 3 } as CSSProperties}>
                <p className="utc-news-stat-value">
                  <input name="statValue" aria-label="Number" className="adm-lb-field adm-hl-fit" required maxLength={12} defaultValue={stat.value} placeholder="60" />
                </p>
                <p className="utc-news-kicker">
                  <input name="statLabel" aria-label="Number label" className="adm-lb-field" required maxLength={60} defaultValue={stat.label} placeholder="Members in 2025-26" />
                </p>
              </div>

              {/* Meet the board: its faces come from the Teams page. */}
              <div className="utc-news-tile utc-news-board" style={{ "--i": 4 } as CSSProperties}>
                <div>
                  <div className="utc-news-board-top">
                    <h2>
                      <input name="boardTitle" aria-label="Board tile heading" className="adm-lb-field adm-hl-fit" required maxLength={60} defaultValue={board.title} placeholder="Meet the board" />
                    </h2>
                    <EventArrow />
                  </div>
                  <LinkField name="boardHref" label="Board tile link" value={board.href} />
                </div>
                <ul className="utc-news-avatars" aria-label="The core team">
                  {BOARD.members.map((member) => (
                    <li key={member.slug} title={`${member.name}, ${member.role}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- the faces from the Teams cards */}
                      <img src={`/images/teams/core/cards/${member.slug}-v4.avif`} alt={`${member.name}, ${member.role}`} />
                    </li>
                  ))}
                </ul>
              </div>

              {/* Trending: an empty headline is left off the page. */}
              <div className="utc-news-tile utc-news-trending" style={{ "--i": 5 } as CSSProperties}>
                <h2 className="utc-news-trending-title">
                  Trending <span aria-hidden="true">&gt;_</span>
                </h2>
                <ol>
                  {Array.from({ length: TRENDING_SLOTS }, (_, i) => (
                    <li key={i}>
                      <div className="adm-hl-trend">
                        <span className="utc-news-rank" aria-hidden="true">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="adm-hl-trend-text">
                          <textarea
                            name={`trending${i}Title`}
                            aria-label={`Trending ${i + 1}`}
                            className="adm-lb-field adm-hl-lines"
                            rows={1}
                            maxLength={140}
                            defaultValue={trending[i]?.title}
                            placeholder="Headline (empty: left off)"
                            onKeyDown={noBreaks}
                          />
                          <LinkField name={`trending${i}Href`} label={`Trending ${i + 1} link`} value={trending[i]?.href} required={false} />
                        </span>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </div>

        <footer className="adm-gb-lb-foot">
          <p className="adm-hl-note">Turn on “Feature on News page” in a story to fill the big tile from it.</p>
          <div className="adm-lb-message">
            <FormMessage error={state.error} />
          </div>
          <div className="adm-lb-actions">
            <SaveButton label="Done" />
          </div>
        </footer>
      </form>
    </dialog>
  );
}

/** Where a tile leads: a page on this site (/events) or a full address. */
function LinkField({ name, label, value, required = true }: { name: string; label: string; value?: string; required?: boolean }) {
  return (
    <span className="adm-hl-link">
      <Link2 aria-hidden="true" />
      <input name={name} aria-label={label} className="adm-lb-field" required={required} maxLength={1000} defaultValue={value} placeholder="/news/…" />
    </span>
  );
}

/** A tile's photo: click Change photo, or drop an image on the tile, to upload a new one. It keeps its description and focus point. */
function TilePhoto({ prefix, photo, fallbackAlt }: { prefix: string; photo: NewsPhoto; fallbackAlt: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [src, setSrc] = useState(photo.src);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function take(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      setSrc((await uploadImage(file)).src);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "The upload failed.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <>
      <input type="hidden" name={prefix} value={src} />
      <input type="hidden" name={`${prefix}Alt`} value={photo.alt || fallbackAlt} />
      <input type="hidden" name={`${prefix}Position`} value={photo.position ?? ""} />
      {/* eslint-disable-next-line @next/next/no-img-element -- a live preview of any upload */}
      <img className="utc-news-photo adm-hl-photo" src={src} alt="" style={{ objectPosition: photo.position }} />
      <input ref={input} type="file" accept="image/*" className="adm-sr" tabIndex={-1} aria-hidden="true" onChange={(e) => take(e.target.files?.[0])} />
      <div
        className="adm-hl-drop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          take(e.dataTransfer.files[0]);
        }}
      />
      <span className="adm-hl-photo-tools">
        <button type="button" className="adm-hl-photo-btn" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? "Uploading…" : "Change photo"}
        </button>
        {error && <span className="adm-hl-photo-error">{error}</span>}
      </span>
    </>
  );
}
