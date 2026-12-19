import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import type { Database } from "./types";

// Supabase, for server code only: the browser never talks to it. The keys are
// Worker secrets (`.dev.vars` locally), read from the Cloudflare context and
// not from `.env` files, which OpenNext copies into the Worker it builds.

type Keys = Pick<CloudflareEnv, "SUPABASE_URL" | "SUPABASE_PUBLISHABLE_KEY" | "SUPABASE_SECRET_KEY">;

async function connect(key: "SUPABASE_PUBLISHABLE_KEY" | "SUPABASE_SECRET_KEY") {
  const env: Partial<Keys> = (await getCloudflareContext({ async: true })).env;
  const url = env.SUPABASE_URL;
  const secret = env[key];
  if (!url || !secret) {
    throw new Error(`SUPABASE_URL or ${key} is not set. Locally, add it to .dev.vars; on the live site, use \`wrangler secret put\`.`);
  }
  return createClient<Database>(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

/** The database, with full access: check the user's role first. Never sign a user in on it (see newAuthClient). */
export const getSupabase = cache(() => connect("SUPABASE_SECRET_KEY"));

/**
 * A client for checking one email and password. New on every call, because
 * signing in switches a client to that user, and its queries would then be
 * refused.
 */
export const newAuthClient = () => connect("SUPABASE_PUBLISHABLE_KEY");
