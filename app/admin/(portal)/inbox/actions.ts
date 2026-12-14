"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getAdmin, requireRole } from "@/lib/auth/session";
import { canEdit } from "@/lib/auth/roles";
import { logActivity } from "@/lib/cms/activity";
import { getDb } from "@/lib/cms/db";

/** Marks a message read once it is open on screen (components/admin/MarkRead.tsx). */
// Opening a message is not a change of its own: for someone without the
// inbox role it stays unread, with no dialog.
export async function markRead(id: string) {
  const admin = await getAdmin();
  if (!admin || !canEdit(admin.roles, "inbox")) return;
  const db = await getDb();
  await db.prepare("UPDATE messages SET read_at = ? WHERE id = ? AND read_at IS NULL").bind(Date.now(), id).run();
  refresh();
}

/**
 * Mark a contact message read or unread, archive it or bring it back,
 * delete it (to the Deleted view), restore it from there, or delete it for good.
 */
export async function updateMessage(form: FormData) {
  const admin = await requireRole("inbox");
  const id = String(form.get("id") ?? "");
  const intent = String(form.get("intent") ?? "");
  const db = await getDb();
  const statements: Record<string, () => Promise<unknown>> = {
    unread: () => db.prepare("UPDATE messages SET read_at = NULL WHERE id = ?").bind(id).run(),
    read: () => db.prepare("UPDATE messages SET read_at = ? WHERE id = ?").bind(Date.now(), id).run(),
    archive: () => db.prepare("UPDATE messages SET archived = 1, read_at = COALESCE(read_at, ?) WHERE id = ?").bind(Date.now(), id).run(),
    restore: () => db.prepare("UPDATE messages SET archived = 0 WHERE id = ?").bind(id).run(),
    // Deleting keeps the message, in Deleted; restoring puts it back in
    // Inbox or Archived, wherever it was.
    delete: () => db.prepare("UPDATE messages SET deleted_at = ? WHERE id = ?").bind(Date.now(), id).run(),
    undelete: () => db.prepare("UPDATE messages SET deleted_at = NULL WHERE id = ?").bind(id).run(),
    // Only a message already in Deleted can be deleted for good.
    purge: () => db.prepare("DELETE FROM messages WHERE id = ? AND deleted_at IS NOT NULL").bind(id).run(),
  };
  const run = statements[intent];
  if (!run) return;
  await run();
  if (intent === "delete") await logActivity(admin.name, "deleted", "a contact message");
  if (intent === "purge") await logActivity(admin.name, "deleted for good", "a contact message");
  // Back to the list it was opened from, except "read", which keeps it open.
  const from = String(form.get("view") ?? "");
  const view = from === "archived" || from === "deleted" ? `?view=${from}` : "";
  redirect(intent === "read" ? `/admin/inbox?open=${id}` : `/admin/inbox${view}`);
}
