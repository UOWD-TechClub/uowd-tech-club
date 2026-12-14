// Stories shown in the News hero. Each one is drawn from the club's own history
// and event lineup (see components/about/clubHistory.ts and
// components/events/eventData.ts) and links to the page that covers it, until
// stories have pages of their own.

export type NewsPhoto = {
  src: string;
  alt: string;
  /** CSS object-position, to keep the subject in frame when the tile crops. */
  position?: string;
};

export const FEATURED_STORY = {
  tag: "Featured",
  kicker: "Hackathon",
  title: "Five hours, one brief: inside the AI Innovators Hackathon",
  summary: "Teams pitched AI-powered ideas to a panel of professors and UOWD Alumni, in collaboration with Kitty’s Café.",
  date: "2026-01-22",
  readTime: "5 min read",
  href: "/about#club-history",
  photo: {
    src: "/images/hero/utc-hero-pitch.avif",
    alt: "A student team pitches their hackathon project on stage with a laptop and a prototype",
    position: "68% 40%",
  } satisfies NewsPhoto,
};

export const ANNOUNCEMENT = {
  kicker: "Up next",
  title: "AI & LLMs workshop this Wednesday",
  date: "2026-12-02",
  href: "/events",
};

export const RECAP_STORY = {
  kicker: "Workshop recap",
  title: "Git & GitHub: branches, commits and pull requests",
  href: "/events",
  photo: {
    src: "/images/hero/utc-hero-workshop-v2.avif",
    alt: "A student leads a coding workshop in front of a screen of code while members follow on laptops",
    position: "center 40%",
  } satisfies NewsPhoto,
};

export const CLUB_STAT = {
  value: "60",
  label: "Members in 2025–26",
};

// The core team, in the order the Teams page shows them.
export const BOARD = {
  title: "Meet the board",
  href: "/teams",
  members: [
    { name: "Rohan Rao", role: "President", slug: "rohan" },
    { name: "Aaron Abraham", role: "Vice President", slug: "aaron" },
    { name: "Raheel Ahmed", role: "Deputy President", slug: "raheel" },
    { name: "Sumaiya Irfan", role: "Secretary", slug: "sumaiya" },
    { name: "Sanjar Ghazanfar", role: "Coordinator", slug: "sanjar" },
  ],
};

/** The Trending tile lists at most this many headlines. */
export const TRENDING_SLOTS = 3;

export const TRENDING = [
  { title: "Two awards in one year: Best Event and Student Engagement", href: "/about#club-history" },
  { title: "The Odoo Series: five workshops to one competition", href: "/about#club-history" },
  { title: "WebDev is now the Programming team", href: "/teams" },
];

export type NewsStory = {
  /** The story's page is /news/<slug>; see storyHref. */
  slug: string;
  kicker: string;
  title: string;
  summary: string;
  date: string;
  readTime: string;
  photo: NewsPhoto;
};

// The "More stories" grid, newest first. Each story is one of the club's own
// events (components/about/clubHistory.ts and components/events/eventData.ts),
// written up in full in ./storyArticles and read at /news/<slug>.
export const MORE_STORIES: readonly NewsStory[] = [
  {
    slug: "git-github-workshop",
    kicker: "Workshop recap",
    title: "Git & GitHub: branches, commits and pull requests",
    summary: "From a first repository to branches and pull requests: the version control behind building a project together.",
    date: "2026-11-25",
    readTime: "4 min read",
    photo: {
      src: "/images/about/archive/utc-archive-programming-portrait.avif",
      alt: "Two students work through code on a laptop while a third leans in to help",
      position: "center 60%",
    },
  },
  {
    slug: "vibe-coding-workshop",
    kicker: "Workshop recap",
    title: "Vibe Coding: from an idea to a working start",
    summary: "Members described an idea, experimented with AI-generated code and learned where AI fits into how they build.",
    date: "2026-11-18",
    readTime: "4 min read",
    photo: {
      src: "/images/about/archive/utc-archive-ai-portrait.avif",
      alt: "A student points at a screen of AI visuals while teammates follow on a laptop",
      position: "center 45%",
    },
  },
  {
    slug: "uowd-capture-the-flag",
    kicker: "Competition",
    title: "UOWD’s first Capture the Flag",
    summary: "A four-hour on-campus competition, run in partnership with DEF-X and HackTheBox.",
    date: "2026-06-22",
    readTime: "5 min read",
    photo: {
      src: "/images/about/archive/utc-archive-cybersecurity-portrait.avif",
      alt: "Students crowd around a laptop during a cybersecurity challenge",
      position: "center 55%",
    },
  },
  {
    slug: "mcp-build-series",
    kicker: "Series",
    title: "MCP Build Series: from agentic logic to a judged build",
    summary: "Two days exploring MCP and agentic logic, ending in a next-day competition judged by professors.",
    date: "2026-06-10",
    readTime: "4 min read",
    photo: {
      src: "/images/hero/utc-hero-workshop-v2.avif",
      alt: "A student presents code on a large screen to members working on laptops",
      position: "30% 40%",
    },
  },
  {
    slug: "odoo-series",
    kicker: "Series",
    title: "The Odoo Series: five workshops to one competition",
    summary: "Five online workshops led to a hackathon-style competition, with Engineers Australia and Odoo.",
    date: "2026-06-08",
    readTime: "5 min read",
    photo: {
      src: "/images/about/archive/utc-archive-industry-portrait.avif",
      alt: "A student shows a teammate a tablet beside a drone and robot kits",
      position: "center 35%",
    },
  },
  {
    slug: "find-the-hacker-osint",
    kicker: "Workshop recap",
    title: "Find the Hacker: an OSINT investigation",
    summary: "Members used open-source intelligence tools to track down a fictional hacker like digital investigators.",
    date: "2026-05-07",
    readTime: "3 min read",
    photo: {
      src: "/images/about/archive/utc-archive-design-portrait.avif",
      alt: "Two students study a large screen of interface sketches, one taking notes",
      position: "center 55%",
    },
  },
  {
    slug: "among-us-irl",
    kicker: "Club life",
    title: "Among Us, in real life",
    summary: "Three hours of real-life Among Us, with a phone app running every task and elimination.",
    date: "2026-02-12",
    readTime: "3 min read",
    photo: {
      src: "/images/hero/utc-hero-community.avif",
      alt: "Club members gather around phones and a laptop at an outdoor table in the evening",
      position: "center 40%",
    },
  },
  {
    slug: "agentic-ai-workshop",
    kicker: "Workshop recap",
    title: "Agentic AI: agents that think, plan and act",
    summary: "Members built AI agents step by step while learning how their architecture fits together.",
    date: "2026-02-11",
    readTime: "4 min read",
    photo: {
      src: "/images/hero/utc-hero-hackathon.avif",
      alt: "Students point at a monitor while building a project with a robot kit on the desk",
      position: "center 40%",
    },
  },
  {
    slug: "python-bootcamp",
    kicker: "Workshop recap",
    title: "Python Bootcamp: the fundamentals, hands-on",
    summary: "Syntax, operations and the basics of Python, practised live in a hands-on session.",
    date: "2026-01-20",
    readTime: "3 min read",
    photo: {
      src: "/images/about/archive/utc-archive-community-portrait.avif",
      alt: "Students talk through an idea around a table of laptops and notebooks",
      position: "center 60%",
    },
  },
];

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Dubai",
});

export function storyHref(slug: string) {
  return `/news/${slug}`;
}

export function formatNewsDate(date: string) {
  return dateFormat.format(new Date(`${date}T12:00:00+04:00`)).toUpperCase();
}
