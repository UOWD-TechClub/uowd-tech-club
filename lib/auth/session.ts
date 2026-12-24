import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getSupabase } from "@/lib/supabase/server";
import { canEdit, parseRoles, SECTION_PATHS, type Role } from "./roles";

// Admin sessions: a random token in an HttpOnly cookie, with only its SHA-256
// stored in Supabase. Every admin page and every admin action checks it here, on
// the server (the Data Access Layer pattern), so nothing in the browser can skip it.

export const SESSION_COOKIE = "utc_admin_session";
const SESSION_DAYS = 7;
const DAY = 24 * 60 * 60 * 1000;

export type Admin = { id: string; email: string; name: string; roles: Role[] };

const toHex = (bytes: ArrayBuffer) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");

async function hashToken(token: string) {
  return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)));
}

function newToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function createSession(adminId: string) {
  const supabase = await getSupabase();
  const token = newToken();
  const expires = Date.now() + SESSION_DAYS * DAY;
  const { error } = await supabase.rpc("create_session", {
    p_user_id: adminId,
    p_token_hash: await hashToken(token),
    p_expires_at: new Date(expires).toISOString(),
  });
  if (error) throw error;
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
    const supabase = await getSupabase();
    const { error } = await supabase.from("sessions").delete().eq("token_hash", await hashToken(token));
    if (error) throw error;
  }
  store.delete(SESSION_COOKIE);
}

/** The signed-in admin, or null. Read once per request. */
export const getAdmin = cache(async (): Promise<Admin | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const supabase = await getSupabase();
  const tokenHash = await hashToken(token);
  const now = new Date().toISOString();
  const { data: session, error: sessionError } = await supabase
    .from("sessions")
    .select("user_id")
    .eq("token_hash", tokenHash)
    .gt("expires_at", now)
    .maybeSingle();
  if (sessionError) throw sessionError;
  if (!session) return null;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, email, name, roles")
    .eq("id", session.user_id)
    .maybeSingle();
  if (profileError) throw profileError;
  if (!profile) return null;

  return {
    id: profile.id,
    email: profile.email,
    name: profile.name,
    roles: parseRoles(profile.roles.join(",")),
  };
});

/** The signed-in admin. Anyone else is sent to the sign-in page. */
export async function requireAdmin(): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

/**
 * The signed-in user, when one of their roles may change `section`. Anyone
 * else is sent back to that section's page, where the "no access" dialog
 * opens again (components/admin/AccessGate.tsx). Every action that changes
 * something starts here, so the browser cannot get round it.
 */
export async function requireRole(section: Role): Promise<Admin> {
  const admin = await requireAdmin();
  if (!canEdit(admin.roles, section)) redirect(`${SECTION_PATHS[section]}?denied=${Date.now()}`);
  return admin;
}
