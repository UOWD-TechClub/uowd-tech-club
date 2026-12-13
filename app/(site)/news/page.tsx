import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { InteractiveGrid } from "@/components/InteractiveGrid";
import { MoreStories } from "@/components/news/MoreStories";
import { NewsHero } from "@/components/news/NewsHero";
import { getNews } from "@/lib/cms/content";
import "@/components/news/News.css";

export const metadata: Metadata = pageMetadata({
  title: "News",
  description: "Stories, recaps and announcements from UOWD Tech Club.",
  path: "/news",
});

// The stories are written in the admin portal and read on each visit.
export const instant = false;

export default async function NewsPage() {
  const { stories, ...hero } = await getNews();
  // The grid only needs each story's card, not its article.
  const cards = stories.map(({ slug, kicker, title, summary, date, readTime, photo }) => ({ slug, kicker, title, summary, date, readTime, photo }));
  return (
    <main className="utc-news-page">
      <InteractiveGrid />
      <div className="utc-news-container">
        <NewsHero news={hero} />
        <MoreStories stories={cards} />
      </div>
    </main>
  );
}
