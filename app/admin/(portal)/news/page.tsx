import type { Metadata } from "next";
import Link from "next/link";
import { AdminTitle } from "@/components/admin/Brand";
import { HighlightsEditor } from "@/components/admin/HighlightsEditor";
import { StoryEditor } from "@/components/admin/StoryEditor";
import { formatNewsDate, storyHref } from "@/components/news/newsContent";
import { sectionsToMarkup } from "@/lib/admin/storyMarkup";
import { requireAdmin } from "@/lib/auth/session";
import { readForAdmin } from "@/lib/cms/content";

export const metadata: Metadata = { title: "News" };

// Reads the session and the database on every request.
export const instant = false;

const FILTERS = [
  { key: "all", label: "All" },
  { key: "drafts", label: "Drafts" },
  { key: "published", label: "Published" },
] as const;

type Filter = (typeof FILTERS)[number]["key"];

export default async function AdminNewsPage({ searchParams }: PageProps<"/admin/news">) {
  await requireAdmin();
  const params = await searchParams;
  const { doc: news, version } = await readForAdmin("news");
  const highlights = params.view === "highlights";
  const filter: Filter = FILTERS.some(({ key }) => key === params.filter) ? (params.filter as Filter) : "all";
  const matches = (key: Filter) => (story: (typeof news.stories)[number]) =>
    key === "all" || (key === "drafts" ? story.status === "draft" : story.status !== "draft");
  const shown = news.stories.filter(matches(filter));
  const editing = params.edit === "new" ? undefined : news.stories.find((story) => story.slug === params.edit) ?? news.stories[0];
  const creating = params.edit === "new" || !editing;
  const query = (extra: Record<string, string>) => new URLSearchParams({ ...(filter !== "all" ? { filter } : {}), ...extra }).toString();

  const tabs = (
    <nav className="adm-chips" aria-label="News views">
      {FILTERS.map(({ key, label }) => (
        <Link key={key} href={key === "all" ? "/admin/news" : `/admin/news?filter=${key}`} className="adm-chip" aria-current={!highlights && filter === key ? "true" : undefined}>
          {label} <span className="adm-chip-count">{news.stories.filter(matches(key)).length}</span>
        </Link>
      ))}
      <Link href="/admin/news?view=highlights" className="adm-chip" aria-current={highlights ? "true" : undefined}>
        Page highlights
      </Link>
    </nav>
  );

  if (highlights) {
    return (
      <>
        <div className="adm-head">
          <AdminTitle>News</AdminTitle>
        </div>
        {tabs}
        <HighlightsEditor news={news} version={version} saved={Boolean(params.saved)} />
      </>
    );
  }

  return (
    <div className="adm-split">
      <section aria-labelledby="news-title">
        <div className="adm-head">
          <AdminTitle>
            <span id="news-title">News</span>
          </AdminTitle>
          <Link href={`/admin/news?${query({ edit: "new" })}`} className="adm-btn">
            + New story
          </Link>
        </div>
        {params.deleted && <p className="adm-flash" style={{ marginBottom: 20 }}>Story deleted.</p>}
        {tabs}
        {shown.length ? (
          <table className="adm-table">
            <thead>
              <tr>
                <th>Story</th>
                <th className="adm-hide-sm">Category</th>
                <th>Date</th>
                <th className="adm-hide-sm">Author</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((story) => (
                <tr key={story.slug} className="adm-row" aria-current={!creating && editing?.slug === story.slug ? "true" : undefined}>
                  <td>
                    <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail */}
                      <img className="adm-thumb" src={story.photo.src} alt="" style={{ objectPosition: story.photo.position }} />
                      <Link href={`/admin/news?${query({ edit: story.slug })}`} className="adm-row-link">
                        <p className="adm-row-title">{story.title}</p>
                      </Link>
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
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="adm-empty">No stories here yet.</p>
        )}
      </section>

      <section aria-label="Story editor">
        <StoryEditor
          story={creating ? undefined : editing}
          body={creating || !editing ? "" : sectionsToMarkup(editing.sections)}
          version={version}
          saved={Boolean(params.saved)}
          featured={!creating && news.featured.href === storyHref(editing!.slug)}
        />
      </section>
    </div>
  );
}
