import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Search } from "lucide-react";
import { AdminTitle } from "@/components/admin/Brand";
import { ConfirmButton } from "@/components/admin/FormBits";
import { MarkRead } from "@/components/admin/MarkRead";
import { requireAdmin } from "@/lib/auth/session";
import { getMessage, listMessages, type Message } from "@/lib/cms/inbox";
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

const matches = (message: Message, needle: string) =>
  [message.name, message.email, message.topic, message.message].some((value) => value.toLowerCase().includes(needle));

export default async function InboxPage({ searchParams }: PageProps<"/admin/inbox">) {
  await requireAdmin();
  const params = await searchParams;
  const openId = typeof params.open === "string" ? params.open : undefined;
  const open = openId ? await getMessage(openId) : null;
  // The list follows the open message: an archived one opens in Archived.
  const archived = open ? Boolean(open.archived) : params.view === "archived";
  const search = typeof params.q === "string" ? params.q.trim() : "";
  const [inbox, archive] = await Promise.all([listMessages(false), listMessages(true)]);
  const all = archived ? archive : inbox;
  const needle = search.toLowerCase();
  const messages = needle ? all.filter((message) => matches(message, needle)) : all;
  // Links keep the view and the search.
  const href = (extra: Record<string, string> = {}) => {
    const query = new URLSearchParams({ ...(archived ? { view: "archived" } : {}), ...(search ? { q: search } : {}), ...extra }).toString();
    return query ? `/admin/inbox?${query}` : "/admin/inbox";
  };

  return (
    <section aria-labelledby="inbox-title" className="adm-inbox">
      <div className="adm-head">
        <AdminTitle>
          <span id="inbox-title">Inbox</span>
        </AdminTitle>
      </div>

      {/* Inbox and Archived on the left, the search on the right. */}
      <div className="adm-inbox-bar">
        <nav className="adm-chips" aria-label="Inbox views">
          <Link href="/admin/inbox" className="adm-chip" aria-current={!archived ? "true" : undefined}>
            Inbox <span className="adm-chip-count">{inbox.length}</span>
          </Link>
          <Link href="/admin/inbox?view=archived" className="adm-chip" aria-current={archived ? "true" : undefined}>
            Archived <span className="adm-chip-count">{archive.length}</span>
          </Link>
        </nav>
        <Form action="/admin/inbox" role="search" className="adm-search adm-inbox-search" data-viewing>
          {archived && <input type="hidden" name="view" value="archived" />}
          <Search aria-hidden="true" className="adm-search-icon" />
          <input type="search" name="q" className="adm-input adm-search-input" defaultValue={search} placeholder={archived ? "Search archived" : "Search in inbox"} aria-label="Search messages" />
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
            <ul aria-label={archived ? "Archived messages" : "Messages"}>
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
              {search ? `No messages match “${search}”.` : archived ? "Nothing archived." : "No messages. The contact form sends them here."}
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
              </dl>
              <div className="adm-inbox-body">{open.message}</div>
              <div className="adm-inbox-actions">
                <a className="adm-btn" href={`mailto:${open.email}?subject=${encodeURIComponent(`Re: ${open.topic} — UOWD Tech Club`)}`}>
                  Reply by email
                </a>
                <form action={updateMessage}>
                  <input type="hidden" name="id" value={open.id} />
                  <button type="submit" name="intent" value="unread" className="adm-btn adm-btn-ghost">
                    Mark unread
                  </button>
                </form>
                <form action={updateMessage}>
                  <input type="hidden" name="id" value={open.id} />
                  <input type="hidden" name="view" value={open.archived ? "archived" : ""} />
                  <button type="submit" name="intent" value={open.archived ? "restore" : "archive"} className="adm-btn adm-btn-ghost">
                    {open.archived ? "Move to inbox" : "Archive"}
                  </button>
                </form>
                <form action={updateMessage}>
                  <input type="hidden" name="id" value={open.id} />
                  <input type="hidden" name="intent" value="delete" />
                  <input type="hidden" name="view" value={open.archived ? "archived" : ""} />
                  <ConfirmButton label="Delete" confirm="Delete this message for good?" />
                </form>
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
