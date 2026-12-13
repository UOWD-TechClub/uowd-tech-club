import type { Metadata } from "next";
import Link from "next/link";
import { AdminTitle } from "@/components/admin/Brand";
import { EventEditor } from "@/components/admin/EventEditor";
import { EVENTS, eventImage, formatEventDate } from "@/components/events/eventData";
import { todayInDubai } from "@/lib/admin/forms";
import { requireAdmin } from "@/lib/auth/session";
import { readForAdmin } from "@/lib/cms/content";

export const metadata: Metadata = { title: "Events" };

// Reads the session and the database on every request.
export const instant = false;

const FILTERS = [
  { key: "all", label: "All" },
  { key: "upcoming", label: "Upcoming" },
  { key: "past", label: "Past" },
  { key: "drafts", label: "Drafts" },
] as const;

type Filter = (typeof FILTERS)[number]["key"];

export default async function AdminEventsPage({ searchParams }: PageProps<"/admin/events">) {
  await requireAdmin();
  const params = await searchParams;
  const { doc: events, version } = await readForAdmin("events");
  const filter: Filter = FILTERS.some(({ key }) => key === params.filter) ? (params.filter as Filter) : "all";
  const today = todayInDubai();
  const matches = (key: Filter) => (event: (typeof events)[number]) =>
    key === "all" ||
    (key === "drafts" && event.status === "draft") ||
    (key === "upcoming" && event.date >= today) ||
    (key === "past" && event.date < today);
  const shown = events.filter(matches(filter));
  const editing = params.edit === "new" ? undefined : events.find((event) => event.slug === params.edit) ?? events[0];
  const creating = params.edit === "new" || !editing;
  const query = (extra: Record<string, string>) => new URLSearchParams({ ...(filter !== "all" ? { filter } : {}), ...extra }).toString();

  return (
    <div className="adm-split">
      <section aria-labelledby="events-title">
        <div className="adm-head">
          <AdminTitle>
            <span id="events-title">Events</span>
          </AdminTitle>
          <Link href={`/admin/events?${query({ edit: "new" })}`} className="adm-btn">
            + New event
          </Link>
        </div>
        {params.deleted && <p className="adm-flash" style={{ marginBottom: 20 }}>Event deleted.</p>}
        <nav className="adm-chips" aria-label="Filter events">
          {FILTERS.map(({ key, label }) => (
            <Link key={key} href={key === "all" ? "/admin/events" : `/admin/events?filter=${key}`} className="adm-chip" aria-current={filter === key ? "true" : undefined}>
              {label} <span className="adm-chip-count">{events.filter(matches(key)).length}</span>
            </Link>
          ))}
        </nav>

        {shown.length ? (
          <table className="adm-table">
            <thead>
              <tr>
                <th>Event</th>
                <th className="adm-hide-sm">Topic</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((event) => (
                <tr key={event.slug} className="adm-row" aria-current={!creating && editing?.slug === event.slug ? "true" : undefined}>
                  <td>
                    <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail */}
                      <img className="adm-thumb" src={eventImage(event)} alt="" />
                      <div>
                        <Link href={`/admin/events?${query({ edit: event.slug })}`} className="adm-row-link">
                          <p className="adm-row-title">{event.title}</p>
                        </Link>
                        <p className="adm-cell-mono" style={{ margin: "6px 0 0", opacity: 0.8 }}>{event.type}</p>
                      </div>
                    </div>
                  </td>
                  <td className="adm-hide-sm">
                    <span className="adm-tag">{event.topic}</span>
                  </td>
                  <td className="adm-cell-mono">{formatEventDate(event.date)}</td>
                  <td>
                    <span className="adm-status" data-status={event.status === "draft" ? "draft" : "published"}>
                      {event.status === "draft" ? "Draft" : event.date < today ? "Past" : "Live"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="adm-empty">No events here yet.</p>
        )}
      </section>

      <section aria-label="Event editor">
        <EventEditor
          event={creating ? undefined : editing}
          version={version}
          saved={Boolean(params.saved)}
          builtIn={!creating && EVENTS.some((built) => built.slug === editing?.slug)}
        />
      </section>
    </div>
  );
}
