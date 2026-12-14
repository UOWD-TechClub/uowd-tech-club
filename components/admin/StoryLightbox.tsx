"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { deleteStory, saveStory } from "@/app/admin/(portal)/news/actions";
import { formatNewsDate } from "@/components/news/newsContent";
import { photoMarkup } from "@/lib/admin/storyMarkup";
import type { FormState } from "@/lib/admin/forms";
import type { StoryRecord } from "@/lib/cms/types";
import { FormMessage, PublishButtons } from "./FormBits";
import { PhotoFields } from "./PhotoFields";
import { uploadImage } from "./uploadImage";

const CATEGORIES = ["Workshop recap", "Event recap", "Announcement", "Competition", "Series", "Club life"];

/**
 * A story's editor as a lightbox, like the events and gallery editors. It
 * closes only from its × (back to `closeHref`) or by saving or deleting,
 * which leave the page.
 */
export function StoryLightbox({ story, body, version, featured, closeHref }: {
  story?: StoryRecord;
  /** The story's sections as editable text (lib/admin/storyMarkup.ts). */
  body: string;
  version: number;
  /** The story is the one in the News page's big featured tile. */
  featured: boolean;
  closeHref: string;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, action] = useActionState<FormState, FormData>(saveStory, {});
  const [title, setTitle] = useState(story?.title ?? "");
  const [kicker, setKicker] = useState(story?.kicker ?? CATEGORIES[0]);
  const [date, setDate] = useState(story?.date ?? "");
  const [readTime, setReadTime] = useState(story?.readTime ?? "");
  const [photo, setPhoto] = useState(story?.photo.src ?? "");
  const [bodyText, setBodyText] = useState(body);
  // Where the cursor last was in the body; a photo goes after that line.
  const caret = useRef<number | null>(null);

  const addPhoto = (line: string) =>
    setBodyText((text) => {
      const from = caret.current ?? text.length;
      const breakAt = text.indexOf("\n", from);
      const at = breakAt === -1 ? text.length : breakAt;
      const next = [text.slice(0, at).replace(/\s+$/, ""), line, text.slice(at).replace(/^\s+/, "")].filter(Boolean).join("\n\n");
      caret.current = next.indexOf(line, at) + line.length;
      return next;
    });

  // Not on Esc, nor on a click outside it: closedby="none" tells the browser
  // so; where that is not supported, Esc is cancelled, and if the browser
  // closes it anyway, it opens again.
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
    <dialog ref={dialog} className="adm-lb adm-gb-lb" aria-labelledby="adm-story-lb-heading" onCancel={(e) => e.preventDefault()}>
      <form action={action} className="adm-lb-frame adm-gb-lb-frame">
        <input type="hidden" name="original" value={story?.slug ?? ""} />
        <input type="hidden" name="version" value={version} />
        {/* A story keeps its address (/news/<slug>) and its photos' focus
            points; a new story takes its address from the title. */}
        <input type="hidden" name="slug" value={story?.slug ?? ""} />
        <input type="hidden" name="articlePosition" value={story?.photoPosition ?? ""} />

        <header className="adm-lb-head">
          <h2 id="adm-story-lb-heading" className="adm-lb-heading">
            {story ? "Edit story" : "New story"}
            <span className="adm-title-underscore" aria-hidden="true" />
          </h2>
          <button type="button" className="adm-lb-close" onClick={close} aria-label="Close without saving">
            ×
          </button>
        </header>

        <div className="adm-gb-lb-body adm-form">
          <div className="adm-field">
            <label htmlFor="title" className="adm-required">Title</label>
            <input id="title" name="title" className="adm-input adm-input-title" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="adm-field">
            <label htmlFor="kicker" className="adm-required">Category</label>
            <input id="kicker" name="kicker" className="adm-input" required list="story-categories" value={kicker} onChange={(e) => setKicker(e.target.value)} />
            <datalist id="story-categories">
              {CATEGORIES.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
          </div>
          <div className="adm-field">
            <span className="adm-label adm-required">Date</span>
            <div className="adm-row-fields">
              <input aria-label="Date" name="date" type="date" className="adm-input" required value={date} onChange={(e) => setDate(e.target.value)} />
              <input aria-label="Read time" name="readTime" className="adm-input" placeholder="Read time: worked out" value={readTime} onChange={(e) => setReadTime(e.target.value)} />
            </div>
          </div>
          <div className="adm-field">
            <label htmlFor="author" className="adm-required">Author</label>
            <input id="author" name="author" className="adm-input" required maxLength={80} defaultValue={story?.author ?? "UOWD Tech Club"} />
          </div>
          <PhotoFields prefix="photo" label="Cover image" photo={story?.photo} onSrc={setPhoto} focus={false} alt={title || "Story photo"} />
          <div className="adm-field">
            <label htmlFor="summary" className="adm-required">Summary</label>
            <textarea id="summary" name="summary" className="adm-textarea" style={{ minHeight: 80 }} required maxLength={300} defaultValue={story?.summary} />
          </div>
          <div className="adm-field">
            <label htmlFor="intro" className="adm-required">Introduction</label>
            <textarea id="intro" name="intro" className="adm-textarea" required maxLength={2000} defaultValue={story?.intro} />
          </div>
          <div className="adm-field">
            <label htmlFor="body" className="adm-required">Body</label>
            <div>
              <textarea id="body" name="body" className="adm-textarea adm-textarea-tall" required value={bodyText} onChange={(e) => setBodyText(e.target.value)} onSelect={(e) => (caret.current = e.currentTarget.selectionEnd)} placeholder={"## Overview\n\nWhat happened, in a paragraph or two.\n\n[photo]\n\n## What's next\n\nAnother section."} />
              <p className="adm-hint">
                Start each section with <code>## Title</code>. Leave a blank line between paragraphs. <code>[photo]</code> places the cover image; put
                terminal commands between <code>```</code> lines.
              </p>
            </div>
          </div>
          <StoryPhotoField onAdd={addPhoto} />
          <div className="adm-field">
            <span className="adm-label">Feature on News page</span>
            <label className="adm-toggle">
              <input type="checkbox" name="feature" defaultChecked={featured} />
              <span className="adm-toggle-track" aria-hidden="true" />
              <span>{featured ? "Featured" : "Yes"}</span>
            </label>
          </div>

          <div className="adm-preview" style={{ paddingTop: 18, borderTop: "1px solid var(--adm-line-strong)" }}>
            <span className="adm-label adm-mono" style={{ fontSize: 13 }}>Live preview</span>
            <div className="adm-preview-card" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element -- live preview */}
              {photo ? <img src={photo} alt="" /> : <div style={{ aspectRatio: "16 / 11", background: "var(--adm-wash)" }} />}
              <div>
                <h3>{title || "Story title"}</h3>
                <p className="adm-cell-mono" style={{ margin: "0 0 6px" }}>{kicker}</p>
                <p className="adm-cell-mono" style={{ margin: 0 }}>
                  {date ? formatNewsDate(date) : "Date"} / {readTime || "— min read"}
                </p>
              </div>
            </div>
          </div>
        </div>

        <footer className="adm-gb-lb-foot">
          {story ? <DeleteButton title={story.title} /> : <span />}
          <div className="adm-lb-message">
            <FormMessage error={state.error} />
          </div>
          <div className="adm-lb-actions">
            <PublishButtons publishLabel="Done" />
          </div>
        </footer>
      </form>
    </dialog>
  );
}

/** Deletes the story the editor opened with, after asking. */
function DeleteButton({ title }: { title: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      formAction={deleteStory}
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

/**
 * Adds a photo inside the story: it uploads the image and puts its
 * [photo: …] line in the body where the cursor was, or at the end.
 */
function StoryPhotoField({ onAdd }: { onAdd: (line: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [alt, setAlt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [added, setAdded] = useState<string[]>([]);

  async function take(file: File | undefined) {
    if (!file) return;
    if (!alt.trim()) {
      setError("Describe the photo first: what it shows.");
      if (input.current) input.current.value = "";
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { src } = await uploadImage(file);
      onAdd(photoMarkup(src, alt));
      setAdded((list) => [...list, src]);
      setAlt("");
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "The upload failed.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="adm-field">
      <span className="adm-label">Photo in story</span>
      <div className="adm-story-photo">
        <input
          aria-label="What the photo shows"
          className="adm-input"
          maxLength={200}
          placeholder="Describe the photo, e.g. Members at the lab benches"
          value={alt}
          onChange={(e) => setAlt(e.target.value)}
        />
        <input ref={input} type="file" accept="image/*" className="adm-sr" tabIndex={-1} aria-hidden="true" onChange={(e) => take(e.target.files?.[0])} />
        <button
          type="button"
          className="adm-dropzone adm-story-photo-drop"
          data-over={over || undefined}
          disabled={busy}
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
          {busy ? "Uploading…" : "+ Add photo: drop an image here, or choose one"}
        </button>
        {error && <p className="adm-hint" style={{ color: "var(--adm-red)" }}>{error}</p>}
        {added.length > 0 && (
          <div className="adm-story-photo-added">
            {added.map((src) => (
              // eslint-disable-next-line @next/next/no-img-element -- a preview of the upload
              <img key={src} src={src} alt="" />
            ))}
          </div>
        )}
        <p className="adm-hint">
          The photo goes in the body after the line the cursor is on, as <code>[photo: …]</code>. Move or delete that line to move or remove it.
        </p>
      </div>
    </div>
  );
}
