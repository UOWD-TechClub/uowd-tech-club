import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Search } from "lucide-react";
import { AdminTitle } from "@/components/admin/Brand";
import { EventArrow } from "@/components/events/EventCard";
import { FilterSelect } from "@/components/admin/FilterSelect";
import { HighlightsLightbox } from "@/components/admin/HighlightsLightbox";
import { StoryLightbox } from "@/components/admin/StoryLightbox";
import { formatNewsDate, storyHref } from "@/components/news/newsContent";
import { sectionsToMarkup } from "@/lib/admin/storyMarkup";
import { requireAdmin } from "@/lib/auth/session";
import { readStaged } from "@/lib/cms/content";
import { publishNews } from "./actions";

export const metadata: Metadata = { title: "News" };

// Reads the session and the database on every request.
export const instant = false;

const FILTERS = [
  { key: "all", label: "All" },
  { key: "drafts", label: "Drafts" },
  { key: "published", label: "Published" },
] as const;

type Filter = (typeof FILTERS)[number]["key"];

// All shows this many stories at first, and Load more stories adds as many
// again, as the Gallery page does with its rows.
const PAGE_SIZE = 6;

export default async function AdminNewsPage({ searchParams }: PageProps<"/admin/news">) {
  await requireAdmin();
  const params = await searchParams;
  // The admin copy: what Done and Save draft saved, live or not yet.
  const { doc: news, version, pending } = await readStaged("news");
  // ?view=highlights opens the page highlights in their lightbox.
  const highlights = params.view === "highlights";
  const filter: Filter = FILTERS.some(({ key }) => key === params.filter) ? (params.filter as Filter) : "all";
  const search = typeof params.q === "string" ? params.q.trim() : "";
  const edit = typeof params.edit === "string" ? params.edit : undefined;
  const matches = (key: Filter) => (story: (typeof news.stories)[number]) =>
    key === "all" || (key === "drafts" ? story.status === "draft" : story.status !== "draft");
  // The search narrows every filter, so the counts in the dropdown follow it.
  const needle = search.toLowerCase();
  const found = needle
    ? news.stories.filter((story) => [story.title, story.kicker, story.author, story.summary].some((value) => value.toLowerCase().includes(needle)))
    : news.stories;
  const matching = found.filter(matches(filter));
  // ?show=<n>: how many All shows, after Load more stories.
  const paged = filter === "all";
  const requested = Number(params.show);
  const count = paged ? Math.max(PAGE_SIZE, Number.isFinite(requested) ? Math.floor(requested) : PAGE_SIZE) : matching.length;
  const shown = matching.slice(0, count);
  const hasMore = shown.length < matching.length;
  // ?edit=<slug> opens that story in the lightbox, ?edit=new a blank one.
  const editing = edit && edit !== "new" ? news.stories.find((story) => story.slug === edit) : undefined;
  const open = edit === "new" || Boolean(editing);
  const keep = (extra: Record<string, string> = {}) =>
    new URLSearchParams({
      ...(filter !== "all" ? { filter } : {}),
      ...(search ? { q: search } : {}),
      ...(paged && count > PAGE_SIZE ? { show: String(count) } : {}),
      ...extra,
    }).toString();
  const closeHref = keep() ? `/admin/news?${keep()}` : "/admin/news";

  // The heading, with the save status and Publish on its right. Publish puts
  // the admin copy of the news, stories and page highlights, on the website.
  const head = (
    <div className="adm-head">
      <AdminTitle>
        <span id="news-title">News</span>
      </AdminTitle>
      <form action={publishNews} className="adm-head-end">
        <span className="adm-status-text" data-dirty={pending || undefined}>
          {pending ? "● Unpublished changes" : params.published ? "✓ Published" : "Up to date"}
        </span>
        <button type="submit" className="adm-btn" disabled={!pending}>
          Publish
        </button>
      </form>
    </div>
  );

  return (
    <>
      <section aria-labelledby="news-title">
        {head}
        {params.deleted && <p className="adm-flash" style={{ marginBottom: 20 }}>Story deleted. Press Publish to take it off the website.</p>}
        {params.published && <p className="adm-flash" style={{ marginBottom: 20 }}>Published. The website shows the news now.</p>}
        {params.conflict && <p className="adm-error" role="alert" style={{ marginBottom: 20 }}>Someone else changed the live news. Reload, then publish again.</p>}
        {params.saved && <p className="adm-flash" style={{ marginBottom: 20 }}>Story saved. Press Publish to put it on the website.</p>}
        {params.highlights && <p className="adm-flash" style={{ marginBottom: 20 }}>Page highlights saved. Press Publish to put them on the website.</p>}
        {/* The filter on the left, picked from a dropdown; the search, Page
            highlights and + New story on the right. Both submit as one form,
            so a search keeps the filter and the other way round. */}
        <Form action="/admin/news" className="adm-events-bar" role="search" data-viewing>
          <FilterSelect
            name="filter"
            label="Show stories"
            value={filter}
            options={FILTERS.map(({ key, label }) => ({ value: key, label: `${label} (${found.filter(matches(key)).length})` }))}
          />
          <div className="adm-events-bar-end">
            <div className="adm-search">
              <Search aria-hidden="true" className="adm-search-icon" />
              <input type="search" name="q" className="adm-input adm-search-input" defaultValue={search} placeholder="Search stories" aria-label="Search stories" />
            </div>
            <Link href={`/admin/news?${keep({ view: "highlights" })}`} scroll={false} className="adm-btn adm-btn-ghost">
              Page highlights
            </Link>
            <Link href={`/admin/news?${keep({ edit: "new" })}`} scroll={false} className="adm-btn">
              + New story
            </Link>
          </div>
        </Form>

        {shown.length ? (
          <table className="adm-table adm-news-table">
            <thead>
              <tr>
                <th>Story</th>
                <th className="adm-hide-sm">Category</th>
                <th>Date</th>
                <th className="adm-hide-sm">Author</th>
                <th>Status</th>
                <th className="adm-news-edit">Edit</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((story) => (
                <tr key={story.slug} className="adm-row">
                  <td>
                    <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail */}
                      <img className="adm-thumb" src={story.photo.src} alt="" style={{ objectPosition: story.photo.position }} />
                      <p className="adm-row-title">{story.title}</p>
                    </div>
                  </td>
                  <td className="adm-hide-sm"><span className="adm-tag">{story.kicker}</span></td>
                  <td className="adm-cell-mono">{formatNewsDate(story.date)}</td>
                  <td className="adm-cell-mono adm-hide-sm">{story.author}</td>
                  <td>
                    <span className="adm-status" data-status={story.status === "draft" ? "draft" : "published"}>
                      {story.status === "draft" ? "Draft" : "Published"}
                    </span>
                  </td>
                  <td className="adm-news-edit">
                    <Link href={`/admin/news?${keep({ edit: story.slug })}`} scroll={false} className="adm-btn adm-btn-ghost" aria-label={`Edit story ${story.title}`}>
                      Edit story
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="adm-empty">{search ? `No stories match “${search}”.` : "No stories here yet."}</p>
        )}
        {paged && matching.length > 0 && (
          <p className="adm-sr" aria-live="polite">
            Showing {shown.length} of {matching.length} stories
          </p>
        )}
        {hasMore && (
          <Link href={`/admin/news?${keep({ show: String(count + PAGE_SIZE) })}`} scroll={false} className="adm-btn adm-news-more">
            Load more stories <EventArrow />
          </Link>
        )}
      </section>

      {highlights && !open && <HighlightsLightbox news={news} version={version} closeHref={closeHref} />}

      {open && (
        <StoryLightbox
          key={editing?.slug ?? "new"}
          story={editing}
          body={editing ? sectionsToMarkup(editing.sections) : ""}
          version={version}
          featured={Boolean(editing) && news.featured.href === storyHref(editing!.slug)}
          closeHref={closeHref}
        />
      )}
    </>
  );
}
