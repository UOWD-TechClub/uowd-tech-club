# Backend plan: 3 phases, 4 tasks each

By the end of phase 3 the site runs on Supabase (database and sign-in) and
Cloudflare R2 (uploaded images), is deployed, and has no placeholder data left.

## Where the project is today

The frontend is already connected to a working backend. It runs on Cloudflare
D1 with its own password system, so **most of this work is moving that backend
to Supabase, not writing one from nothing**. The screens and forms stay as they are.

| Part | Today | Work needed |
| --- | --- | --- |
| Events, news, gallery, teams (public pages and admin editors) | Working, stored in D1 | Move storage to Supabase |
| Admin sign-in, users, roles, settings | Working, own password hashing in D1 | Move accounts to Supabase Auth |
| Contact form and admin inbox | Working, stored in D1 | Move storage to Supabase |
| Image uploads | Code written for R2; no evidence of a real bucket yet | Create buckets, move the image records to Supabase |
| Newsletter sign-up on the News page | Fake: the address is thrown away | Build it |
| Admin overview | Shows sample messages and activity while empty | Remove the samples |
| Footer links, event registration links | Placeholders (`#`, `google.com`) | Real links from the club |
| About page history, hero text, contact FAQ | Written in the code, no admin screen | Stays in the code |

Types and lint are clean on `main`. `npm test` currently fails 35 of 154 tests,
all in the frontend. The cause has not been traced, and an out-of-date build may
explain some. Run `npm run build` and then the tests before you start, and note
which ones fail, so you can tell old failures from your own.

## How it fits together

```text
Browser ── pages, forms ──> Next.js on Cloudflare Workers (this repo)
                              ├─ Server Actions and route handlers = the Node.js server
                              ├─ Supabase: Postgres + Auth   (secret key, server only)
                              └─ R2 bucket: uploaded images, served at /media/<key>
```

Decisions already made, with the reason for each:

- **No separate Express server.** Next.js Server Actions already do that job in
  this repo, and every admin form already calls one.
- **The browser never talks to Supabase.** Only server code does, after
  `requireRole()` has checked the user. Row Level Security is on with no
  policies, so the public key can read nothing.
- **Supabase Auth holds accounts and passwords; our session cookie stays.**
  Supabase's usual Next.js setup refreshes its session in `proxy.ts`. OpenNext,
  which runs this site on Cloudflare, calls that experimental and unsupported.
  Keeping our cookie avoids it, and a removed user is still signed out at once.
- **Each section stays one JSON document** (events, news, gallery, teams). The
  editors, drafts and Publish button are built around that shape. Separate
  tables would mean rewriting them for no visible gain.
- **Images already in `public/images` stay there.** Only uploads go to R2.
  Uploads skip Next's image optimiser, so moving the built-in ones would make
  pages slower.

## Who does what

Task numbers are the order of work: 1.1, then 1.2, and so on to 3.4. Each person
keeps one workstream (column) throughout, so they stay in files they already know.

| | 1: Data | 2: Accounts | 3: Images and hosting | 4: Messages |
| --- | --- | --- | --- | --- |
| **Phase 1: foundations** | 1.1 Supabase project, schema, server client | 1.2 Sign-in on Supabase Auth | 1.3 R2 buckets, uploads, first deploy | 1.4 Contact form and inbox |
| **Phase 2: connect the screens** | 2.1 Events, news, gallery, teams | 2.2 Users and settings | 2.3 Import existing content, image clean-up | 2.4 Newsletter, activity log, overview |
| **Phase 3: finish and launch** | 3.1 Production database, remove D1 | 3.2 Access and key checks | 3.4 Domain, go-live, final test | 3.3 Form protection, real links |

