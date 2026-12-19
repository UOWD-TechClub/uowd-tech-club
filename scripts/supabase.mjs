#!/usr/bin/env node
// Runs the Supabase CLI against the database in supabase/.env, so nobody has
// to log in to Supabase or link the project.
//
//   npm run db:push                 apply new migrations
//   npm run db:push -- --dry-run    only list them
//   npm run db:types                regenerate lib/supabase/types.ts

import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const cli = fileURLToPath(new URL("../node_modules/supabase/dist/supabase.js", import.meta.url));
const envFile = fileURLToPath(new URL("../supabase/.env", import.meta.url));
const typesFile = fileURLToPath(new URL("../lib/supabase/types.ts", import.meta.url));

if (existsSync(envFile)) process.loadEnvFile(envFile);
const url = process.env.SUPABASE_DB_URL;
if (!url) {
  console.error("Set SUPABASE_DB_URL in supabase/.env (see the README).");
  process.exit(1);
}

const [command, ...flags] = process.argv.slice(2);
const run = (args, stdout) =>
  execFileSync(process.execPath, [cli, ...args, `--remote=${url}`], { cwd: root, stdio: ["inherit", stdout, "inherit"], encoding: "utf8" });

try {
  if (command === "push") run(["db", "push", ...flags], "inherit");
  else if (command === "types") writeFileSync(typesFile, run(["gen", "types", "--schema", "public"], "pipe"));
  else {
    console.error("Usage: node scripts/supabase.mjs push|types");
    process.exit(1);
  }
} catch (error) {
  // The CLI has printed what went wrong. The error itself is not shown: its
  // message has the connection string, password included.
  process.exit(error.status ?? 1);
}
