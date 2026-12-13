import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/lib/cms/db";

// Admin sessions: a random token in an HttpOnly cookie, with only its SHA-256
// stored in D1. Every admin page and every admin action checks it here, on the
// server (the Data Access Layer pattern), so nothing in the browser can skip it.

export const SESSION_COOKIE = "utc_admin_session";
const SESSION_DAYS = 7;
const DAY = 24 * 60 * 60 * 1000;

export type Admin = { id: string; email: string; name: string };

const toHex = (bytes: ArrayBuffer) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");

async function hashToken(token: string) {
  return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)));
}

function newToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function createSession(adminId: string) {
  const db = await getDb();
  const token = newToken();
  const now = Date.now();
  const expires = now + SESSION_DAYS * DAY;
  await db.batch([
    db.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now),
    db
      .prepare("INSERT INTO sessions (token_hash, admin_id, created_at, expires_at) VALUES (?, ?, ?, ?)")
      .bind(await hashToken(token), adminId, now, expires),
    db.prepare("UPDATE admins SET last_login_at = ? WHERE id = ?").bind(now, adminId),
  ]);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expires),
  });
}

export async function endSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await hashToken(token)).run();
  }
  store.delete(SESSION_COOKIE);
}

/** The signed-in admin, or null. Read once per request. */
export const getAdmin = cache(async (): Promise<Admin | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = await getDb();
  const row = await db
    .prepare(
      `SELECT admins.id, admins.email, admins.name FROM sessions
       JOIN admins ON admins.id = sessions.admin_id
       WHERE sessions.token_hash = ? AND sessions.expires_at > ?`,
    )
    .bind(await hashToken(token), Date.now())
    .first<Admin>();
  return row ?? null;
});

/** The signed-in admin. Anyone else is sent to the sign-in page. */
export async function requireAdmin(): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}
