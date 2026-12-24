# UOWD Tech Club

The UOWD Tech Club website: Next.js 16 (App Router, Cache Components),
deployed to Cloudflare Workers with [OpenNext](https://opennext.js.org/cloudflare).

## Develop

```bash
npm install
npm run dev        # http://localhost:3000
```

`next dev` gets the Cloudflare bindings from the `local` environment in
`wrangler.jsonc` (which adds the D1 database, never deployed, and the shared
[development bucket](#uploaded-images)) through
`initOpenNextCloudflareForDev()` in `next.config.ts`; `.dev.vars` sets
`NEXTJS_ENV=development` for it.

## Supabase

The backend is this Next.js app: Server Actions and route handlers, running on
the Worker. Only that server code talks to Supabase, through
`lib/supabase/server.ts`. The admin portal still runs on Cloudflare D1 and moves
over task by task: see `docs/backend-plan.md`.

### Set up your machine

1. Copy `.dev.vars.example` to `.dev.vars` and fill in the development keys. Ask
   the project lead for them; never put them in a commit, pull request or chat.
   If you had a `.dev.vars` before it left git, pulling deletes it: make it again.
2. Only to change the database: create `supabase/.env` with the connection string
   from the dashboard (**Connect → Session pooler**), with the database password
   filled in. Percent-encode special characters in the password.

   ```bash
   SUPABASE_DB_URL=postgresql://postgres.<project>:<password>@<host>:5432/postgres
   ```

| Where | Keys |
| --- | --- |
| `npm run dev`, `npm run preview` | `.dev.vars` |
| The live site | `npx wrangler secret put SUPABASE_URL`, then the same for `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY` |

**Keep these out of `.env` files in the project root.** OpenNext copies every
value in them into the Worker it builds, and the live site would fall back to them
if a secret were missing. Don't add them as plain-text variables in the Cloudflare
dashboard either: every deploy deletes those, and keeps the secrets.

### Change the database

| Command | What it does |
| --- | --- |
| `npm run db:push -- --dry-run` | Lists the migrations that have not been applied. |
| `npm run db:push` | Applies them. |
| `npm run db:types` | Regenerates `lib/supabase/types.ts` from the database. |

Schema changes are always a new file in `supabase/migrations/`, named
`<YYYYMMDDHHMMSS>_<name>.sql`. A new table needs `enable row level security`.

## Uploaded images

Images uploaded in the admin portal are kept in Cloudflare R2 and served at
`/media/<key>`. Each has a row in the Supabase `media` table.

| Bucket | Used by |
| --- | --- |
| `uowd-tech-club-media` | The live site |
| `uowd-tech-club-media-dev` | `npm run dev` and `npm run preview` on every computer |

The development bucket is on Cloudflare and not on your disk, so an image one
person uploads shows for everyone who shares the development database. To use it:

1. Ask the project lead to invite you to the club's Cloudflare account, the one
   named in `wrangler.jsonc` (**Members → Invite members**, role **Workers
   Platform Admin**). A login of your own is not enough.
2. Run `npx wrangler login` once, then restart `npm run dev`.

Until then `npm run dev` still works, but it prints a warning, uploaded images
don't load and new uploads fail. `npm run preview` doesn't start.

The two buckets are made once per Cloudflare account, which needs an R2
subscription (free up to 10 GB):

```bash
npx wrangler r2 bucket create uowd-tech-club-media
npx wrangler r2 bucket create uowd-tech-club-media-dev
```

## Site URL (required for production)

Canonical links, Open Graph and Twitter tags, `sitemap.xml` and `robots.txt`
are built from **`NEXT_PUBLIC_SITE_URL`**, read at build time. Set it to the
site's public origin, with no trailing slash:

```bash
NEXT_PUBLIC_SITE_URL=https://your-domain.example
```

Put it in a `.env.production` file (git-ignored) for local builds, or in
**Workers & Pages → your worker → Settings → Build → Variables** when building
on Cloudflare. Until it is set, those URLs point at `http://localhost:3000`
and the build prints a warning.

## Build and deploy to Cloudflare Workers

Log in to Cloudflare once (opens a browser):

```bash
npx wrangler login
```

Then:

| Command | What it does |
| --- | --- |
| `npm run preview` | Builds with OpenNext and serves the Worker locally in the Workers runtime (`http://localhost:8787`). |
| `npm run deploy` | Builds with OpenNext and deploys the Worker. |
| `npm run upload` | Builds and uploads a new version without promoting it (for gradual rollouts). |
| `npm run cf-typegen` | Regenerates `cloudflare-env.d.ts` after a change to `wrangler.jsonc`. |

`npm run build` is the plain `next build`; the commands above run it for you.

### Setup notes

- **Address**: the test site is at <https://uowd-tech-club.utccloudflare.workers.dev>.
  It uses the development database and the live bucket.
- **Plan**: the site needs Workers Paid ($5 a month). Workers Free allows 10 ms
  of CPU per request, and here a page takes about 70 ms and an event's or
  story's link preview over 700 ms. Tested on a free account in December 2026:
  the first visits worked, then pages were cut off or failed with error 1102.
- **Cache**: the site is fully prerendered and nothing revalidates, so
  `open-next.config.ts` uses the read-only static-assets incremental cache. No
  R2 bucket, queue or D1 tag cache is needed. If pages start using
  `revalidate` or `revalidateTag`, switch to the R2 cache described in the
  [OpenNext caching docs](https://opennext.js.org/cloudflare/caching).
- **Images**: `next/image` is optimised by the Cloudflare Images binding
  (`IMAGES` in `wrangler.jsonc`), serving AVIF, or WebP to browsers without
  AVIF. The binding is billed per unique transformation beyond the free tier.
- **Static file headers**: the Worker does not run in front of static files,
  so their `Cache-Control` and security headers live in `public/_headers`.
- **Windows**: OpenNext warns that Windows is not fully supported and
  recommends WSL. The build and local preview work on Windows for this
  project, but for production deploys WSL, Linux/macOS or a CI build
  (Cloudflare Workers Builds or GitHub Actions) is the safer path.
- **Cache Components**: OpenNext warns that Cache Components are not fully
  supported on Cloudflare yet
  ([opennextjs-cloudflare#1318](https://github.com/opennextjs/opennextjs-cloudflare/pull/1318)).
  Every page of this site is tested working in `npm run preview`.

## Assets

Every raster image in `public/` is AVIF. To add one, convert it first, for
example with sharp: `sharp(input).avif({ quality: 62 }).toFile("out.avif")`
(use `quality: 70, chromaSubsampling: "4:4:4"` for logos and cut-outs). The
two exceptions are generated by the app itself as PNG because the platforms
reading them need it: the Open Graph images (`opengraph-image.tsx` files) and
the Apple touch icon (`app/apple-icon.png`).

## SEO

- `app/sitemap.ts` → `/sitemap.xml` (every page, events and news stories included)
- `app/robots.ts` → `/robots.txt`
- `app/manifest.ts` → `/manifest.webmanifest`
- `lib/metadata.ts` → per-page title, description, canonical URL, Open Graph and Twitter tags
- `opengraph-image.tsx` files → generated 1200×630 link previews for the site, each section, each event and each story
- JSON-LD structured data: Organization and WebSite on the home page, NewsArticle on each story

## Tests

```bash
npm run build
node --test $(git ls-files "*.test.mjs")
```