A phase ends when all four tasks are merged into `main` and the admin portal still
works. D1 (Cloudflare's database) stays connected until 3.1, so unfinished
parts keep working meanwhile.

**Everyone, first:** read `AGENTS.md`. This Next.js version differs from most
tutorials, and its guides are in `node_modules/next/dist/docs/`.

## How we work: one branch and one pull request per task

Tasks are done one at a time. The next one starts only when the one before it has
been merged, so everyone builds on finished work.

1. **Wait for your turn.** The project lead says when the previous task is merged.
2. **Branch from the latest `main`**, using the name in the table:

   ```bash
   git checkout main
   git pull
   npm install
   git checkout -b phase1/1.2-admin-sign-in
   ```

3. **Commit and push to your branch only**, never to `main`:
   `git push -u origin phase1/1.2-admin-sign-in`
4. **Check it before you ask for a merge.** Everything under your task's "Done
   when" works, and `npx tsc --noEmit`, `npm run lint` and `npm run build` pass.
5. **Open a pull request into `main`**, titled with the task number and name. Say
   what changed, how you tested it, and anything the next person must know.
6. **The project lead reviews and merges it**, then tells the next person to start.
   Fix review comments on the same branch; the pull request updates itself.

Keys never go in a commit, a pull request or the group chat, as the repo is
public. Task 1.1 sends the development keys to each person privately.

| Order | Branch |
| --- | --- |
| 1.1 | `phase1/1.1-database-setup` |
| 1.2 | `phase1/1.2-admin-sign-in` |
| 1.3 | `phase1/1.3-image-uploads` |
| 1.4 | `phase1/1.4-contact-inbox` |
| 2.1 | `phase2/2.1-site-content` |
| 2.2 | `phase2/2.2-users-settings` |
| 2.3 | `phase2/2.3-import-content` |
| 2.4 | `phase2/2.4-newsletter-overview` |
| 3.1 | `phase3/3.1-production-database` |
| 3.2 | `phase3/3.2-access-checks` |
| 3.3 | `phase3/3.3-form-protection-links` |
| 3.4 | `phase3/3.4-go-live` |

---

## Phase 1: foundations

### 1.1 Supabase project, schema and server client

Every other task builds on this one.

1. **Before any key exists:** this repo is public and `.dev.vars` is tracked by
   git. Run `git rm --cached .dev.vars`, add it to `.gitignore`, and commit a
   `.dev.vars.example` with names but no values.
2. Create a **development** Supabase project in the region closest to Dubai.
   Turn off public sign-ups under Authentication.
3. Add `@supabase/supabase-js` and the Supabase CLI. Put the schema below in
   `supabase/migrations/` and apply it with `supabase db push`.
4. Write `lib/supabase/server.ts` (starting with `import "server-only"`):
   - `getSupabase()` uses the secret key, for all database work.
   - `newAuthClient()` uses the publishable key, makes a **new client on every
     call**, and has `persistSession` and `autoRefreshToken` off. Signing in on
     the shared client would switch it to that user, and its queries would then
     be refused.
5. Generate the database types, and document setup in `README.md`.

| Variable | Where it goes |
| --- | --- |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` | `.env.local` for `npm run dev`; `.dev.vars` for `npm run preview`; `wrangler secret put` for the live site |

Never give these names a `NEXT_PUBLIC_` prefix: that sends the value to the browser.

**Done when:** a teammate can clone the repo, follow the README and read from the
development database, and a query with the publishable key is refused.

### 1.2 Sign-in on Supabase Auth

**Files:** `app/admin/login/actions.ts`, `lib/auth/session.ts`, `scripts/create-admin.mjs`

1. `signIn`: check the password with `newAuthClient().auth.signInWithPassword()`,
   then require a `profiles` row, then call `createSession()`. Keep the error
   messages and the lock after 5 failed tries in 15 minutes (`login_attempts`).
2. `session.ts`: read and write `sessions` and `profiles` in Supabase. Keep the
   exported functions and the `Admin` type the same, so no page has to change.
3. `create-admin.mjs`: create the user with `auth.admin.createUser()`
   (`email_confirm: true`) plus a `profiles` row, or reset an existing password.
   Make it ask for confirmation before touching production.

Until 2.2 is finished, the Users and Settings pages still use the old D1 accounts.

**Done when:** you can sign in and out, a wrong password is refused, the sixth try
is locked, a Supabase user with no profile cannot get in, and deleting a user
signs them out on their next click.

### 1.3 R2 buckets, uploads and a first deploy

**Files:** `wrangler.jsonc`, `app/admin/upload/route.ts`, `app/media/[...key]/route.ts`, new `lib/media/bucket.ts`

1. Create `uowd-tech-club-media` (live) and `uowd-tech-club-media-dev`. Set up the
   `MEDIA` binding so local work uses the development bucket remotely
   (`preview_bucket_name` and `remote: true`). Otherwise each person's uploads
   stay on their own laptop while the database is shared, and everyone else sees
   broken images. Check this first, with two laptops.
2. Move `getMediaBucket()` out of `lib/cms/db.ts` into `lib/media/bucket.ts`.
3. Upload route: save the image record in the Supabase `media` table. If that
   fails, delete the file again. Keep the type, 8 MB, role and origin checks.
4. Deploy to the free `workers.dev` address, using the development database, to
   find hosting problems now and not in phase 3. The README advises WSL or CI over
   Windows for deploys. Images uploaded locally won't show there, as the live
   Worker uses the other bucket.

**Done when:** an image uploaded on one laptop shows on another, an oversized or
non-image file is refused, and the deployed site loads every page.

### 1.4 Contact form and inbox

**Files:** `components/contact/actions.ts`, `lib/cms/inbox.ts`, `app/admin/(portal)/inbox/actions.ts`

1. Save contact messages to Supabase, keeping the current checks and errors.
2. Move the inbox: list, open, unread count, read and unread, archive, restore,
   delete, undelete, delete for good. Only a message already in Deleted may be
   deleted for good.
3. Convert dates and `archived` to the types the pages expect inside `inbox.ts`,
   so the inbox, the overview and the sidebar's unread count don't change.

**Done when:** a message sent from `/contact` appears in the inbox, every inbox
button works in all three views, and the sidebar's unread count stays right.

---

## Phase 2: connect the screens

### 2.1 Events, news, gallery and teams

**Files:** `lib/cms/content.ts`

All four editors and every public page go through this one file. Keep its
exported functions the same and the pages need no edits.

1. Move `readRow`, `writeRow` and `readStaged` to Supabase. A save must update
   only where `version` still matches, and throw `ContentConflictError` when no
   row changed. A first save that hits a duplicate key (error `23505`) is the
   same conflict.
2. `readStaged` finds unpublished changes by comparing JSON text. Postgres `jsonb`
   reorders keys, so compare in a way that ignores key order, or the portal will
   report changes that aren't there.
3. Keep the fallback to built-in content when the database can't be reached.

**Done when:** for each section, an edit saves and shows on the public page (after
Publish for events, news and gallery; Teams goes live on save). Drafts stay
hidden. Two people saving the same section get the conflict message. The homepage
events, `/sitemap.xml` and link preview images still work.

### 2.2 Users and settings

**Files:** `app/admin/(portal)/admins/actions.ts`, `app/admin/(portal)/admins/page.tsx`, `lib/auth/password.ts`

1. Add a user: create the Supabase Auth user, then the profile. If the profile
   fails, delete the Auth user so no half-made account is left.
2. Remove a user with `auth.admin.deleteUser()`; profile and sessions go with it.
   Keep the rules that nobody removes themselves or changes their own roles.
3. Settings: check the current password with `newAuthClient()`, then change it
   with `auth.admin.updateUserById()`. Sign that user out everywhere else.
4. Delete `lib/auth/password.ts`, moving `MIN_PASSWORD_LENGTH` somewhere that stays.

**Done when:** an admin can add, re-role and remove a user; a new user can sign
in; and a changed password works, the old one doesn't, and other devices are
signed out.

### 2.3 Import existing content, and image clean-up

**Files:** new `scripts/import-content.mjs`, new `app/admin/media/clean/route.ts`

1. Import what has already been edited locally. Navnisha's local D1 has saved
   teams, staged events and news, and 10 uploads, so the export has to run on
   that laptop. Copy the images to R2 under the same keys, with their `media` rows.
2. Make the script safe to run twice and able to target production: 3.1 reuses it.
3. Add an admin-only route that deletes images over 7 days old that no section
   uses. Search **both** the live and staged copies, and list what would go before
   deleting anything. Nothing removes unused uploads today.

**Done when:** every imported section and image matches the original laptop, a
second run changes nothing, and the clean-up removes an unused test image but
keeps one used only in an unpublished draft.

### 2.4 Newsletter, activity log and overview

**Files:** `components/news/DigestSignup.tsx`, new `components/news/actions.ts`, `lib/cms/activity.ts`, `app/admin/(portal)/page.tsx`, `components/admin/overviewSamples.ts`

1. Newsletter: add a server action that checks the address and saves it in
   `subscribers`. Someone already subscribed gets the same success message, so the
   form never reveals who is on the list. Replace the "Sign-ups open soon" text.
2. Move the activity log to Supabase, still keeping the last 500 entries. Keep
   `logActivity()` the same, as every editor calls it.
3. Delete `overviewSamples.ts`. The overview already has its own empty messages.

**Done when:** a newsletter sign-up appears in the table once, changes made in
each section show under Recent activity, and a fresh database shows an empty
overview with no invented names.

---

## Phase 3: finish and launch

### 3.1 Production database, and removing D1

1. Create the **production** Supabase project, apply the same migrations and
   create the first admin. Set up backups: the free plan has none.
2. Load the real launch content with the script from 2.3, and copy the images it
   uses to the live bucket.
3. Put the launch content in the built-in files too (`eventData.ts` and the
   others in `lib/cms/defaults.ts`). Visitors see those if Supabase is
   unreachable, and today that means placeholder events.
4. Once nothing uses it, remove D1: `lib/cms/db.ts`, `migrations/`,
   `scripts/seed-inbox.sql`, the binding in `wrangler.jsonc` and the
   `db:migrate:*` scripts. Run `npm run cf-typegen` and update the README.

**Done when:** searching the code for `getDb` and `d1_databases` finds nothing, the
site runs on production data, and a backup has been restored once as a test.

### 3.2 Access and key checks

1. Try every save, publish, delete and upload while signed out and as each of the
   six roles. Each must be refused unless the role allows it. Record it as a table.
2. Check that no key is in git history or in the browser's JavaScript, and that
   the publishable key is refused on every table.
3. Read through the code from the other three workstreams with fresh eyes, and fix
   what turns up with its owner.

**Done when:** the access table is complete with no surprises, and both key checks
are clean.

### 3.3 Form protection and real links

**Files:** `components/contact/`, `components/news/`, `components/site/Footer.tsx`, one new migration

1. Limit how often one visitor can send the contact and newsletter forms, and add
   a hidden trap field for bots. This needs one small new table, in the
   development and production databases.
2. Replace the footer links in `Footer.tsx`. Set the registration links in the
   admin portal, on the production content.

**Done when:** repeated form sends are stopped without blocking a normal visitor,
and no placeholder link is left.

### 3.4 Domain, go-live and the final test

1. Set the production secrets and `NEXT_PUBLIC_SITE_URL`, and connect the domain.
2. Write the deploy steps in the README (from WSL or CI), so anyone on the team
   can do it. Open the pull request, and deploy from `main` once it is merged.
3. Practise going back to the previous version once, before you need to.
4. Test the live site on a phone and a laptop: every page, one edit in each
   section, one upload, one contact message, one newsletter sign-up.
5. After launch, watch the Worker's logs for errors for a few days.

**Done when:** the site is live on its own domain, its sitemap and link previews
show that domain, and someone outside the team has used it without hitting a
problem.

---

## Two rules that prevent most problems

- Stay in your task's files. If you must change something else, say so in the pull
  request.
- Schema changes are always a **new** migration file. Never edit one that has been
  applied, and never change tables by hand in the dashboard.

## Schema

Tested on Postgres: stale saves are refused, the public key is refused, a user
needs at least one role, and deleting a user removes their profile and sessions.

```sql
create type public.portal_role as enum ('admin', 'teams', 'events', 'news', 'gallery', 'inbox');

-- One row per portal user. Supabase Auth owns the email login and password.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique check (email = lower(email)),
  name text not null check (char_length(name) between 1 and 80),
  roles public.portal_role[] not null check (cardinality(roles) > 0),
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);

