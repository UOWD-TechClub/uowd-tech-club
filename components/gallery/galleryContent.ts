// The Gallery page's photos: loose shots, and event folders that open as a set.
// Events, dates and places come from the club's records (see
// components/about/clubHistory.ts). The photos are the site's own club photos,
// standing in until each event's own shots are added to its folder here.

export type GalleryFilter = "all" | "workshops" | "hackathons";

export type GalleryPhoto = {
  /** The name shown on the tile and in the lightbox, like a camera file. */
  file: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  /** CSS object-position, to keep the subject in frame when a tile crops. */
  position?: string;
  event: string;
  date: string;
  endDate?: string;
  place?: string;
  credit: string;
};

export type GalleryFolder = {
  kind: "folder";
  id: string;
  title: string;
  /** The folder's name in the path, like `odoo-series/`. */
  slug: string;
  date: string;
  endDate?: string;
  place?: string;
  credit: string;
  photos: readonly GalleryPhoto[];
};

export type GallerySingle = { kind: "photo"; id: string; photo: GalleryPhoto };

export type GalleryItem = GallerySingle | GalleryFolder;

export const GALLERY_FILTERS: readonly GalleryFilter[] = ["all", "workshops", "hackathons"];

const MEDIA_TEAM = "Media team";

const SHOTS = {
  hackathon: {
    src: "/images/hero/utc-hero-hackathon.avif",
    alt: "Students at a UOWD Tech Club hackathon gathered around laptops and a monitor of code",
    width: 1672,
    height: 941,
  },
  pitch: {
    src: "/images/hero/utc-hero-pitch.avif",
    alt: "A student team pitches their hackathon project on stage with a laptop and a prototype",
    width: 1536,
    height: 1024,
  },
  workshop: {
    src: "/images/hero/utc-hero-workshop-v2.avif",
    alt: "A student leads a coding workshop in front of a screen of code while members follow on laptops",
    width: 1672,
    height: 941,
  },
  lab: {
    src: "/images/about/utc-about-lab.avif",
    alt: "Members building a small robot car beside a laptop in the lab",
    width: 1536,
    height: 1024,
  },
  community: {
    src: "/images/hero/utc-hero-community.avif",
    alt: "Club members laughing around a table with laptops, coffee and an app wireframe sketch",
    width: 1536,
    height: 1024,
  },
  programming: {
    src: "/images/about/archive/utc-archive-programming-portrait.avif",
    alt: "A member writing code on a laptop while a teammate points at the screen",
    width: 768,
    height: 1152,
  },
  engineering: {
    src: "/images/about/archive/utc-archive-engineering-portrait.avif",
    alt: "Members wiring up an electronics project together",
    width: 768,
    height: 1152,
  },
  ai: {
    src: "/images/about/archive/utc-archive-ai-portrait.avif",
    alt: "Members working through an AI exercise on a laptop",
    width: 768,
    height: 1152,
  },
  cyber: {
    src: "/images/about/archive/utc-archive-cybersecurity-portrait.avif",
    alt: "Students crowd around a laptop during a cybersecurity challenge",
    width: 768,
    height: 1152,
  },
  design: {
    src: "/images/about/archive/utc-archive-design-portrait.avif",
    alt: "Two students study a large screen of interface sketches, one taking notes",
    width: 768,
    height: 1152,
  },
  industry: {
    src: "/images/about/archive/utc-archive-industry-portrait.avif",
    alt: "A student shows a teammate a tablet beside a drone and robot kits",
    width: 768,
    height: 1152,
  },
} as const;

type Shot = keyof typeof SHOTS;
type FolderEvent = Pick<GalleryFolder, "id" | "title" | "slug" | "date" | "endDate" | "place">;

/**
 * An event's folder. Each photo is `[shot, position?]`, numbered IMG_0001 on
 * unless `files` names them. The first four make up the folder's preview.
 */
