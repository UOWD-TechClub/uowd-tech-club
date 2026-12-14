"use server";

import { FormError, slugify, type FormState } from "@/lib/admin/forms";
import { requireRole } from "@/lib/auth/session";
import { logActivity } from "@/lib/cms/activity";
import { ContentConflictError, publishStaged, readStaged, writeStaged } from "@/lib/cms/content";
import type { GalleryCategory, GalleryDoc, GalleryFolderRecord, GallerySingleRecord, GalleryTileSize } from "@/lib/cms/types";

// The gallery is edited as a whole in the browser and saved in one go, so
// everything sent is checked here before it is stored.

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const IMAGE = /^\/(images|media)\/[\w./-]+$/;
const POSITION = /^((\d{1,3}%|left|right|center|top|bottom)\s*){1,2}$/;
const CATEGORIES: readonly GalleryCategory[] = ["workshop", "hackathon", "none"];
const SIZES: readonly GalleryTileSize[] = ["wide", "narrow", "folder"];

type Loose = Record<string, unknown>;

function str(value: unknown, label: string, { required = true, max = 200 } = {}): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (required && !text) throw new FormError(`${label} is missing.`);
  if (text.length > max) throw new FormError(`${label} is too long.`);
  return text;
}

function dateOf(value: unknown, label: string, required = true): string {
  const text = str(value, label, { required, max: 10 });
  if (text && !DATE.test(text)) throw new FormError(`${label} must be a date.`);
  return text;
}

function imageOf(value: unknown, label: string) {
  const src = str(value, label, { max: 300 });
  if (!IMAGE.test(src) || src.includes("..")) throw new FormError(`${label} is not a valid image.`);
  return src;
}

function positionOf(value: unknown, label: string): string | undefined {
  const text = str(value, label, { required: false, max: 30 });
  if (!text) return undefined;
  if (!POSITION.test(text)) throw new FormError(`${label}: "${text}" should look like "center 40%".`);
  return text;
}

function size(value: unknown, label: string): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 1 || n > 20000) throw new FormError(`${label} has no size. Upload it again.`);
  return Math.round(n);
}

/** `fallbackAlt` describes a photo that has no description of its own. */
function photoOf(raw: Loose, where: string, fallbackAlt?: string) {
  const file = str(raw.file, `A photo's file name in ${where}`, { max: 60 });
  const label = `${file} in ${where}`;
  const position = positionOf(raw.position, `${label} focus point`);
  return {
    file,
    src: imageOf(raw.src, label),
    alt: str(raw.alt, `${label} description`, { max: 300, required: !fallbackAlt }) || fallbackAlt!,
    width: size(raw.width, label),
    height: size(raw.height, label),
    ...(position ? { position } : {}),
  };
}

function folderOf(raw: Loose): GalleryFolderRecord {
  const title = str(raw.title, "A folder's title", { max: 80 });
  const id = slugify(str(raw.id, `${title}'s slug`, { max: 80 }));
  if (!id) throw new FormError(`${title} needs a slug.`);
  const category = raw.category as GalleryCategory;
  if (!CATEGORIES.includes(category)) throw new FormError(`Choose where ${title} is listed.`);
  const photos = Array.isArray(raw.photos) ? raw.photos.map((photo) => photoOf(photo as Loose, title, `A photo from ${title}`)) : [];
  if (!photos.length) throw new FormError(`${title} has no photos.`);
  const endDate = dateOf(raw.endDate, `${title}'s end date`, false);
  const place = str(raw.place, `${title}'s place`, { required: false, max: 80 });
  return {
    kind: "folder",
    id,
    slug: id,
    title,
    date: dateOf(raw.date, `${title}'s date`),
    ...(endDate ? { endDate } : {}),
    ...(place ? { place } : {}),
    credit: str(raw.credit, `${title}'s credit`, { max: 80 }),
    category,
    photos,
  };
}

function singleOf(raw: Loose): GallerySingleRecord {
  const id = str(raw.id, "A photo's id", { max: 80 });
  if (!/^[\w-]+$/.test(id)) throw new FormError("A photo has a bad id.");
  const photo = (raw.photo ?? {}) as Loose;
  const event = str(photo.event, "A loose photo's event", { max: 80 });
  const endDate = dateOf(photo.endDate, `${event}'s end date`, false);
  const place = str(photo.place, `${event}'s place`, { required: false, max: 80 });
  return {
    kind: "photo",
    id,
    photo: {
      ...photoOf(photo, event, `A photo from ${event}`),
      event,
      date: dateOf(photo.date, `${event}'s date`),
      ...(endDate ? { endDate } : {}),
      ...(place ? { place } : {}),
      credit: str(photo.credit, `${event}'s credit`, { max: 80 }),
    },
  };
}

function galleryOf(json: string): GalleryDoc {
  let raw: Loose;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new FormError("The gallery could not be read. Reload the page and try again.");
  }
  const folders = (Array.isArray(raw.folders) ? raw.folders : []).map((folder) => folderOf(folder as Loose));
  const singles = (Array.isArray(raw.singles) ? raw.singles : []).map((single) => singleOf(single as Loose));
  const ids = new Set<string>();
  for (const { id, title } of [...folders, ...singles.map((single) => ({ id: single.id, title: single.photo.event }))]) {
    if (ids.has(id)) throw new FormError(`Two items use the slug "${id}" (${title}). Change one.`);
    ids.add(id);
  }
  const all = (Array.isArray(raw.all) ? raw.all : []).map((tile) => {
    const { id, size: tileSize } = tile as Loose;
    if (typeof id !== "string" || !ids.has(id)) throw new FormError("The All view lists something that no longer exists.");
    if (!SIZES.includes(tileSize as GalleryTileSize)) throw new FormError("A tile in the All view has no size.");
    return { id, size: tileSize as GalleryTileSize };
  });
  return { folders, singles, all };
}

export type GallerySaveState = FormState & {
  /** The admin copy's version after this save, which the next one must name. */
  saved?: number;
  /** The admin copy differs from what the website shows. */
  unpublished?: boolean;
  published?: boolean;
};

/**
 * Done (intent "save") saves the board into the gallery's admin copy; the
 * website does not change. The page's Publish (intent "publish") saves the
 * board too if it has unsaved changes, then puts the admin copy on the website.
 */
export async function saveGallery(_previous: GallerySaveState, form: FormData): Promise<GallerySaveState> {
  const admin = await requireRole("gallery");
  const publish = form.get("intent") === "publish";
  // The version the board saved, so a publish that fails after the save still
  // hands the editor the version its next save must name.
  let saved: number | undefined;
  try {
    if (form.get("changed") === "1") {
      const doc = galleryOf(String(form.get("gallery") ?? ""));
      saved = await writeStaged("gallery", doc, Number(form.get("version")) || 0, admin.email);
      await logActivity(admin.name, "updated", "the gallery");
    }
    if (publish && (await publishStaged("gallery", admin.email))) {
      await logActivity(admin.name, "published", "the gallery");
    }
    const after = await readStaged("gallery");
    return { saved: after.version, unpublished: after.pending, published: publish };
  } catch (error) {
    if (!(error instanceof FormError || error instanceof ContentConflictError)) throw error;
    const message = saved && publish ? "Saved, but someone else changed the live gallery. Reload, then publish again." : error.message;
    return saved ? { error: message, saved, unpublished: true } : { error: message };
  }
}