-- Only the SHA-256 of each session token is stored.
create table public.sessions (
  token_hash text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index sessions_user on public.sessions (user_id);

create table public.login_attempts (
  id bigint generated always as identity primary key,
  email text not null,
  at timestamptz not null default now()
);
create index login_attempts_email on public.login_attempts (email, at);

-- One JSON document per section, plus a ":staged" working copy.
create table public.content (
  key text primary key check (key in (
    'events', 'news', 'gallery', 'teams',
    'events:staged', 'news:staged', 'gallery:staged'
  )),
  value jsonb not null,
  version integer not null default 1,
  updated_at timestamptz not null default now(),
  updated_by text
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) <= 120),
  email text not null check (char_length(email) <= 200),
  topic text not null,
  message text not null check (char_length(message) <= 5000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  archived boolean not null default false,
  deleted_at timestamptz
);
create index messages_list on public.messages (archived, created_at desc);

create table public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and char_length(email) <= 200),
  created_at timestamptz not null default now(),
  unsubscribed_at timestamptz
);

create table public.activity (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  admin text not null,
  action text not null,
  target text not null
);

-- One row per image in the R2 bucket, under the same key.
create table public.media (
  key text primary key,
  name text not null,
  content_type text not null,
  size integer not null,
  width integer,
  height integer,
  uploaded_at timestamptz not null default now(),
  uploaded_by text not null
);

-- The browser never talks to Supabase. RLS is on with no policies, so the
-- publishable key can read and write nothing; the server uses the secret key.
alter table public.profiles enable row level security;
alter table public.sessions enable row level security;
alter table public.login_attempts enable row level security;
alter table public.content enable row level security;
alter table public.messages enable row level security;
alter table public.subscribers enable row level security;
alter table public.activity enable row level security;
alter table public.media enable row level security;
revoke all on all tables in schema public from anon, authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;
```
