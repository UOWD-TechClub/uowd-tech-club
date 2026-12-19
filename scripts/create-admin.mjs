#!/usr/bin/env node
// Creates an admin account for the admin portal, or resets an existing
// admin's password. There is no sign-up page: the first admin is made here,
// and admins can add other users, each with their roles, from the portal's
// Users page. Accounts made here have the admin role (every section).
//
//   npm run admin:create -- --email you@example.com --name "Your Name"            (local database)
//   npm run admin:create -- --email you@example.com --name "Your Name" --remote   (the live site)
//
// The password is asked for (hidden), or taken from ADMIN_PASSWORD.

import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";

// Mirrors lib/auth/password.ts.
const ITERATIONS = 100_000;
const toBase64 = (bytes) => Buffer.from(bytes).toString("base64");

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERATIONS }, key, 256);
  return `pbkdf2$${ITERATIONS}$${toBase64(salt)}$${toBase64(new Uint8Array(bits))}`;
}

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

const email = arg("email")?.trim().toLowerCase();
const name = arg("name")?.trim();
const remote = process.argv.includes("--remote");

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name) {
  console.error('Usage: npm run admin:create -- --email you@example.com --name "Your Name" [--remote]');
  process.exit(1);
}

const password = process.env.ADMIN_PASSWORD ?? (await askHidden("Password (at least 10 characters): "));
if (password.length < 10) {
  console.error("The password must be at least 10 characters.");
  process.exit(1);
}

const quote = (value) => `'${String(value).replace(/'/g, "''")}'`;
const hash = await hashPassword(password);
const sql =
  `INSERT INTO admins (id, email, name, password_hash, created_at) VALUES (${quote(randomUUID())}, ${quote(email)}, ${quote(name)}, ${quote(hash)}, ${Date.now()}) ` +
  `ON CONFLICT(email) DO UPDATE SET name = excluded.name, password_hash = excluded.password_hash; ` +
  // A reset password signs the admin out everywhere.
  `DELETE FROM sessions WHERE admin_id = (SELECT id FROM admins WHERE email = ${quote(email)});`;

// Through a file, so no shell gets to reinterpret the quotes in the SQL.
const dir = mkdtempSync(join(tmpdir(), "utc-admin-"));
const file = join(dir, "create-admin.sql");
writeFileSync(file, sql);
try {
  execFileSync("npx", ["wrangler", "d1", "execute", "DB", "--env", "local", remote ? "--remote" : "--local", `--file=${file}`, "--yes"], {
    stdio: ["ignore", "ignore", "inherit"],
    shell: process.platform === "win32",
  });
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log(`Admin ${email} is ready${remote ? " on the live site" : " in the local database"}. Sign in at /admin/login.`);
