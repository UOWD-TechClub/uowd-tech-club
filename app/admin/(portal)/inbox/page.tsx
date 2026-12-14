import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Search } from "lucide-react";
import { AdminTitle } from "@/components/admin/Brand";
import { ConfirmButton } from "@/components/admin/FormBits";
import { MarkRead } from "@/components/admin/MarkRead";
import { requireAdmin } from "@/lib/auth/session";
import { getMessage, listMessages, viewOf, type InboxView, type Message } from "@/lib/cms/inbox";
import { updateMessage } from "./actions";

export const metadata: Metadata = { title: "Inbox" };

// Reads the session and the database on every request.
export const instant = false;

const ZONE = "Asia/Dubai";
const when = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: ZONE });
const shortDate = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", timeZone: ZONE });

/** The day a time falls on in Dubai (UTC+4 all year), as a day count. */
const dubaiDay = (time: number) => Math.floor((time + 4 * 3_600_000) / 86_400_000);

/** How long ago, as the list shows it: 25m, 3h, Yesterday, 2d, then the date. */
function ago(time: number) {
  const now = Date.now();
  const minutes = Math.max(0, Math.floor((now - time) / 60_000));
  const days = dubaiDay(now) - dubaiDay(time);
  if (minutes < 1) return "Now";
  if (minutes < 60) return `${minutes}m`;
  if (days === 0) return `${Math.floor(minutes / 60)}h`;
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d`;
  return shortDate.format(time);
}

const VIEWS: { view: InboxView; label: string; search: string; empty: string }[] = [
  { view: "inbox", label: "Inbox", search: "Search in inbox", empty: "No messages. The contact form sends them here." },
  { view: "archived", label: "Archived", search: "Search archived", empty: "Nothing archived." },
  { view: "deleted", label: "Deleted", search: "Search deleted", empty: "Nothing deleted." },
];

const matches = (message: Message, needle: string) =>
  [message.name, message.email, message.topic, message.message].some((value) => value.toLowerCase().includes(needle));

export default async function InboxPage({ searchParams }: PageProps<"/admin/inbox">) {
  await requireAdmin();
  const params = await searchParams;
  const openId = typeof params.open === "string" ? params.open : undefined;
  const open = openId ? await getMessage(openId) : null;
  // The list follows the open message: an archived one opens in Archived,
  // a deleted one in Deleted.
  const view: InboxView = open ? viewOf(open) : params.view === "archived" || params.view === "deleted" ? params.view : "inbox";
  const current = VIEWS.find((item) => item.view === view)!;
  const search = typeof params.q === "string" ? params.q.trim() : "";
  const [inbox, archived, deleted] = await Promise.all([listMessages("inbox"), listMessages("archived"), listMessages("deleted")]);
  const lists: Record<InboxView, Message[]> = { inbox, archived, deleted };
  const needle = search.toLowerCase();
  const messages = needle ? lists[view].filter((message) => matches(message, needle)) : lists[view];
  // The view as the forms send it back: Inbox is the default.
  const viewField = view === "inbox" ? "" : view;
  // Links keep the view and the search.
  const href = (extra: Record<string, string> = {}) => {
    const query = new URLSearchParams({ ...(viewField ? { view: viewField } : {}), ...(search ? { q: search } : {}), ...extra }).toString();
    return query ? `/admin/inbox?${query}` : "/admin/inbox";
  };

  return (
    <section aria-labelledby="inbox-title" className="adm-inbox">
      <div className="adm-head">
        <AdminTitle>
          <span id="inbox-title">Inbox</span>
        </AdminTitle>
      </div>

      {/* Inbox, Archived and Deleted on the left; the search stretches from
          them to the right edge. */}
      <div className="adm-inbox-bar">
        <nav className="adm-chips" aria-label="Inbox views">
          {VIEWS.map((item) => (
            <Link
              key={item.view}
              href={item.view === "inbox" ? "/admin/inbox" : `/admin/inbox?view=${item.view}`}
              className="adm-chip"
              aria-current={item.view === view ? "true" : undefined}
            >
              {item.label} <span className="adm-chip-count">{lists[item.view].length}</span>
            </Link>
          ))}
        </nav>
        <Form action="/admin/inbox" role="search" className="adm-search adm-inbox-search" data-viewing>
          {viewField && <input type="hidden" name="view" value={viewField} />}
          <Search aria-hidden="true" className="adm-search-icon" />
          <input type="search" name="q" className="adm-input adm-search-input" defaultValue={search} placeholder={current.search} aria-label="Search messages" />
        </Form>
      </div>

      <div className="adm-inbox-panes">
        {/* The messages, newest first. */}
        <div className="adm-inbox-pane adm-inbox-list">
          <div className="adm-inbox-row adm-inbox-row-head" aria-hidden="true">
            <span className="adm-inbox-from">From</span>
            <span>Topic</span>
            <span className="adm-inbox-time">Time</span>
          </div>
          {messages.length ? (
            <ul aria-label={`${current.label} messages`}>
              {messages.map((message) => {
                const current = open?.id === message.id;
                return (
                  <li key={message.id}>
                    <Link
                      href={href({ open: message.id })}
                      scroll={false}
                      className="adm-inbox-row"
                      aria-current={current ? "true" : undefined}
                      data-unread={!message.read_at || undefined}
                    >
                      <span className="adm-inbox-dot" aria-hidden="true" />
                      <span className="adm-inbox-who">
                        <span className="adm-inbox-name">
                          {message.name}
                          {!message.read_at && <span className="adm-sr"> (unread)</span>}
                        </span>
                        <span className="adm-inbox-preview">{message.message}</span>
                      </span>
                      <span className="adm-tag">{message.topic}</span>
                      <time className="adm-inbox-time" dateTime={new Date(message.created_at).toISOString()} title={when.format(message.created_at)}>
                        {ago(message.created_at)}
                      </time>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="adm-inbox-none">
              {search ? `No messages match “${search}”.` : current.empty}
            </p>
          )}
        </div>

        {/* The open message. */}
        <article className="adm-inbox-pane adm-inbox-read" aria-label="Message">
          {open ? (
            <>
              {!open.read_at && <MarkRead id={open.id} />}
              <h2 className="adm-inbox-topic">{open.topic}</h2>
              <dl className="adm-inbox-meta">
                <dt>From</dt>
                <dd>{open.name}</dd>
                <dt>Email</dt>
                <dd>
                  <a href={`mailto:${open.email}`}>{open.email}</a>
                </dd>
                <dt>Received</dt>
                <dd>{when.format(open.created_at)}</dd>
                {open.deleted_at && (
                  <>
                    <dt>Deleted</dt>
                    <dd>{when.format(open.deleted_at)}</dd>
                  </>
                )}
              </dl>
              <div className="adm-inbox-body">{open.message}</div>
              <div className="adm-inbox-actions">
                <a className="adm-btn" href={`mailto:${open.email}?subject=${encodeURIComponent(`Re: ${open.topic} — UOWD Tech Club`)}`}>
                  Reply by email
                </a>
                {open.deleted_at ? (
                  <>
                    {/* Back to Inbox or Archived, wherever it was. */}
                    <form action={updateMessage}>
                      <input type="hidden" name="id" value={open.id} />
                      <input type="hidden" name="view" value="deleted" />
                      <button type="submit" name="intent" value="undelete" className="adm-btn adm-btn-ghost">
                        Restore
                      </button>
                    </form>
                    <form action={updateMessage}>
                      <input type="hidden" name="id" value={open.id} />
                      <input type="hidden" name="intent" value="purge" />
                      <input type="hidden" name="view" value="deleted" />
                      <ConfirmButton label="Delete for good" confirm="Delete this message for good? It can't be brought back." />
                    </form>
                  </>
                ) : (
                  <>
                    <form action={updateMessage}>
                      <input type="hidden" name="id" value={open.id} />
                      <button type="submit" name="intent" value="unread" className="adm-btn adm-btn-ghost">
                        Mark unread
                      </button>
                    </form>
                    <form action={updateMessage}>
                      <input type="hidden" name="id" value={open.id} />
                      <input type="hidden" name="view" value={viewField} />
                      <button type="submit" name="intent" value={open.archived ? "restore" : "archive"} className="adm-btn adm-btn-ghost">
                        {open.archived ? "Move to inbox" : "Archive"}
                      </button>
                    </form>
                    {/* It goes to Deleted, where it can be restored. */}
                    <form action={updateMessage}>
                      <input type="hidden" name="id" value={open.id} />
                      <input type="hidden" name="view" value={viewField} />
                      <button type="submit" name="intent" value="delete" className="adm-btn adm-btn-danger">
                        Delete
                      </button>
                    </form>
                  </>
                )}
              </div>
            </>
          ) : (
            <p className="adm-inbox-none">Pick a message to read it.</p>
          )}
        </article>
      </div>
    </section>
  );
}
