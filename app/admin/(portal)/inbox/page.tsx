import type { Metadata } from "next";
import Link from "next/link";
import { AdminTitle } from "@/components/admin/Brand";
import { ConfirmButton } from "@/components/admin/FormBits";
import { MarkRead } from "@/components/admin/MarkRead";
import { requireAdmin } from "@/lib/auth/session";
import { getMessage, listMessages } from "@/lib/cms/inbox";
import { updateMessage } from "./actions";

export const metadata: Metadata = { title: "Inbox" };

// Reads the session and the database on every request.
export const instant = false;

const when = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dubai" });

export default async function InboxPage({ searchParams }: PageProps<"/admin/inbox">) {
  await requireAdmin();
  const params = await searchParams;
  const archived = params.view === "archived";
  const openId = typeof params.open === "string" ? params.open : undefined;
  const open = openId ? await getMessage(openId) : null;
  const [messages, otherCount] = await Promise.all([listMessages(open ? Boolean(open.archived) : archived), listMessages(!archived).then((list) => list.length)]);
  const showingArchived = open ? Boolean(open.archived) : archived;

  return (
    <div className="adm-split">
      <section aria-labelledby="inbox-title">
        <div className="adm-head">
          <AdminTitle>
            <span id="inbox-title">Inbox</span>
          </AdminTitle>
        </div>
        <nav className="adm-chips" aria-label="Inbox views">
          <Link href="/admin/inbox" className="adm-chip" aria-current={!showingArchived ? "true" : undefined}>
            Inbox <span className="adm-chip-count">{showingArchived ? otherCount : messages.length}</span>
          </Link>
          <Link href="/admin/inbox?view=archived" className="adm-chip" aria-current={showingArchived ? "true" : undefined}>
            Archived <span className="adm-chip-count">{showingArchived ? messages.length : otherCount}</span>
          </Link>
        </nav>
        {messages.length ? (
          <table className="adm-table">
            <thead>
              <tr>
                <th>From</th>
                <th className="adm-hide-sm">Topic</th>
                <th>Received</th>
              </tr>
            </thead>
            <tbody>
              {messages.map((message) => (
                <tr key={message.id} className="adm-row" aria-current={open?.id === message.id ? "true" : undefined}>
                  <td>
                    <span className="adm-status" data-status={message.read_at ? "read" : "unread"} style={{ textTransform: "none", letterSpacing: 0 }}>
                      <Link href={`/admin/inbox?open=${message.id}`} className="adm-row-link" style={{ fontWeight: message.read_at ? 400 : 700 }}>
                        {message.name}
                      </Link>
                    </span>
                    <p className="adm-note" style={{ margin: "4px 0 0 18px", color: "inherit", opacity: 0.75, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 420 }}>
                      {message.message}
                    </p>
                  </td>
                  <td className="adm-hide-sm"><span className="adm-tag">{message.topic}</span></td>
                  <td className="adm-cell-mono">{when.format(message.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="adm-empty">{showingArchived ? "Nothing archived." : "No messages. The contact form sends them here."}</p>
        )}
      </section>

      <section aria-label="Message">
        {open ? (
          <article className="adm-message">
            {!open.read_at && <MarkRead id={open.id} />}
            <h2 className="adm-subtitle">{open.topic}</h2>
            <dl className="adm-dl">
              <dt>From</dt>
              <dd>{open.name}</dd>
              <dt>Email</dt>
              <dd><a href={`mailto:${open.email}`}>{open.email}</a></dd>
              <dt>Received</dt>
              <dd>{when.format(open.created_at)}</dd>
            </dl>
            <div className="adm-message-body">{open.message}</div>
            <div className="adm-actions" style={{ justifyContent: "flex-start" }}>
              <a className="adm-btn" href={`mailto:${open.email}?subject=${encodeURIComponent(`Re: ${open.topic} — UOWD Tech Club`)}`}>Reply by email</a>
              <form action={updateMessage}>
                <input type="hidden" name="id" value={open.id} />
                <button type="submit" name="intent" value="unread" className="adm-btn adm-btn-ghost">Mark unread</button>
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
          </article>
        ) : (
          <p className="adm-empty">Pick a message to read it.</p>
        )}
      </section>
    </div>
  );
}
