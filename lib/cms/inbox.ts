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
};

export async function unreadCount(): Promise<number> {
  const db = await getDb();
  const row = await db
    .prepare("SELECT COUNT(*) AS n FROM messages WHERE read_at IS NULL AND archived = 0")
    .first<{ n: number }>();
  return row?.n ?? 0;
}

export async function listMessages(archived: boolean): Promise<Message[]> {
  const db = await getDb();
  const { results } = await db
    .prepare("SELECT * FROM messages WHERE archived = ? ORDER BY created_at DESC LIMIT 500")
    .bind(archived ? 1 : 0)
    .all<Message>();
  return results;
}

export async function getMessage(id: string): Promise<Message | null> {
  const db = await getDb();
  return db.prepare("SELECT * FROM messages WHERE id = ?").bind(id).first<Message>();
}
