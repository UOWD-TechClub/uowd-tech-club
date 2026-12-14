"use server";

import { redirect } from "next/navigation";
import { storyHref, TRENDING_SLOTS } from "@/components/news/newsContent";
import { date, FormError, image, link, position, slug, status, text, version, type FormState } from "@/lib/admin/forms";
import { markupToSections, readTimeFor } from "@/lib/admin/storyMarkup";
import { requireRole } from "@/lib/auth/session";
import { logActivity } from "@/lib/cms/activity";
import { ContentConflictError, publishStaged, readStaged, writeStaged } from "@/lib/cms/content";
import type { NewsDoc, StoryRecord } from "@/lib/cms/types";

function failure(error: unknown): FormState {
  if (error instanceof FormError || error instanceof ContentConflictError) return { error: error.message };
  throw error;
}

function readPhoto(form: FormData, prefix: string, label: string) {
  const focus = position(form, `${prefix}Position`);
  return {
    src: image(form, prefix, { required: true, label }),
    alt: text(form, `${prefix}Alt`, { required: true, label: `${label} description`, max: 200 }),
    ...(focus ? { position: focus } : {}),
  };
}

function readStory(form: FormData): StoryRecord {
  const title = text(form, "title", { required: true, label: "Title", max: 120 });
  const intro = text(form, "intro", { required: true, label: "Introduction", max: 2000 });
  const sections = markupToSections(text(form, "body", { required: true, label: "Body", max: 40000 }));
  const story: StoryRecord = {
    slug: slug(form, "slug", title),
    kicker: text(form, "kicker", { required: true, label: "Category", max: 40 }),
    title,
    summary: text(form, "summary", { required: true, label: "Summary", max: 300 }),
    date: date(form, "date", { label: "Date" }),
    readTime: text(form, "readTime", { label: "Read time", max: 20 }) || readTimeFor(intro, sections),
    photo: readPhoto(form, "photo", "Cover photo"),
    author: text(form, "author", { required: true, label: "Author", max: 80 }),
    intro,
    sections,
    status: status(form),
  };
  const articlePosition = position(form, "articlePosition");
  if (articlePosition) story.photoPosition = articlePosition;
  return story;
}

export async function saveStory(_previous: FormState, form: FormData): Promise<FormState> {
  const admin = await requireRole("news");
  const original = String(form.get("original") ?? "");
  let saved: StoryRecord;
  try {
    const story = readStory(form);
    // Done and Save draft save into the admin copy; the page's Publish puts
    // it on the website.
    const { doc } = await readStaged("news");
    if (doc.stories.some((other) => other.slug === story.slug && other.slug !== original)) {
      throw new FormError(`Another story already uses the link /news/${story.slug}. Change the slug.`);
    }
    if (original && !doc.stories.some((other) => other.slug === original)) {
      throw new FormError("This story was deleted by someone else. Reload the page.");
    }
    // Newest first, as the News page lists them.
    const stories = (original ? doc.stories.map((other) => (other.slug === original ? story : other)) : [story, ...doc.stories]).sort(
      (a, b) => b.date.localeCompare(a.date),
    );
    const next: NewsDoc = { ...doc, stories };
    // "Feature on the News page" puts this story in the big tile at the top.
    if (form.get("feature") === "on") {
      if (story.status === "draft") throw new FormError("Publish the story before featuring it.");
      next.featured = {
        tag: doc.featured.tag || "Featured",
        kicker: story.kicker,
        title: story.title,
        summary: story.summary,
        date: story.date,
        readTime: story.readTime,
        href: storyHref(story.slug),
        photo: story.photo,
      };
    } else if (original && doc.featured.href === storyHref(original) && original !== story.slug) {
      // The featured tile linked to this story's old address.
      next.featured = { ...doc.featured, href: storyHref(story.slug) };
    }
    await writeStaged("news", next, version(form), admin.email);
    await logActivity(admin.name, original ? (story.status === "draft" ? "saved draft" : "updated") : "wrote", `story “${story.title}”`);
    saved = story;
  } catch (error) {
    return failure(error);
  }
  // The lightbox closes, and the list says it was saved.
  redirect(`/admin/news?saved=${encodeURIComponent(saved.slug)}`);
}

