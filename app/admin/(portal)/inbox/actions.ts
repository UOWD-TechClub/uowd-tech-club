"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/session";
import { logActivity } from "@/lib/cms/activity";
import { getDb } from "@/lib/cms/db";

/** Marks a message read once it is open on screen (components/admin/MarkRead.tsx). */
export async function markRead(id: string) {
  await requireAdmin();
  const db = await getDb();
  await db.prepare("UPDATE messages SET read_at = ? WHERE id = ? AND read_at IS NULL").bind(Date.now(), id).run();
  refresh();
}

/** Mark read or unread, archive or restore, or delete a contact message. */
export async function updateMessage(form: FormData) {
  const admin = await requireAdmin();
  const id = String(form.get("id") ?? "");
  const intent = String(form.get("intent") ?? "");
  const db = await getDb();
  const statements: Record<string, () => Promise<unknown>> = {
    unread: () => db.prepare("UPDATE messages SET read_at = NULL WHERE id = ?").bind(id).run(),
    read: () => db.prepare("UPDATE messages SET read_at = ? WHERE id = ?").bind(Date.now(), id).run(),
    archive: () => db.prepare("UPDATE messages SET archived = 1, read_at = COALESCE(read_at, ?) WHERE id = ?").bind(Date.now(), id).run(),
    restore: () => db.prepare("UPDATE messages SET archived = 0 WHERE id = ?").bind(id).run(),
    delete: () => db.prepare("DELETE FROM messages WHERE id = ?").bind(id).run(),
  };
  const run = statements[intent];
  if (!run) return;
  await run();
  if (intent === "delete") await logActivity(admin.name, "deleted", "a contact message");
  const view = form.get("view") === "archived" ? "?view=archived" : "";
  redirect(intent === "delete" || intent === "archive" || intent === "restore" || intent === "unread" ? `/admin/inbox${view}` : `/admin/inbox?open=${id}`);
}
