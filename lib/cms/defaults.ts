// Each editable section's built-in content, gathered from the components' own
// data files into the shape the admin portal stores. Until an admin saves a
// section, the site shows exactly this.

import { EVENTS } from "@/components/events/eventData";
import {
  GALLERY_ITEMS,
  GALLERY_ROWS,
  HACKATHON_FOLDERS,
  WORKSHOP_FOLDERS,
  type GalleryFolder,
  type GalleryItem,
} from "@/components/gallery/galleryContent";
import {
  ANNOUNCEMENT,
  CLUB_STAT,
  FEATURED_STORY,
  MORE_STORIES,
  RECAP_STORY,
  TRENDING,
} from "@/components/news/newsContent";
import { STORY_ARTICLES } from "@/components/news/storyArticles";
import { DEFAULT_BOARD_PEOPLE } from "@/components/teams/teamRoster";
import {
  AI_EXECUTIVES,
  CYBER_EXECUTIVES,
  EVENTS_EXECUTIVES,
  MEDIA_EXECUTIVES,
  OUTREACH_EXECUTIVES,
  PROGRAMMING_EXECUTIVES,
  PROJECT_EXECUTIVE_GROUPS,
} from "@/components/teams/TeamsExecutives";
import { GALLERY_SHARES } from "./gallery";
import type {
  ContentDocs,
  GalleryCategory,
  GalleryDoc,
  GalleryFolderRecord,
  GalleryTileSize,
  NewsDoc,
  TeamsDoc,
} from "./types";

// A fresh copy each time, so nothing that edits a document can reach the
// built-in constants.
const clone = <T>(value: T): T => structuredClone(value);

function folderRecord(folder: GalleryFolder, category: GalleryCategory): GalleryFolderRecord {
  const { photos, ...rest } = folder;
  return {
    ...rest,
    category,
    photos: photos.map(({ file, src, alt, width, height, position }) => ({ file, src, alt, width, height, position })),
  };
}

function sizeOf(share: number): GalleryTileSize {
  const sizes = Object.entries(GALLERY_SHARES) as [GalleryTileSize, number][];
  return sizes.reduce((best, entry) => (Math.abs(entry[1] - share) < Math.abs(best[1] - share) ? entry : best))[0];
}

function defaultGallery(): GalleryDoc {
  const folders = new Map<string, GalleryFolderRecord>();
  for (const folder of WORKSHOP_FOLDERS) folders.set(folder.id, folderRecord(folder, "workshop"));
  for (const folder of HACKATHON_FOLDERS) folders.set(folder.id, folderRecord(folder, "hackathon"));
  const items = Object.values(GALLERY_ITEMS) as GalleryItem[];
  for (const item of items) {
    if (item.kind === "folder" && !folders.has(item.id)) folders.set(item.id, folderRecord(item, "none"));
  }
  return {
    folders: [...folders.values()],
    singles: items.filter((item) => item.kind === "photo"),
    all: GALLERY_ROWS.flatMap((row) => row.map(({ id, share }) => ({ id, size: sizeOf(share) }))),
  };
}

function defaultNews(): NewsDoc {
  return {
    featured: FEATURED_STORY,
    announcement: ANNOUNCEMENT,
    recap: RECAP_STORY,
    stat: CLUB_STAT,
    trending: [...TRENDING],
    stories: MORE_STORIES.map((story) => ({ ...story, ...STORY_ARTICLES[story.slug], status: "published" as const })),
  };
}

function defaultTeams(): TeamsDoc {
  return {
    people: DEFAULT_BOARD_PEOPLE,
    executives: {
      programming: PROGRAMMING_EXECUTIVES,
      ai: AI_EXECUTIVES,
      cyber: CYBER_EXECUTIVES,
      events: EVENTS_EXECUTIVES,
      media: MEDIA_EXECUTIVES,
      outreach: OUTREACH_EXECUTIVES,
    },
    projectGroups: PROJECT_EXECUTIVE_GROUPS,
  };
}

export function defaultContent<K extends keyof ContentDocs>(key: K): ContentDocs[K] {
  const docs = {
    events: () => [...EVENTS],
    news: defaultNews,
    gallery: defaultGallery,
    teams: defaultTeams,
  } satisfies { [P in keyof ContentDocs]: () => ContentDocs[P] };
  return clone(docs[key]()) as ContentDocs[K];
}
