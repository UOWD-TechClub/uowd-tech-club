import "server-only";
import { getDb } from "./db";

// A short log of what admins changed, shown on the portal's overview.

export type ActivityEntry = { id: number; at: number; admin: string; action: string; target: string };

export async function logActivity(admin: string, action: string, target: string) {
  try {
    const db = await getDb();
    await db.batch([
      db.prepare("INSERT INTO activity (at, admin, action, target) VALUES (?, ?, ?, ?)").bind(Date.now(), admin, action, target),
      // Keep the last 500 entries.
      db.prepare("DELETE FROM activity WHERE id <= (SELECT MAX(id) FROM activity) - 500"),
    ]);
  } catch (error) {
    // The change itself has been saved; a missing log line is not worth failing it.
    console.error("[activity] could not log", error);
  }
}

export async function recentActivity(limit = 12): Promise<ActivityEntry[]> {
  const db = await getDb();
  const { results } = await db
    .prepare("SELECT id, at, admin, action, target FROM activity ORDER BY id DESC LIMIT ?")
    .bind(limit)
    .all<ActivityEntry>();
  return results;
}
