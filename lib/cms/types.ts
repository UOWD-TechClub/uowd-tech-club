// The shapes of the editable sections of the site, as stored in D1 (one JSON
// document per section) and edited in the admin portal. Each section's
// built-in content, in the components' own data files, is its default.

import type { ClubEvent } from "@/components/events/eventData";
import type { GalleryFolder, GalleryPhoto, GallerySingle } from "@/components/gallery/galleryContent";
import type { NewsPhoto, NewsStory } from "@/components/news/newsContent";
import type { StoryArticle } from "@/components/news/storyArticles";

export type ContentStatus = "published" | "draft";

// --- Events ---------------------------------------------------------------

export type EventsDoc = ClubEvent[];

// --- News -----------------------------------------------------------------

/** A "More stories" card and the article it opens. */
export type StoryRecord = NewsStory & StoryArticle & { status?: ContentStatus };

export type NewsDoc = {
  featured: {
    tag: string;
    kicker: string;
    title: string;
    summary: string;
    date: string;
    readTime: string;
    href: string;
    photo: NewsPhoto;
  };
  announcement: { kicker: string; title: string; date: string; href: string };
  recap: { kicker: string; title: string; href: string; photo: NewsPhoto };
  stat: { value: string; label: string };
  /** The Meet the board tile's heading and link; the built-in ones while unset. Its faces come from the Teams page. */
  board?: { title: string; href: string };
  trending: { title: string; href: string }[];
  stories: StoryRecord[];
};

// --- Gallery --------------------------------------------------------------

export type GalleryCategory = "workshop" | "hackathon" | "none";

/** A folder: an event's set of photos. Its photos take their event, dates, place and credit from it. */
export type GalleryFolderRecord = Omit<GalleryFolder, "photos"> & {
  category: GalleryCategory;
  photos: Pick<GalleryPhoto, "file" | "src" | "alt" | "width" | "height" | "position">[];
};

export type GallerySingleRecord = GallerySingle;

/** How wide a tile is in the `all` view's rows of three. Folders are always "folder". */
export type GalleryTileSize = "wide" | "narrow" | "folder";

export type GalleryDoc = {
  folders: GalleryFolderRecord[];
  singles: GallerySingleRecord[];
  /** The `all` view, in order: three tiles to a row. */
  all: { id: string; size: GalleryTileSize }[];
};

// --- Teams ----------------------------------------------------------------

/** A member pinned on one of the team boards. Their card art carries their photo. */
/**
 * A board member's own card art, drawn in the admin portal on their original
 * card (components/admin/teamCard.ts): light and dark, each the size of the
 * original, and the name and role written on them.
 */
export type TeamCard = { light: string; dark: string; name: string; role: string };

export type BoardPerson = { name: string; role: string; note: string; card?: TeamCard };

export type Executive = { name: string; role: string };

export const EXECUTIVE_TEAMS = ["programming", "ai", "cyber", "events", "media", "outreach"] as const;
export type ExecutiveTeam = (typeof EXECUTIVE_TEAMS)[number];

export type TeamsDoc = {
  /** Keyed `<board>:<slug>`, e.g. `core:rohan`. */
  people: Record<string, BoardPerson>;
  executives: Record<ExecutiveTeam, Executive[]>;
  projectGroups: { lead: string; executives: Executive[] }[];
};

// --- All sections ---------------------------------------------------------

export type ContentDocs = {
  events: EventsDoc;
  news: NewsDoc;
  gallery: GalleryDoc;
  teams: TeamsDoc;
};

export type ContentKey = keyof ContentDocs;

export const CONTENT_KEYS: readonly ContentKey[] = ["events", "news", "gallery", "teams"];
