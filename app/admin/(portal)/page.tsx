import type { Metadata } from "next";
import Link from "next/link";
import { AdminTitle } from "@/components/admin/Brand";
import { MiniBars, Sparkline } from "@/components/admin/OverviewCharts";
import { sampleActivity, sampleMessages, type SampleActivity, type SampleMessage } from "@/components/admin/overviewSamples";
import type { ClubEvent } from "@/components/events/eventData";
import { todayInDubai } from "@/lib/admin/forms";
import { requireAdmin } from "@/lib/auth/session";
import { recentActivity } from "@/lib/cms/activity";
import { readForAdmin } from "@/lib/cms/content";
import { listMessages } from "@/lib/cms/inbox";
import { EXECUTIVE_TEAMS } from "@/lib/cms/types";

export const metadata: Metadata = { title: "Overview" };

// Reads the session and the database on every request.
export const instant = false;

const ZONE = "Asia/Dubai";
const DAY = 86_400_000;
// Dubai is UTC+4 all year.
const DUBAI_OFFSET = 4 * 3_600_000;

const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE });
const clock = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: ZONE });
const shortDay = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", timeZone: ZONE });
const eventDay = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "2-digit", month: "short", timeZone: ZONE });

function greeting() {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: ZONE }).format(new Date()));
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

/** "Today 11:24 AM", "Yesterday 6:48 PM", or "12 Dec 4:20 PM". */
function stamp(at: number, today: string) {
  const key = dayKey.format(at);
  const yesterday = dayKey.format(Date.parse(`${today}T12:00:00+04:00`) - DAY);
  const day = key === today ? "Today" : key === yesterday ? "Yesterday" : shortDay.format(at);
  return `${day} ${clock.format(at)}`;
}

/** The start of an event's free-text time ("6–8 PM", "18:00", "6:30 pm"), as minutes past midnight. */
function startMinutes(time: string | undefined): number | null {
  const start = time?.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
  if (!start) return null;
  let hour = Number(start[1]);
  const minute = Number(start[2] ?? 0);
  // "6–8 PM": the range shares the meridiem written after it.
  const meridiem = (start[3] ?? time?.match(/\b(am|pm)\b/i)?.[1])?.toLowerCase();
  if (meridiem === "pm" && hour < 12) hour += 12;
  if (meridiem === "am" && hour === 12) hour = 0;
  return hour < 24 && minute < 60 ? hour * 60 + minute : null;
}

/** "4 days 03 hrs" to the event's start, or the days alone when it has no time. */
function countdown(event: ClubEvent, today: string) {
  const midnight = Date.parse(`${event.date}T00:00:00Z`) - DUBAI_OFFSET;
  const minutes = startMinutes(event.time);
  if (minutes !== null) {
    const left = midnight + minutes * 60_000 - Date.now();
    if (left <= 0) return "Happening today";
    const days = Math.floor(left / DAY);
    const hours = Math.floor((left % DAY) / 3_600_000);
    return `${days} day${days === 1 ? "" : "s"} ${String(hours).padStart(2, "0")} hrs`;
  }
  const days = Math.round((Date.parse(event.date) - Date.parse(today)) / DAY);
  return days <= 0 ? "Happening today" : days === 1 ? "Tomorrow" : `${days} days`;
}

/** The last `count` months, oldest first, as "YYYY-MM". */
function recentMonths(today: string, count: number) {
  const [year, month] = today.split("-").map(Number);
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(Date.UTC(year, month - 1 - (count - 1 - i), 1));
    return date.toISOString().slice(0, 7);
  });
}

/** A running total at the end of each month: how many of the dated items existed by then. */
function runningTotal(items: { date: string; count: number }[], months: string[]) {
  return months.map((month) => items.reduce((sum, item) => (item.date <= `${month}-31` ? sum + item.count : sum), 0));
}