function folder(
  event: FolderEvent,
  shots: readonly (readonly [Shot, string?])[],
  files?: readonly string[],
): GalleryFolder {
  return {
    kind: "folder",
    credit: MEDIA_TEAM,
    ...event,
    photos: shots.map(([shot, position], i) => ({
      ...SHOTS[shot],
      file: files?.[i] ?? `IMG_${String(i + 1).padStart(4, "0")}.JPG`,
      position,
      event: event.title,
      date: event.date,
      endDate: event.endDate,
      place: event.place,
      credit: MEDIA_TEAM,
    })),
  };
}

const odooSeries = folder(
  { id: "odoo-series", title: "Odoo Workshop Series", slug: "odoo-series", date: "2026-06-01", endDate: "2026-06-08", place: "Online" },
  [
    ["hackathon", "center 42%"],
    ["workshop", "88% 40%"],
    ["pitch", "62% 40%"],
    ["lab", "center 45%"],
    ["community", "40% 40%"],
    ["programming"],
    ["engineering"],
    ["ai"],
  ],
  ["IMG_0001.JPG", "IMG_0004.JPG", "IMG_0006.JPG", "IMG_0007.JPG", "IMG_0011.JPG", "IMG_0018.JPG", "IMG_0019.JPG", "IMG_0023.JPG"],
);

const ai101 = folder({ id: "ai-101", title: "AI 101", slug: "ai-101", date: "2025-11-12" }, [
  ["ai"],
  ["workshop", "center 40%"],
  ["community", "40% 40%"],
  ["programming"],
]);

const iotSeries = folder(
  { id: "iot-series", title: "IoT Series", slug: "iot-series", date: "2025-10-08", endDate: "2025-10-22" },
  [
    ["lab", "center 55%"],
    ["engineering"],
    ["hackathon", "45% 70%"],
    ["lab", "75% 60%"],
  ],
);

const aiInnovators = folder(
  { id: "ai-innovators", title: "AI Innovators Hackathon", slug: "ai-innovators", date: "2026-01-22" },
  [
    ["pitch", "70% 40%"],
    ["hackathon", "center 42%"],
    ["community", "40% 40%"],
    ["pitch", "25% 50%"],
  ],
);

const single = (id: string, photo: GalleryPhoto): GallerySingle => ({ kind: "photo", id, photo });

/** What `all` shows: loose shots mixed with event folders. */
export const GALLERY_ITEMS = {
  "img-0412": single("img-0412", {
    ...SHOTS.hackathon,
    file: "IMG_0412.JPG",
    position: "center 42%",
    event: "Innovation Hackathon",
    date: "2025-11-18",
    credit: MEDIA_TEAM,
  }),
  "img-0427": single("img-0427", {
    ...SHOTS.pitch,
    file: "IMG_0427.JPG",
    position: "70% 40%",
    event: "AI Innovators Hackathon",
    date: "2026-01-22",
    credit: MEDIA_TEAM,
  }),
  "odoo-series": odooSeries,
  "img-0233": single("img-0233", {
    ...SHOTS.workshop,
    file: "IMG_0233.JPG",
    position: "8% 35%",
    event: "Agentic AI Workshop",
    date: "2026-02-11",
    credit: MEDIA_TEAM,
  }),
  "img-0219": single("img-0219", {
    ...SHOTS.cyber,
    file: "IMG_0219.JPG",
    position: "center 55%",
    event: "Web Exploitation Workshop",
    date: "2026-02-09",
    credit: MEDIA_TEAM,
  }),
  "ai-innovators": aiInnovators,
  "img-0151": single("img-0151", {
    ...SHOTS.design,
    file: "IMG_0151.JPG",
    position: "center 55%",
    event: "Code & Connect: Figma",
    date: "2025-02-25",
    credit: MEDIA_TEAM,
  }),
  "img-0166": single("img-0166", {
    ...SHOTS.lab,
    file: "IMG_0166.JPG",
    position: "center 45%",
    event: "Swarm Robot ROS2 Workshop",
    date: "2025-03-06",
    credit: MEDIA_TEAM,
  }),
  "iot-series": iotSeries,
  "img-0247": single("img-0247", {
    ...SHOTS.community,
    file: "IMG_0247.JPG",
    position: "40% 40%",
    event: "Among Us IRL",
    date: "2026-02-12",
    credit: MEDIA_TEAM,
  }),
  "img-0302": single("img-0302", {
    ...SHOTS.industry,
    file: "IMG_0302.JPG",
    position: "center 35%",
    event: "GITEX 2025 Trip",
    date: "2025-10-15",
    credit: MEDIA_TEAM,
  }),
  "ai-101": ai101,
} satisfies Record<string, GalleryItem>;

