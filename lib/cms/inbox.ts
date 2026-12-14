import "server-only";
import { getDb } from "./db";

export type Message = {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  created_at: number;
  read_at: number | null;
  archived: number;
  /** When it was moved to Deleted; null while it is in Inbox or Archived. */
  deleted_at: number | null;
};

/** The Inbox's three lists. */
export type InboxView = "inbox" | "archived" | "deleted";

/** The list a message shows in. */
export const viewOf = (message: Message): InboxView => (message.deleted_at ? "deleted" : message.archived ? "archived" : "inbox");

export async function unreadCount(): Promise<number> {
  const db = await getDb();
  const row = await db
    .prepare("SELECT COUNT(*) AS n FROM messages WHERE read_at IS NULL AND archived = 0 AND deleted_at IS NULL")
    .first<{ n: number }>();
  return row?.n ?? 0;
}

const LISTS: Record<InboxView, string> = {
  inbox: "SELECT * FROM messages WHERE archived = 0 AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 500",
  archived: "SELECT * FROM messages WHERE archived = 1 AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 500",
  // Most recently deleted first.
  deleted: "SELECT * FROM messages WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC LIMIT 500",
};

export async function listMessages(view: InboxView): Promise<Message[]> {
  const db = await getDb();
  const { results } = await db.prepare(LISTS[view]).all<Message>();
  return results;
}

export async function getMessage(id: string): Promise<Message | null> {
  const db = await getDb();
  return db.prepare("SELECT * FROM messages WHERE id = ?").bind(id).first<Message>();
}
