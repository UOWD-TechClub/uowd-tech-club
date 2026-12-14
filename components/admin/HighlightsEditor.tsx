"use client";

import { useActionState } from "react";
import { saveHighlights } from "@/app/admin/(portal)/news/actions";
import type { FormState } from "@/lib/admin/forms";
import type { NewsDoc } from "@/lib/cms/types";
import { FormMessage, SaveButton } from "./FormBits";
import { PhotoFields } from "./PhotoFields";

function Field({ name, label, value, type = "text", required = true, hint }: { name: string; label: string; value?: string; type?: string; required?: boolean; hint?: string }) {
  return (
    <div className="adm-field">
      <label htmlFor={name} className={required ? "adm-required" : undefined}>{label}</label>
      <div>
        <input id={name} name={name} type={type} className="adm-input" required={required} defaultValue={value} />
        {hint && <p className="adm-hint">{hint}</p>}
      </div>
    </div>
  );
}

/** The tiles at the top of the News page that are not stories of their own. */
export function HighlightsEditor({ news, version, saved }: { news: NewsDoc; version: number; saved: boolean }) {
  const [state, action] = useActionState<FormState, FormData>(saveHighlights, {});
  const { featured, announcement, recap, stat, trending } = news;
  const link = "A page on this site, like /events, or a full https:// address.";
  return (
    <form action={action} className="adm-form" style={{ maxWidth: 880 }}>
      <FormMessage error={state.error} saved={!state.error && saved && "Saved. Press Publish to put it on the website."} />
      <input type="hidden" name="version" value={version} />

      <h2 className="adm-section-title">Featured story <span className="adm-note" style={{ textTransform: "none", letterSpacing: 0, fontFamily: "var(--font-body)", fontWeight: 400 }}>Tip: turn on “Feature on News page” in a story to fill this in from it.</span></h2>
      <Field name="featuredTag" label="Label" value={featured.tag} />
      <Field name="featuredKicker" label="Category" value={featured.kicker} />
      <Field name="featuredTitle" label="Title" value={featured.title} />
      <Field name="featuredSummary" label="Summary" value={featured.summary} />
      <div className="adm-field">
        <span className="adm-label adm-required">Date</span>
        <div className="adm-row-fields">
          <input aria-label="Featured date" name="featuredDate" type="date" className="adm-input" required defaultValue={featured.date} />
          <input aria-label="Featured read time" name="featuredReadTime" className="adm-input" required defaultValue={featured.readTime} />
        </div>
      </div>
      <Field name="featuredHref" label="Links to" value={featured.href} hint={link} />
      <PhotoFields prefix="featuredPhoto" label="Photo" photo={featured.photo} />

      <h2 className="adm-section-title adm-section">Announcement</h2>
      <Field name="announcementKicker" label="Label" value={announcement.kicker} />
      <Field name="announcementTitle" label="Text" value={announcement.title} />
      <Field name="announcementDate" label="Date" type="date" value={announcement.date} />
      <Field name="announcementHref" label="Links to" value={announcement.href} hint={link} />

      <h2 className="adm-section-title adm-section">Recap tile</h2>
      <Field name="recapKicker" label="Label" value={recap.kicker} />
      <Field name="recapTitle" label="Title" value={recap.title} />
      <Field name="recapHref" label="Links to" value={recap.href} hint={link} />
      <PhotoFields prefix="recapPhoto" label="Photo" photo={recap.photo} />

      <h2 className="adm-section-title adm-section">The number</h2>
      <Field name="statValue" label="Number" value={stat.value} />
      <Field name="statLabel" label="Label" value={stat.label} />

      <h2 className="adm-section-title adm-section">Trending</h2>
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="adm-field">
          <span className="adm-label">{String(i + 1).padStart(2, "0")}</span>
          <div className="adm-row-fields" style={{ gridTemplateColumns: "minmax(0, 2fr) minmax(0, 1fr)" }}>
            <input aria-label={`Trending ${i + 1} title`} name={`trending${i}Title`} className="adm-input" defaultValue={trending[i]?.title} placeholder="Headline (leave empty to skip)" />
            <input aria-label={`Trending ${i + 1} link`} name={`trending${i}Href`} className="adm-input" defaultValue={trending[i]?.href} placeholder="/news/…" />
          </div>
        </div>
      ))}

      <div className="adm-actions">
        <SaveButton label="Save highlights" />
      </div>
    </form>
  );
}