export type GalleryItemId = keyof typeof GALLERY_ITEMS;

type RowTile = { id: GalleryItemId; share: number };

// Three tiles a row: a wide photo, a narrow one and a folder.
export const GALLERY_TILE_SHARES = { wide: 0.4313, narrow: 0.2857, folder: 0.283 } as const;
const { wide: WIDE, narrow: NARROW, folder: FOLDER } = GALLERY_TILE_SHARES;

/** The `all` rows. `share` is each tile's part of the row's width. */
export const GALLERY_ROWS: readonly (readonly RowTile[])[] = [
  [
    { id: "img-0412", share: WIDE },
    { id: "img-0427", share: NARROW },
    { id: "odoo-series", share: FOLDER },
  ],
  [
    { id: "ai-innovators", share: FOLDER },
    { id: "img-0233", share: WIDE },
    { id: "img-0219", share: NARROW },
  ],
  [
    { id: "img-0151", share: NARROW },
    { id: "iot-series", share: FOLDER },
    { id: "img-0166", share: WIDE },
  ],
  [
    { id: "img-0247", share: WIDE },
    { id: "img-0302", share: NARROW },
    { id: "ai-101", share: FOLDER },
  ],
];

/** `workshops`: a folder per workshop, newest first. */
export const WORKSHOP_FOLDERS: readonly GalleryFolder[] = [
  odooSeries,
  ai101,
  folder({ id: "git-github", title: "Git & GitHub Workshop", slug: "git-github", date: "2025-11-09" }, [
    ["workshop", "8% 35%"],
    ["programming"],
    ["workshop", "88% 40%"],
    ["hackathon", "center 42%"],
  ]),
  iotSeries,
  folder({ id: "vibe-coding", title: "Vibe Coding", slug: "vibe-coding", date: "2025-10-08" }, [
    ["community", "center 45%"],
    ["ai"],
    ["workshop", "center 40%"],
    ["community", "20% 50%"],
  ]),
  folder({ id: "python-for-everyone", title: "Python for Everyone", slug: "python-for-everyone", date: "2025-10-06" }, [
    ["programming"],
    ["workshop", "60% 45%"],
    ["lab", "30% 45%"],
    ["ai"],
  ]),
];

/** `hackathons`: a folder per hackathon, newest first. */
export const HACKATHON_FOLDERS: readonly GalleryFolder[] = [
  aiInnovators,
  folder({ id: "innovation-hackathon", title: "Innovation Hackathon", slug: "innovation-hackathon", date: "2025-11-18" }, [
    ["hackathon", "center 42%"],
    ["pitch", "62% 40%"],
    ["lab", "center 45%"],
    ["workshop", "88% 40%"],
  ]),
  folder({ id: "ai-challenge", title: "The AI Challenge", slug: "ai-challenge", date: "2025-02-21" }, [
    ["community", "40% 40%"],
    ["pitch", "50% 40%"],
    ["hackathon", "70% 45%"],
    ["ai"],
  ]),
];

const dayMonthYear = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Dubai",
});

const toDate = (date: string) => new Date(`${date}T12:00:00+04:00`);

/** `09 NOV 2025`, or `01–08 JUN 2026` for a run of days in one month. */
export function formatGalleryDate(date: string, endDate?: string) {
  const start = dayMonthYear.format(toDate(date)).toUpperCase();
  if (!endDate) return start;
  const end = dayMonthYear.format(toDate(endDate)).toUpperCase();
  if (start.slice(2) === end.slice(2)) return `${start.slice(0, 2)}–${end}`;
  return `${start} – ${end}`;
}