export default async function OverviewPage() {
  const admin = await requireAdmin();
  const [events, news, gallery, teams, messages, activity] = await Promise.all([
    readForAdmin("events"),
    readForAdmin("news"),
    readForAdmin("gallery"),
    readForAdmin("teams"),
    listMessages("inbox"),
    recentActivity(5),
  ]);
  const today = todayInDubai();
  const months = recentMonths(today, 8);

  const next = events.doc
    .filter((event) => event.status !== "draft" && event.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  const stories = news.doc.stories.filter((story) => story.status !== "draft");
  const drafts = news.doc.stories.length - stories.length;

  const photoItems = [
    ...gallery.doc.folders.map((folder) => ({ date: folder.date, count: folder.photos.length })),
    ...gallery.doc.singles.map((single) => ({ date: single.photo.date, count: 1 })),
  ];
  const photos = photoItems.reduce((sum, item) => sum + item.count, 0);

  // Sample rows until the real inbox and log have something in them.
  const inbox: SampleMessage[] = messages.length ? messages : sampleMessages();
  const log: SampleActivity[] = activity.length ? activity : sampleActivity();
  const unread = inbox.filter((message) => !message.read_at);
  // Messages received on each of the last 14 days.
  const todayNoon = Date.parse(`${today}T12:00:00+04:00`);
  const perDay = Array.from({ length: 14 }, (_, i) => {
    const key = dayKey.format(todayNoon - (13 - i) * DAY);
    return inbox.filter((message) => dayKey.format(message.created_at) === key).length;
  });

  const perTeam = [
    ...EXECUTIVE_TEAMS.map((team) => teams.doc.executives[team].length),
    ...teams.doc.projectGroups.map((group) => group.executives.length),
  ];
  const executives = perTeam.reduce((sum, n) => sum + n, 0);
  const members = Object.keys(teams.doc.people).length + executives;

  const stats = [
    {
      href: "/admin/news",
      label: "Published stories",
      value: stories.length,
      note: drafts ? `(${drafts} draft${drafts === 1 ? "" : "s"})` : null,
      chart: <Sparkline values={runningTotal(stories.map((story) => ({ date: story.date, count: 1 })), months)} />,
    },
    {
      href: "/admin/gallery",
      label: "Gallery photos",
      value: photos,
      note: null,
      chart: <Sparkline values={runningTotal(photoItems, months)} />,
    },
    {
      href: "/admin/teams",
      label: "Team members",
      value: members,
      note: null,
      chart: <MiniBars values={perTeam} />,
    },
    {
      href: "/admin/inbox",
      label: "New messages",
      value: unread.length,
      note: null,
      chart: <Sparkline values={perDay} />,
    },
  ];

  return (
    <div className="adm-overview">
      <div className="adm-head">
        <AdminTitle>
          {greeting()}, {admin.name.split(" ")[0]}
        </AdminTitle>
      </div>

      <div className="adm-bento">
        <section className="adm-hero" aria-labelledby="next-event">
          <p className="adm-hero-label">Next event</p>
          {next ? (
            <>
              <h2 id="next-event" className="adm-hero-title">{next.title}</h2>
              <ul className="adm-hero-facts">
                <li>
                  <CalendarIcon />
                  {eventDay.format(new Date(`${next.date}T12:00:00+04:00`)).replace(",", "")}
                  {next.time ? ` · ${next.time}` : ""}
                </li>
                <li>
                  <PinIcon />
                  {next.location || "Location TBA"}
                </li>
              </ul>
              <p className="adm-hero-countdown">{countdown(next, today)}</p>
              <div className="adm-hero-actions">
                <Link href={`/admin/events?edit=${next.slug}`} className="adm-btn adm-hero-btn">Edit event</Link>
                <Link href={`/events/${next.slug}`} target="_blank" rel="noreferrer" className="adm-btn adm-hero-btn-ghost">
                  View on site
                </Link>
              </div>
            </>
          ) : (
            <>
              <h2 id="next-event" className="adm-hero-title">Nothing scheduled</h2>
              <p className="adm-hero-empty">No upcoming events are published yet.</p>
              <div className="adm-hero-actions">
                <Link href="/admin/events?edit=new" className="adm-btn adm-hero-btn">+ New event</Link>
              </div>
            </>
          )}
        </section>

        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href} className="adm-tile">
            <span className="adm-tile-label">{stat.label}</span>
            <span className="adm-tile-value">{stat.value}</span>
            {stat.note && <span className="adm-tile-note">{stat.note}</span>}
            <span className="adm-tile-chart">{stat.chart}</span>
          </Link>
        ))}

        <section className="adm-panel adm-bento-inbox" aria-labelledby="inbox-title">
          <h2 id="inbox-title" className="adm-section-title">
            Inbox <Link href="/admin/inbox" className="adm-btn adm-btn-ghost adm-btn-sm">Open</Link>
          </h2>
          {inbox.length ? (
            <ul className="adm-mini-inbox">
              {inbox.slice(0, 4).map((message) => (
                <li key={message.id}>
                  <span className="adm-mini-dot" data-unread={!message.read_at || undefined} aria-label={message.read_at ? undefined : "Unread"} />
                  <Link href={message.id.startsWith("sample-") ? "/admin/inbox" : `/admin/inbox?open=${message.id}`} className="adm-mini-inbox-link">
                    <span className="adm-mini-inbox-topic">{message.topic}</span>
                    <span className="adm-mini-inbox-from">From: {message.name}</span>
                  </Link>
                  <time dateTime={new Date(message.created_at).toISOString()}>{stamp(message.created_at, today).replace(/^Today /, "")}</time>
                </li>
              ))}
            </ul>
          ) : (
            <p className="adm-empty">No messages yet. The contact form sends them here.</p>
          )}
        </section>
      </div>

      <div className="adm-bento-bottom">
        <section className="adm-panel" aria-labelledby="actions-title">
          <h2 id="actions-title" className="adm-section-title">Quick actions</h2>
          <div className="adm-actions">
            <Link href="/admin/events?edit=new" className="adm-btn adm-btn-ghost">+ New event</Link>
            <Link href="/admin/news?edit=new" className="adm-btn adm-btn-ghost">+ New story</Link>
            <Link href="/admin/gallery" className="adm-btn adm-btn-ghost">+ Upload photos</Link>
            <Link href="/admin/teams" className="adm-btn adm-btn-ghost">+ Add member</Link>
          </div>
        </section>

        <section className="adm-panel" aria-labelledby="activity-title">
          <h2 id="activity-title" className="adm-section-title">Recent activity</h2>
          {log.length ? (
            <ul className="adm-log">
              {log.map((entry) => (
                <li key={entry.id}>
                  <time dateTime={new Date(entry.at).toISOString()}>{stamp(entry.at, today)}</time>
                  <span>
                    {entry.admin} {entry.action} {entry.target}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="adm-empty">Changes made in the portal show up here.</p>
          )}
        </section>
      </div>
    </div>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="15.5" rx="1.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.4" />
    </svg>
  );
}
