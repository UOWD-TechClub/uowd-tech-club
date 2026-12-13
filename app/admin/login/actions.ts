"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/lib/cms/db";
import { DUMMY_HASH, verifyPassword } from "@/lib/auth/password";
import { createSession, endSession } from "@/lib/auth/session";

export type LoginState = { error?: string; email?: string };

// After this many failed tries for one email in the window, sign-in is locked
// for that email until the window passes.
const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

export async function signIn(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password.", email };

  const db = await getDb();
  const since = Date.now() - WINDOW_MS;
  const failures = await db
    .prepare("SELECT COUNT(*) AS n FROM login_attempts WHERE email = ? AND at > ?")
    .bind(email, since)
    .first<{ n: number }>();
  if ((failures?.n ?? 0) >= MAX_FAILURES) {
    return { error: "Too many failed attempts. Wait 15 minutes, then try again.", email };
  }

  const admin = await db
    .prepare("SELECT id, password_hash FROM admins WHERE email = ?")
    .bind(email)
    .first<{ id: string; password_hash: string }>();
  // Check a password even when the email is unknown, so both cases take as long.
  const valid = await verifyPassword(password, admin?.password_hash ?? DUMMY_HASH);
  if (!admin || !valid) {
    await db.batch([
      db.prepare("INSERT INTO login_attempts (email, at) VALUES (?, ?)").bind(email, Date.now()),
      db.prepare("DELETE FROM login_attempts WHERE at < ?").bind(since),
    ]);
    return { error: "That email and password don't match an admin account.", email };
  }

  await db.prepare("DELETE FROM login_attempts WHERE email = ?").bind(email).run();
  await createSession(admin.id);
  redirect("/admin");
}

export async function signOut() {
  await endSession();
  redirect("/admin/login");
}
