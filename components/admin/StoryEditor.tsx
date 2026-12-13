"use client";

import { useActionState, useState } from "react";
import { deleteStory, saveStory } from "@/app/admin/(portal)/news/actions";
import { formatNewsDate } from "@/components/news/newsContent";
import type { FormState } from "@/lib/admin/forms";
import type { StoryRecord } from "@/lib/cms/types";
import { ConfirmButton, FormMessage, PublishButtons } from "./FormBits";
import { PhotoFields } from "./PhotoFields";

const CATEGORIES = ["Workshop recap", "Event recap", "Announcement", "Competition", "Series", "Club life"];

export function StoryEditor({ story, body, version, saved, featured }: {
  story?: StoryRecord;
  /** The story's sections as editable text (lib/admin/storyMarkup.ts). */
  body: string;
  version: number;
  saved: boolean;
  /** The story is the one in the News page's big featured tile. */
  featured: boolean;
}) {
  const [state, action] = useActionState<FormState, FormData>(saveStory, {});
  const [title, setTitle] = useState(story?.title ?? "");
  const [kicker, setKicker] = useState(story?.kicker ?? CATEGORIES[0]);
  const [date, setDate] = useState(story?.date ?? "");
  const [readTime, setReadTime] = useState(story?.readTime ?? "");
  const [photo, setPhoto] = useState(story?.photo.src ?? "");

  return (
    <div>
      <div className="adm-head" style={{ marginBottom: 20 }}>
        <h2 className="adm-subtitle">{story ? "Edit story" : "New story"}</h2>
      </div>
      <form action={action} className="adm-form" key={story?.slug ?? "new"}>
        <FormMessage error={state.error} saved={!state.error && saved && "Saved. The website shows the change now."} />
        <input type="hidden" name="original" value={story?.slug ?? ""} />
        <input type="hidden" name="version" value={version} />

        <div className="adm-field">
          <label htmlFor="title" className="adm-required">Title</label>
          <input id="title" name="title" className="adm-input adm-input-title" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="adm-field">
          <label htmlFor="slug">Slug</label>
          <div>
            <input id="slug" name="slug" className="adm-input" defaultValue={story?.slug} placeholder="made-from-the-title" />
            <p className="adm-hint">The story&apos;s address: /news/<strong>slug</strong>.</p>
          </div>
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
        <PhotoFields prefix="photo" label="Cover image" photo={story?.photo} onSrc={setPhoto} />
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
            <textarea id="body" name="body" className="adm-textarea adm-textarea-tall" required defaultValue={body} placeholder={"## Overview\n\nWhat happened, in a paragraph or two.\n\n[photo]\n\n## What's next\n\nAnother section."} />
            <p className="adm-hint">
              Start each section with <code>## Title</code>. Leave a blank line between paragraphs. <code>[photo]</code> places the cover image; put
              terminal commands between <code>```</code> lines.
            </p>
          </div>
        </div>
        <div className="adm-field">
          <label htmlFor="articlePosition">Article photo focus</label>
          <input id="articlePosition" name="articlePosition" className="adm-input" defaultValue={story?.photoPosition} placeholder="Same as the cover" />
        </div>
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

        <div className="adm-actions">
          {story && (
            <span className="adm-actions-start adm-mono" style={{ fontSize: 12, color: "var(--adm-muted)" }}>
              Now {story.status === "draft" ? "a draft" : "published"}
            </span>
          )}
          <PublishButtons />
        </div>
      </form>

      {story && (
        <form action={deleteStory} style={{ marginTop: 28 }}>
          <input type="hidden" name="slug" value={story.slug} />
          <ConfirmButton label="Delete story" confirm={`Delete “${story.title}”? It comes off the website straight away.`} />
        </form>
      )}
    </div>
  );
}
