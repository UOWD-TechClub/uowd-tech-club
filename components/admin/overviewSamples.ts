// Placeholder rows for the overview's inbox and activity log, shown only while
// the real ones are empty, so the page reads as it will once it is in use.
// Delete this file (and its use in app/admin/(portal)/page.tsx) when it is no
// longer wanted.

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export type SampleMessage = { id: string; name: string; topic: string; created_at: number; read_at: number | null };
export type SampleActivity = { id: number; at: number; admin: string; action: string; target: string };

export function sampleMessages(now = Date.now()): SampleMessage[] {
  return [
    { id: "sample-1", name: "ACM UOWD", topic: "Event collaboration?", created_at: now - 2 * HOUR, read_at: null },
    { id: "sample-2", name: "Omar K.", topic: "Workshop resources", created_at: now - 5 * HOUR, read_at: null },
    { id: "sample-3", name: "Layla M.", topic: "New member application", created_at: now - DAY - 3 * HOUR, read_at: now },
    { id: "sample-4", name: "IT Support", topic: "Gallery upload issue", created_at: now - 2 * DAY, read_at: now },
  ];
}

export function sampleActivity(now = Date.now()): SampleActivity[] {
  return [
    { id: -1, at: now - 2 * HOUR, admin: "Sara", action: "updated the event", target: "“Python Basics” (time, venue)" },
    { id: -2, at: now - 4 * HOUR, admin: "Omar", action: "published the story", target: "“Hackathon 2026 recap”" },
    { id: -3, at: now - 6 * HOUR, admin: "Hiba", action: "added 12 photos to", target: "“Build Night”" },
    { id: -4, at: now - DAY - 1 * HOUR, admin: "Layla", action: "added a member to", target: "the Media team" },
    { id: -5, at: now - DAY - 4 * HOUR, admin: "Sara", action: "created the event", target: "“AI 101”" },
  ];
}
