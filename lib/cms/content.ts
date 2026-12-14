import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { getDb, tryGetDb } from "./db";
import { defaultContent } from "./defaults";
import { galleryView, type GalleryView } from "./gallery";
import type { ContentDocs, ContentKey, EventsDoc, NewsDoc, StoryRecord, TeamsDoc } from "./types";

// Editable content: one JSON document per section in D1's `content` table. A
// section nobody has saved yet reads as its built-in content, so the site
// looks the same with an empty (or missing) database.

export type StoredContent<K extends ContentKey> = {
  doc: ContentDocs[K];
  /** 0 while the section is still its built-in content. */
  version: number;
  updatedAt: number | null;
  updatedBy: string | null;
};

type ContentRow = { value: string; version: number; updated_at: number; updated_by: string | null };

async function readRow<K extends ContentKey>(key: K, required: boolean): Promise<StoredContent<K>> {
  const fallback: StoredContent<K> = { doc: defaultContent(key), version: 0, updatedAt: null, updatedBy: null };
  const db = required ? await getDb() : await tryGetDb();
  if (!db) return fallback;
  try {
    const row = await db
      .prepare("SELECT value, version, updated_at, updated_by FROM content WHERE key = ?")
      .bind(key)
      .first<ContentRow>();
    if (!row) return fallback;
    return {
      doc: JSON.parse(row.value) as ContentDocs[K],
      version: row.version,
      updatedAt: row.updated_at,
      updatedBy: row.updated_by,
    };
  } catch (error) {
    if (required) throw error;
    // A public page must not fail because the database is unreachable or not
    // migrated yet: it shows the built-in content instead.
    console.error(`[content] could not read "${key}", showing built-in content`, error);
    return fallback;
  }
}

// Public pages read at request time, so an admin's change shows on the next
// visit. `cache` shares one read between everything a single request renders.
const readPublic = cache(async <K extends ContentKey>(key: K) => {
  await connection();
  return (await readRow(key, false)).doc;
});

/** A section's stored content, with its version, for the admin portal. */
export async function readForAdmin<K extends ContentKey>(key: K): Promise<StoredContent<K>> {
  return readRow(key, true);
}

export class ContentConflictError extends Error {
  constructor() {
    super("Someone else saved this section while you were editing. Reload to see their changes, then try again.");
    this.name = "ContentConflictError";
  }
}

/**
 * Saves a section. `baseVersion` is the version the editor started from: if
 * another admin has saved since, nothing is written and ContentConflictError
 * is thrown, so one admin cannot silently undo another's work.
 */
export async function writeContent<K extends ContentKey>(
  key: K,
  doc: ContentDocs[K],
  baseVersion: number,
  admin: string,
): Promise<number> {
  return writeRow(key, doc, baseVersion, admin);
}

async function writeRow(key: string, doc: unknown, baseVersion: number, admin: string): Promise<number> {
  const db = await getDb();
  const now = Date.now();
  const value = JSON.stringify(doc);
  if (baseVersion === 0) {
    const result = await db
      .prepare(
        "INSERT INTO content (key, value, version, updated_at, updated_by) VALUES (?, ?, 1, ?, ?) ON CONFLICT(key) DO NOTHING",
      )
      .bind(key, value, now, admin)
      .run();
    if (!result.meta.changes) throw new ContentConflictError();
    return 1;
  }
  const result = await db
    .prepare("UPDATE content SET value = ?, version = version + 1, updated_at = ?, updated_by = ? WHERE key = ? AND version = ?")
    .bind(value, now, admin, key, baseVersion)
    .run();
  if (!result.meta.changes) throw new ContentConflictError();
  return baseVersion + 1;
}

// --- Staged changes ---------------------------------------------------------
// A section can keep an admin-only working copy beside the live one, in the
// same table under "<key>:staged". Admins save into it; the website keeps
// showing the live copy until an admin publishes, which copies the working
// copy over. The working copy stays afterwards (equal to the live one), so its
// version keeps counting up and a stale editor still gets a conflict.

const stagedKey = (key: ContentKey) => `${key}:staged`;

export type StagedContent<K extends ContentKey> = StoredContent<K> & {
  /** The live copy's version, which publishing must name. */
  liveVersion: number;
  /** The working copy differs from what the website shows. */
  pending: boolean;
};

/** A section's working copy, or its live copy while it has none. `version` is the working copy's (0 if none). */
export async function readStaged<K extends ContentKey>(key: K): Promise<StagedContent<K>> {
  const live = await readRow(key, true);
  const db = await getDb();
  const row = await db
    .prepare("SELECT value, version, updated_at, updated_by FROM content WHERE key = ?")
    .bind(stagedKey(key))
    .first<ContentRow>();
  if (!row) return { ...live, version: 0, liveVersion: live.version, pending: false };
  const doc = JSON.parse(row.value) as ContentDocs[K];
  return {
    doc,
    version: row.version,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
    liveVersion: live.version,
    pending: JSON.stringify(doc) !== JSON.stringify(live.doc),
  };
}

/** Saves into a section's working copy only; the website does not change. */
export async function writeStaged<K extends ContentKey>(key: K, doc: ContentDocs[K], baseVersion: number, admin: string): Promise<number> {
  return writeRow(stagedKey(key), doc, baseVersion, admin);
}

/** Puts a section's working copy on the website. Returns whether anything changed. */
export async function publishStaged<K extends ContentKey>(key: K, admin: string): Promise<boolean> {
  const staged = await readStaged(key);
  if (!staged.pending) return false;
  await writeContent(key, staged.doc, staged.liveVersion, admin);
  return true;
}

// --- What the public pages read --------------------------------------------

const isPublished = (item: { status?: string }) => item.status !== "draft";

/** Published events, in the order the admin set. */
export async function getEvents(): Promise<EventsDoc> {
  return (await readPublic("events")).filter(isPublished);
}

export async function getEvent(slug: string) {
  return (await getEvents()).find((event) => event.slug === slug);
}

/** The News page, with only published stories. */
export async function getNews(): Promise<NewsDoc> {
  const news = await readPublic("news");
  return { ...news, stories: news.stories.filter(isPublished) };
}

export async function getStory(slug: string): Promise<{ story: StoryRecord; index: number; stories: StoryRecord[] } | null> {
  const { stories } = await getNews();
  const index = stories.findIndex((story) => story.slug === slug);
  return index === -1 ? null : { story: stories[index], index, stories };
}

export async function getGallery(): Promise<GalleryView> {
  return galleryView(await readPublic("gallery"));
}

export async function getTeams(): Promise<TeamsDoc> {
  return readPublic("teams");
}
