"use server";

import { redirect } from "next/navigation";
import { getSupabase, newAuthClient } from "@/lib/supabase/server";
import { createSession, endSession } from "@/lib/auth/session";

export type LoginState = { error?: string; email?: string };

// Supabase Auth's codes for an account that may not sign in. Any other error
// means Supabase Auth itself was down or busy.
const REFUSED = ["invalid_credentials", "user_banned", "email_not_confirmed"];

// After this many failed tries for one email in the window, sign-in is locked
// for that email until the window passes. (Enforced by begin_login in the DB:
// 5 attempts per 15 minutes.)
export async function signIn(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password.", email };

  const supabase = await getSupabase();
  const { data: allowed, error: beginError } = await supabase.rpc("begin_login", { p_email: email });
  if (beginError) throw beginError;
  if (!allowed) {
    return { error: "Too many failed attempts. Wait 15 minutes, then try again.", email };
  }

  const auth = await newAuthClient();
  const { data: authData, error: authError } = await auth.auth.signInWithPassword({ email, password });
  if (authError && !REFUSED.includes(authError.code ?? "")) {
    console.error("[sign-in] Supabase Auth failed", authError);
    // Not the visitor's fault, so take back the try begin_login just counted.
    const { data: counted } = await supabase
      .from("login_attempts")
      .select("id")
      .eq("email", email)
      .order("id", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (counted) await supabase.from("login_attempts").delete().eq("id", counted.id);
    return { error: "Sign-in isn't working right now. Try again in a few minutes.", email };
  }
  if (authError || !authData.user) {
    return { error: "That email and password don't match an admin account.", email };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", authData.user.id)
    .maybeSingle();
  if (profileError) throw profileError;
  if (!profile) {
    return { error: "That email and password don't match an admin account.", email };
  }

  await createSession(profile.id);
  redirect("/admin");
}

export async function signOut() {
  await endSession();
  redirect("/admin/login");
}
