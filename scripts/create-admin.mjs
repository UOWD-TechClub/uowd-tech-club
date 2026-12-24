#!/usr/bin/env node
// Creates an admin account for the admin portal, or resets an existing
// user's password. There is no sign-up page: the first admin is made here,
// and admins can add other users, each with their roles, from the portal's
// Users page. Accounts made here have the admin role (every section); a
// password reset keeps the roles the user already has.
//
//   npm run admin:create -- --email you@example.com --name "Your Name"            (local/dev Supabase)
//   npm run admin:create -- --email you@example.com --name "Your Name" --remote   (production Supabase)
//
// SUPABASE_URL and SUPABASE_SECRET_KEY come from .dev.vars, or with --remote from the shell. The
// password is asked for (hidden), or taken from ADMIN_PASSWORD. Never commit secrets.

import { createClient } from "@supabase/supabase-js";
import { existsSync, readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { parseEnv } from "node:util";

function arg(name) {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl.stdoutMuted = true;
    rl._writeToOutput = (text) => {
      if (!rl.stdoutMuted || text.includes(question)) rl.output.write(text);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

async function confirm(question) {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  const answer = await new Promise((resolve) => rl.question(question, resolve));
  rl.close();
  return answer.trim().toLowerCase() === "yes";
}

const email = arg("email")?.trim().toLowerCase();
const name = arg("name")?.trim();
const remote = process.argv.includes("--remote");

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name) {
  console.error('Usage: npm run admin:create -- --email you@example.com --name "Your Name" [--remote]');
  process.exit(1);
}

// Without --remote, the shell's keys are ignored: they may be production's, left
// over from an earlier run, and only --remote asks before it writes.
let keys = process.env;
if (!remote) keys = existsSync(".dev.vars") ? parseEnv(readFileSync(".dev.vars", "utf8")) : {};
const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: secretKey } = keys;
if (!url || !secretKey) {
  console.error(
    `Missing SUPABASE_URL or SUPABASE_SECRET_KEY. Set them in ${remote ? "the shell, to the live project's values" : ".dev.vars (see the README)"}.`,
  );
  process.exit(1);
}

if (remote) {
  const ok = await confirm(
    `About to create/reset an admin in the PRODUCTION Supabase project (${url}). Type "yes" to continue: `,
  );
  if (!ok) {
    console.error("Aborted.");
    process.exit(1);
  }
}

const password = process.env.ADMIN_PASSWORD ?? (await askHidden("Password (at least 10 characters): "));
if (password.length < 10) {
  console.error("The password must be at least 10 characters.");
  process.exit(1);
}

const supabase = createClient(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

// Find an existing auth user by email (scan pages; admin list is small in this project).
async function findUserByEmail(targetEmail) {
  let page = 1;
  for (;;) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const found = data.users.find((u) => u.email?.toLowerCase() === targetEmail);
    if (found) return found;
    if (data.users.length < 200) return null;
    page += 1;
  }
}

const existing = await findUserByEmail(email);
let userId;
let roles = ["admin"];
if (existing) {
  const { data: profile, error: rolesError } = await supabase.from("profiles").select("roles").eq("id", existing.id).maybeSingle();
  if (rolesError) throw rolesError;
  if (profile) roles = profile.roles;
  const { error } = await supabase.auth.admin.updateUserById(existing.id, { password, email_confirm: true });
  if (error) throw error;
  userId = existing.id;
} else {
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw error;
  userId = data.user.id;
}

// Upsert the portal profile. Resets sign existing sessions out.
const { error: profileError } = await supabase.from("profiles").upsert(
  { id: userId, email, name, roles },
  { onConflict: "id" },
);
if (profileError) throw profileError;

const { error: sessionError } = await supabase.from("sessions").delete().eq("user_id", userId);
if (sessionError) throw sessionError;

console.log(`${email} is ready ${remote ? "on the live site" : "in the .dev.vars project"} (roles: ${roles.join(", ")}). Sign in at /admin/login.`);
