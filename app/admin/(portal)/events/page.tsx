import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Search } from "lucide-react";
import { AdminTitle } from "@/components/admin/Brand";
import { EventLightbox } from "@/components/admin/EventLightbox";
import { FilterSelect } from "@/components/admin/FilterSelect";
import { EVENTS, eventImage, findEvents, formatEventDate } from "@/components/events/eventData";
import { todayInDubai } from "@/lib/admin/forms";
import { requireAdmin } from "@/lib/auth/session";
import { readStaged } from "@/lib/cms/content";
import { publishEvents } from "./actions";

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
  // The admin copy: what Done and Save draft saved, live or not yet.
  const { doc: events, version, pending } = await readStaged("events");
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
  // ?edit=<slug> opens that event in the lightbox, ?edit=new a blank one.
  const editing = edit && edit !== "new" ? events.find((event) => event.slug === edit) : undefined;
  const open = edit === "new" || Boolean(editing);
  const query = (extra: Record<string, string>) =>
    new URLSearchParams({ ...(filter !== "all" ? { filter } : {}), ...(search ? { q: search } : {}), ...extra }).toString();
  const filterHref = (key: Filter) => {
    const keep = new URLSearchParams({ ...(key !== "all" ? { filter: key } : {}), ...(search ? { q: search } : {}) }).toString();
    return keep ? `/admin/events?${keep}` : "/admin/events";
  };

  return (
    <>
      <section aria-labelledby="events-title" className="adm-events">
        <div className="adm-head">
          <AdminTitle>
            <span id="events-title">Events</span>
          </AdminTitle>
          {/* Publish puts the admin copy of the events on the website. */}
          <form action={publishEvents} className="adm-head-end">
            <span className="adm-status-text" data-dirty={pending || undefined}>
              {pending ? "● Unpublished changes" : params.published ? "✓ Published" : "Up to date"}
            </span>
            <button type="submit" className="adm-btn" disabled={!pending}>
              Publish
            </button>
          </form>
        </div>
        {params.deleted && <p className="adm-flash" style={{ marginBottom: 20 }}>Event deleted. Press Publish to take it off the website.</p>}
        {params.published && <p className="adm-flash" style={{ marginBottom: 20 }}>Published. The website shows the events now.</p>}
        {params.conflict && <p className="adm-error" role="alert" style={{ marginBottom: 20 }}>Someone else changed the live events. Reload, then publish again.</p>}
        {params.saved && <p className="adm-flash" style={{ marginBottom: 20 }}>Event saved. Press Publish to put it on the website.</p>}
        {/* The filter on the left, picked from a dropdown; the search and
            + New event on the right. Both submit as one form, so a search
            keeps the filter and the other way round. */}
        <Form action="/admin/events" className="adm-events-bar" role="search" data-viewing>
          <FilterSelect
            name="filter"
            label="Show events"
            value={filter}
            options={FILTERS.map(({ key, label }) => ({ value: key, label: `${label} (${found.filter(matches(key)).length})` }))}
          />
          <div className="adm-events-bar-end">
            <div className="adm-search">
              <Search aria-hidden="true" className="adm-search-icon" />
              <input type="search" name="q" className="adm-input adm-search-input" defaultValue={search} placeholder="Search events" aria-label="Search events" />
            </div>
            <Link href={`/admin/events?${query({ edit: "new" })}`} scroll={false} className="adm-btn">
              + New event
            </Link>
          </div>
        </Form>

        {shown.length ? (
          <ul className="adm-tickets">
            {shown.map((event) => {
              const state = event.status === "draft" ? "draft" : event.date < today ? "past" : "live";
              return (
                <li key={event.slug} className="adm-ticket">
                  {/* eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail */}
                  <img className="adm-ticket-photo" src={eventImage(event)} alt="" />
                  <div className="adm-ticket-stub">
                    <p className="adm-ticket-title">{event.title}</p>
                    <p className="adm-ticket-meta">{event.type}</p>
                    <p className="adm-ticket-meta">{formatEventDate(event.date)}</p>
                    <div className="adm-ticket-foot">
                      <span className="adm-tag">{event.topic}</span>
                      <span className="adm-status" data-status={state}>
                        {state === "draft" ? "Draft" : state === "past" ? "Past" : "Live"}
                      </span>
                    </div>
                    <Link href={`/admin/events?${query({ edit: event.slug })}`} scroll={false} className="adm-btn adm-btn-ghost adm-ticket-edit" aria-label={`Edit event ${event.title}`}>
                      Edit event
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="adm-empty">{search ? `No events match “${search}”.` : "No events here yet."}</p>
        )}
      </section>

      {open && (
        <EventLightbox
          key={editing?.slug ?? "new"}
          event={editing}
          version={version}
          builtIn={EVENTS.some((built) => built.slug === editing?.slug)}
          closeHref={filterHref(filter)}
        />
      )}
    </>
  );
}