export async function deleteStory(form: FormData) {
  const admin = await requireRole("news");
  // The story's address before any edit in the open editor.
  const target = String(form.get("original") ?? "");
  const { doc, version: current } = await readStaged("news");
  const story = doc.stories.find((item) => item.slug === target);
  if (story) {
    await writeStaged("news", { ...doc, stories: doc.stories.filter((item) => item.slug !== target) }, current, admin.email);
    await logActivity(admin.name, "deleted", `story “${story.title}”`);
  }
  redirect("/admin/news?deleted=1");
}

/** The News page's top tiles: featured story, announcement, recap, the members number and "trending". */
export async function saveHighlights(_previous: FormState, form: FormData): Promise<FormState> {
  const admin = await requireRole("news");
  try {
    const { doc } = await readStaged("news");
    const recapPhoto = readPhoto(form, "recapPhoto", "Recap photo");
    const next: NewsDoc = {
      ...doc,
      featured: {
        tag: text(form, "featuredTag", { required: true, label: "Featured label", max: 24 }),
        kicker: text(form, "featuredKicker", { required: true, label: "Featured category", max: 40 }),
        title: text(form, "featuredTitle", { required: true, label: "Featured title", max: 140 }),
        summary: text(form, "featuredSummary", { required: true, label: "Featured summary", max: 300 }),
        date: date(form, "featuredDate", { label: "Featured date" }),
        readTime: text(form, "featuredReadTime", { required: true, label: "Featured read time", max: 20 }),
        href: link(form, "featuredHref", { required: true, label: "Featured link" }),
        photo: readPhoto(form, "featuredPhoto", "Featured photo"),
      },
      announcement: {
        kicker: text(form, "announcementKicker", { required: true, label: "Announcement label", max: 40 }),
        title: text(form, "announcementTitle", { required: true, label: "Announcement", max: 140 }),
        date: date(form, "announcementDate", { label: "Announcement date" }),
        href: link(form, "announcementHref", { required: true, label: "Announcement link" }),
      },
      recap: {
        kicker: text(form, "recapKicker", { required: true, label: "Recap label", max: 40 }),
        title: text(form, "recapTitle", { required: true, label: "Recap title", max: 140 }),
        href: link(form, "recapHref", { required: true, label: "Recap link" }),
        photo: recapPhoto,
      },
      stat: {
        value: text(form, "statValue", { required: true, label: "Number", max: 12 }),
        label: text(form, "statLabel", { required: true, label: "Number label", max: 60 }),
      },
      board: {
        title: text(form, "boardTitle", { required: true, label: "Board tile heading", max: 60 }),
        href: link(form, "boardHref", { required: true, label: "Board tile link" }),
      },
      trending: Array.from({ length: TRENDING_SLOTS }, (_, i) => i)
        .map((i) => ({
          title: text(form, `trending${i}Title`, { label: `Trending ${i + 1}`, max: 140 }),
          href: link(form, `trending${i}Href`, { label: `Trending ${i + 1} link` }),
        }))
        .filter((item) => item.title)
        .map((item) => {
          if (!item.href) throw new FormError(`Give “${item.title}” a link.`);
          return item;
        }),
    };
    await writeStaged("news", next, version(form), admin.email);
    await logActivity(admin.name, "updated", "the News page highlights");
  } catch (error) {
    return failure(error);
  }
  // The lightbox closes, and the list says the highlights were saved.
  redirect("/admin/news?highlights=saved");
}

/** The news page's Publish: the admin copy of the news goes on the website. */
export async function publishNews() {
  const admin = await requireRole("news");
  let changed = false;
  try {
    changed = await publishStaged("news", admin.email);
  } catch (error) {
    if (!(error instanceof ContentConflictError)) throw error;
    redirect("/admin/news?conflict=1");
  }
  if (changed) await logActivity(admin.name, "published", "the news");
  redirect(changed ? "/admin/news?published=1" : "/admin/news");
}
