import type { Metadata } from "next";
import Link from "next/link";
import { AdminTitle } from "@/components/admin/Brand";
import { formatEventDate } from "@/components/events/eventData";
import { todayInDubai } from "@/lib/admin/forms";
import { requireAdmin } from "@/lib/auth/session";
import { recentActivity } from "@/lib/cms/activity";
import { readForAdmin } from "@/lib/cms/content";
import { listMessages } from "@/lib/cms/inbox";

export const metadata: Metadata = { title: "Overview" };

// Reads the session and the database on every request.
export const instant = false;

const when = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Dubai",
});

function greeting() {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Dubai" }).format(new Date()));
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

export default async function OverviewPage() {
  const admin = await requireAdmin();
  const [events, news, gallery, teams, messages, activity] = await Promise.all([
    readForAdmin("events"),
    readForAdmin("news"),
    readForAdmin("gallery"),
    readForAdmin("teams"),
    listMessages(false),
    recentActivity(10),
  ]);
  const today = todayInDubai();
  const upcoming = events.doc.filter((event) => event.status !== "draft" && event.date >= today);
  const drafts = events.doc.filter((event) => event.status === "draft").length + news.doc.stories.filter((story) => story.status === "draft").length;
  const published = news.doc.stories.filter((story) => story.status !== "draft").length;
  const photos = gallery.doc.singles.length + gallery.doc.folders.reduce((sum, folder) => sum + folder.photos.length, 0);
  const unread = messages.filter((message) => !message.read_at);
  const executives = Object.values(teams.doc.executives).reduce((sum, list) => sum + list.length, 0) +
    teams.doc.projectGroups.reduce((sum, group) => sum + group.executives.length, 0);

  const stats = [
    { href: "/admin/events?filter=upcoming", value: upcoming.length, label: "Upcoming events", note: upcoming[0] ? `Next: ${upcoming[0].title}, ${formatEventDate(upcoming[0].date)}` : "Nothing scheduled" },
    { href: "/admin/news", value: published, label: "Published stories", note: drafts ? `${drafts} draft${drafts === 1 ? "" : "s"} waiting` : "No drafts" },
    { href: "/admin/gallery", value: photos, label: "Gallery photos", note: `${gallery.doc.folders.length} event folders` },
    { href: "/admin/inbox", value: unread.length, label: "New messages", note: `${messages.length} in the inbox` },
    { href: "/admin/teams", value: Object.keys(teams.doc.people).length + executives, label: "Team members", note: `${executives} executives` },
  ];

  return (
    <>
      <div className="adm-head">
        <div>
          <p className="adm-eyebrow">&gt;_ Admin // Overview</p>
          <AdminTitle>
            {greeting()}, {admin.name.split(" ")[0]}
          </AdminTitle>
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link href="/admin/events?edit=new" className="adm-btn">+ New event</Link>
          <Link href="/admin/news?edit=new" className="adm-btn adm-btn-ghost">+ New story</Link>
        </div>
      </div>

      <div className="adm-stats">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href} className="adm-stat">
            <span className="adm-stat-label">{stat.label}</span>
            <span className="adm-stat-value">{stat.value}</span>
            <span className="adm-stat-note">{stat.note}</span>
          </Link>
        ))}
      </div>

      <div className="adm-grid-2 adm-section">
        <section className="adm-panel" aria-labelledby="up-next">
          <h2 id="up-next" className="adm-section-title">
            Up next <Link href="/admin/events" className="adm-btn adm-btn-ghost adm-btn-sm">All events</Link>
          </h2>
          {upcoming.length ? (
            <table className="adm-table" style={{ borderTop: 0 }}>
              <tbody>
                {upcoming.slice(0, 5).map((event) => (
                  <tr key={event.slug} className="adm-row">
                    <td>
                      <Link href={`/admin/events?edit=${event.slug}`} className="adm-row-link">
                        <p className="adm-row-title" style={{ fontSize: 16 }}>{event.title}</p>
                      </Link>
                    </td>
                    <td className="adm-cell-mono">{formatEventDate(event.date)}</td>
                    <td><span className="adm-tag">{event.type}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="adm-empty">No upcoming events.</p>
          )}
        </section>

        <section className="adm-panel" aria-labelledby="inbox-title">
          <h2 id="inbox-title" className="adm-section-title">
            Inbox <Link href="/admin/inbox" className="adm-btn adm-btn-ghost adm-btn-sm">Open inbox</Link>
          </h2>
          {messages.length ? (
            <table className="adm-table" style={{ borderTop: 0 }}>
              <tbody>
                {messages.slice(0, 5).map((message) => (
                  <tr key={message.id} className="adm-row">
                    <td>
                      <span className="adm-status" data-status={message.read_at ? "read" : "unread"}>
                        <Link href={`/admin/inbox?open=${message.id}`} className="adm-row-link">{message.name}</Link>
                      </span>
                    </td>
                    <td className="adm-cell-mono">{message.topic}</td>
                    <td className="adm-cell-mono">{when.format(message.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="adm-empty">No messages yet. The contact form sends them here.</p>
          )}
        </section>
      </div>

      <section className="adm-section adm-panel" aria-labelledby="activity-title">
        <h2 id="activity-title" className="adm-section-title">Recent activity</h2>
        {activity.length ? (
          <ul className="adm-log">
            {activity.map((entry) => (
              <li key={entry.id}>
                <time dateTime={new Date(entry.at).toISOString()}>{when.format(entry.at)}</time>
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
    </>
  );
}
