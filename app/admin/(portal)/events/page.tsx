import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Search } from "lucide-react";
import { AdminTitle } from "@/components/admin/Brand";
import { EventEditor } from "@/components/admin/EventEditor";
import { SplitResizer } from "@/components/admin/SplitResizer";
import { EVENTS, eventImage, findEvents, formatEventDate } from "@/components/events/eventData";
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
  const search = typeof params.q === "string" ? params.q.trim() : "";
  const edit = typeof params.edit === "string" ? params.edit : undefined;
  const today = todayInDubai();
  const matches = (key: Filter) => (event: (typeof events)[number]) =>
    key === "all" ||
    (key === "drafts" && event.status === "draft") ||
    (key === "upcoming" && event.date >= today) ||
    (key === "past" && event.date < today);
  // The search narrows every filter, so the counts on the chips follow it.
  const found = search ? findEvents(events, search, "All") : events;
  const shown = found.filter(matches(filter));
  const editing = edit === "new" ? undefined : events.find((event) => event.slug === edit) ?? events[0];
  const creating = edit === "new" || !editing;
  const query = (extra: Record<string, string>) =>
    new URLSearchParams({ ...(filter !== "all" ? { filter } : {}), ...(search ? { q: search } : {}), ...extra }).toString();
  const filterHref = (key: Filter) => {
    const keep = new URLSearchParams({ ...(key !== "all" ? { filter: key } : {}), ...(search ? { q: search } : {}) }).toString();
    return keep ? `/admin/events?${keep}` : "/admin/events";
  };

  return (
    <div className="adm-split adm-events">
      <section aria-labelledby="events-title">
        <div className="adm-head">
          <AdminTitle>
            <span id="events-title">Events</span>
          </AdminTitle>
          <div className="adm-head-end">
            <Form action="/admin/events" className="adm-search" role="search">
              {filter !== "all" && <input type="hidden" name="filter" value={filter} />}
              {edit && <input type="hidden" name="edit" value={edit} />}
              <Search aria-hidden="true" className="adm-search-icon" />
              <input type="search" name="q" className="adm-input adm-search-input" defaultValue={search} placeholder="Search events" aria-label="Search events" />
            </Form>
            <Link href={`/admin/events?${query({ edit: "new" })}`} className="adm-btn">
              + New event
            </Link>
          </div>
        </div>
        {params.deleted && <p className="adm-flash" style={{ marginBottom: 20 }}>Event deleted.</p>}
        <nav className="adm-chips adm-events-chips" aria-label="Filter events">
          {FILTERS.map(({ key, label }) => (
            <Link key={key} href={filterHref(key)} className="adm-chip" aria-current={filter === key ? "true" : undefined}>
              {label} <span className="adm-chip-count">{found.filter(matches(key)).length}</span>
            </Link>
          ))}
        </nav>

        {shown.length ? (
          <ul className="adm-tickets">
            {shown.map((event) => {
              const state = event.status === "draft" ? "draft" : event.date < today ? "past" : "live";
              const current = !creating && editing?.slug === event.slug;
              return (
                <li key={event.slug} className="adm-ticket" data-current={current || undefined}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail */}
                  <img className="adm-ticket-photo" src={eventImage(event)} alt="" />
                  <div className="adm-ticket-stub">
                    <Link href={`/admin/events?${query({ edit: event.slug })}`} className="adm-row-link adm-ticket-title" aria-current={current ? "true" : undefined}>
                      {event.title}
                    </Link>
                    <p className="adm-ticket-meta">{event.type}</p>
                    <p className="adm-ticket-meta">{formatEventDate(event.date)}</p>
                    <div className="adm-ticket-foot">
                      <span className="adm-tag">{event.topic}</span>
                      <span className="adm-status" data-status={state}>
                        {state === "draft" ? "Draft" : state === "past" ? "Past" : "Live"}
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="adm-empty">{search ? `No events match “${search}”.` : "No events here yet."}</p>
        )}
      </section>

      <section aria-label="Event editor" className="adm-events-editor">
        <SplitResizer storageKey="adm-events-editor-width" label="Resize the event editor" />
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
