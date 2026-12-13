export type ClubEvent = {
  slug: string;
  title: string;
  type: string;
  topic: EventTopic;
  date: string;
  /** The colour of the wedge on the event's poster. */
  accent: string;
  summary: string;
  description: string;
  /** Three short lines for the "What you'll do" list on the event's page. */
  steps: readonly [string, string, string];
  /** The event's registration form, where tearing the ticket and "Register interest" go. */
  registerUrl: string;
  /** Drafts are only shown in the admin portal. Missing means published. */
  status?: "published" | "draft";
  /** Shown on the event's ticket; "TBA" until set. */
  time?: string;
  location?: string;
  /** The card photo, when it is not /images/events/<slug>.avif (an upload, say). */
  image?: string;
  /** The poster, when it is not /images/events/posters/<slug>.avif. */
  poster?: string;
};

export const EVENT_TOPICS = ["Development", "AI & ML"] as const;
export type EventTopic = (typeof EVENT_TOPICS)[number];

/** The event's card photo. */
export const eventImage = (event: ClubEvent) => event.image || `/images/events/${event.slug}.avif`;

/** The event's poster. */
export const eventPoster = (event: ClubEvent) => event.poster || `/images/events/posters/${event.slug}.avif`;

// A stand-in until each workshop has its own registration form: swap in the
// real form's link on each event below.
const PLACEHOLDER_FORM = "https://www.google.com/";

// The demo workshop lineup already shown on the homepage. Logistics and booking
// links have not been supplied, so those remain unconfirmed in the event UI.
export const EVENTS: readonly ClubEvent[] = [
  {
    slug: "vibe-coding",
    title: "Vibe Coding",
    type: "Workshop",
    topic: "Development",
    date: "2026-11-18",
    accent: "#2ae29b",
    summary: "Turn an idea into a starting point with AI-assisted coding.",
    description: "Explore a different way to build: describe an idea, experiment with AI-generated code, and understand the result. A starting point for thinking about where AI fits into your development process.",
    steps: [
      "Turn an idea into a working starting point with AI",
      "Experiment with AI-generated code and shape it",
      "Understand the result and where AI fits your process",
    ],
    registerUrl: PLACEHOLDER_FORM,
  },
  {
    slug: "git-github",
    title: "Git & GitHub",
    type: "Workshop",
    topic: "Development",
    date: "2026-11-25",
    accent: "#fc7412",
    summary: "Make changes. Keep track. Build better together.",
    description: "Get to know the tools behind collaborative development. Explore version control, repositories and the role Git and GitHub play in keeping a project organised as it grows.",
    steps: [
      "Learn what version control is and why it matters",
      "Create a repository, commit changes and push them",
      "Collaborate on one project with branches and pull requests",
    ],
    registerUrl: PLACEHOLDER_FORM,
  },
  {
    slug: "ai-llms",
    title: "AI & LLMs",
    type: "Workshop",
    topic: "AI & ML",
    date: "2026-12-02",
    accent: "#fd2b90",
    summary: "Go beyond the prompt and explore large language models.",
    description: "Take a closer look at large language models and the ideas behind them. Explore how they relate to the wider world of AI, where they can help, and why understanding their limitations matters.",
    steps: [
      "Understand what LLMs are and how they work",
      "Explore real use cases and practical applications",
      "Discuss capabilities, limitations, and responsible use",
    ],
    registerUrl: PLACEHOLDER_FORM,
  },
  {
    slug: "ai-101",
    title: "AI 101",
    type: "Workshop",
    topic: "AI & ML",
    date: "2026-12-09",
    accent: "#ffd303",
    summary: "Start with the fundamentals. Find your way into AI.",
    description: "Curious about artificial intelligence? Start with the core ideas, vocabulary and everyday applications that make the field easier to navigate. A first step towards exploring what you could build next.",
    steps: [
      "Learn the core ideas and vocabulary of AI",
      "See where AI shows up in everyday applications",
      "Take a first step towards building with AI",
    ],
    registerUrl: PLACEHOLDER_FORM,
  },
  {
    slug: "python-basics",
    title: "Python Basics",
    type: "Workshop",
    topic: "Development",
    date: "2026-12-16",
    accent: "#8c59f9",
    summary: "Write your first lines of Python. Make the computer do the boring part.",
    description: "Start programming with one of the most approachable languages there is. Get comfortable with variables, loops and functions, and finish with a small script that automates something real.",
    steps: [
      "Get comfortable with variables, loops and functions",
      "Write and run your first Python programs",
      "Finish with a small script that automates a real task",
    ],
    registerUrl: PLACEHOLDER_FORM,
  },
  {
    slug: "prompt-engineering",
    title: "Prompt Engineering",
    type: "Workshop",
    topic: "AI & ML",
    date: "2027-01-13",
    accent: "#fd4747",
    summary: "Ask better. Get better answers from AI tools.",
    description: "Learn how to write prompts that get useful, reliable results. Explore structure, context and examples, and see why small changes in wording can make a big difference to what an AI model gives back.",
    steps: [
      "Structure prompts with context and examples",
      "See how small changes in wording alter the answer",
      "Write prompts that get useful, reliable results",
    ],
    registerUrl: PLACEHOLDER_FORM,
  },
];

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Dubai",
});

export function formatEventDate(date: string) {
  return dateFormat.format(new Date(`${date}T12:00:00+04:00`));
}

export function findEvents(events: readonly ClubEvent[], query: string, topic: string) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return events.filter((event) => {
    const text = `${event.title} ${event.type} ${event.topic} ${event.summary}`.toLowerCase();
    return (topic === "All" || event.topic === topic) && words.every((word) => text.includes(word));
  });
}

const dayFormat = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "Asia/Dubai" });

/** The event's day of the week, short: "Wed". */
export function formatEventDay(date: string) {
  return dayFormat.format(new Date(`${date}T12:00:00+04:00`));
}
