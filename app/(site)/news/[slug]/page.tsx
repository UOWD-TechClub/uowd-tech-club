import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { JsonLd, ORGANIZATION } from "@/lib/JsonLd";
import { absoluteUrl } from "@/lib/site";
import { ThemedImage } from "@/components/site/ThemedImage";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InteractiveGrid } from "@/components/InteractiveGrid";
import { EventArrow } from "@/components/events/EventCard";
import { HideNavbar } from "@/components/news/HideNavbar";
import { StoryToc } from "@/components/news/StoryToc";
import { formatNewsDate, storyHref } from "@/components/news/newsContent";
import type { StoryBlock } from "@/components/news/storyArticles";
import { getStory } from "@/lib/cms/content";
import "@/components/news/News.css";
import "@/components/news/NewsStory.css";

// Stories are written in the admin portal, so each one is read on request.
export const instant = false;

async function findStory(slug: string) {
  const found = await getStory(slug);
  if (!found) notFound();
  // A story's card and its article are one record.
  return { ...found, article: found.story };
}

export async function generateMetadata({ params }: PageProps<"/news/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { story } = await findStory(slug);
  return pageMetadata({
    title: story.title,
    description: story.summary,
    path: storyHref(story.slug),
    type: "article",
    publishedTime: story.date,
  });
}

export default async function NewsStoryPage({ params }: PageProps<"/news/[slug]">) {
  const { slug } = await params;
  const { index, story, article, stories } = await findStory(slug);
  // A story, newest first, `offset` places on from this one. The list wraps,
  // so every story has a previous, a next and up to three to read on.
  const storyAt = (offset: number) => stories[(index + offset + stories.length) % stories.length];
  const previous = storyAt(-1);
  const next = storyAt(1);
  const keepReading = [1, 2, 3]
    .map(storyAt)
    .filter((item, i, list) => item.slug !== story.slug && list.findIndex((other) => other.slug === item.slug) === i);

  const renderBlock = (block: StoryBlock, key: number) => {
    if (block.kind === "photo") {
      // A photo added in the story, or the story's own.
      if (block.src) {
        return (
          <figure key={key} className="utc-readme-photo">
            <ThemedImage src={block.src} alt={block.alt ?? ""} fill sizes="(max-width: 900px) 90vw, 62vw" />
          </figure>
        );
      }
      return (
        <figure key={key} className="utc-readme-photo">
          <ThemedImage
            src={story.photo.src}
            alt={story.photo.alt}
            fill
            sizes="(max-width: 900px) 90vw, 62vw"
            priority
            style={{ objectPosition: article.photoPosition ?? story.photo.position }}
          />
        </figure>
      );
    }
    if (block.kind === "code") {
      return (
        <pre key={key} className="utc-readme-code">
          <code>
            {block.lines.map((line) => {
              const [command, ...rest] = line.split(" ");
              return (
                <span key={line} className="utc-readme-code-line">
                  <span className="utc-readme-code-command">{command}</span> {rest.join(" ")}
                </span>
              );
            })}
          </code>
        </pre>
      );
    }
    return (
      <p key={key}>
        {block.text}
      </p>
    );
  };

  return (
    <main className="utc-news-page utc-readme-page">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "NewsArticle",
          headline: story.title,
          description: story.summary,
          datePublished: story.date,
          image: [absoluteUrl(story.photo.src)],
          url: absoluteUrl(storyHref(story.slug)),
          mainEntityOfPage: absoluteUrl(storyHref(story.slug)),
          author: ORGANIZATION,
          publisher: ORGANIZATION,
        }}
      />
      <InteractiveGrid />
      <HideNavbar />
      <div className="utc-news-container">
        <article className="utc-readme" aria-labelledby="utc-readme-title">
          {/* The navbar is hidden on a story; this button takes its place,
              back to the News page. */}
          <header className="utc-readme-bar">
            <Link href="/news" className="utc-readme-back">
              <EventArrow back /> <span>Back to news</span>
            </Link>
            <p className="utc-readme-meta">
              <time dateTime={story.date}>{formatNewsDate(story.date)}</time>{" "}
              <span className="utc-readme-meta-dot" aria-hidden="true">·</span> <span>{story.readTime}</span>
            </p>
          </header>

          <div className="utc-readme-body">
            <aside className="utc-readme-aside">
              <StoryToc sections={article.sections.map(({ id, title }) => ({ id, title }))} />
            </aside>

            <div className="utc-readme-doc">
              <div className="utc-readme-content">
                <h1 id="utc-readme-title">
                  {story.title}
                  <span className="hero-underscore" aria-hidden="true" />
                </h1>
                <p className="utc-readme-intro">
                  {article.intro}
                </p>
                {/* Numbered as in the table of contents. */}
                {article.sections.map((section, index) => (
                  <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`}>
                    <h2 id={`${section.id}-title`}>
                      {index + 1}. {section.title}
                    </h2>
                    {section.blocks.map((block, key) => renderBlock(block, key))}
                  </section>
                ))}
              </div>
            </div>
          </div>

          <footer className="utc-readme-foot">
            <p>Written by {article.author}</p>
            <nav aria-label="Other stories">
              <Link href={storyHref(previous.slug)} aria-label={`Previous story: ${previous.title}`}>
                <EventArrow back /> <span>Prev story</span>
              </Link>
              <Link href={storyHref(next.slug)} aria-label={`Next story: ${next.title}`}>
                <span>Next story</span> <EventArrow />
              </Link>
            </nav>
          </footer>
        </article>

        {keepReading.length > 0 && <section className="utc-keep" aria-labelledby="utc-keep-title">
          <h2 id="utc-keep-title">
            Keep reading
            <span className="hero-underscore" aria-hidden="true" />
          </h2>
          <ul>
            {keepReading.map((item) => (
              <li key={item.slug} className="utc-keep-card">
                <div className="utc-keep-inner">
                  <p className="utc-keep-meta">
                    <time dateTime={item.date}>{formatNewsDate(item.date)}</time>{" "}
                    <span aria-hidden="true">/</span> {item.readTime}
                  </p>
                  <h3>
                    <Link href={storyHref(item.slug)} className="utc-keep-link">
                      {item.title}
                    </Link>
                  </h3>
                  <p className="utc-keep-summary">{item.summary}</p>
                  <span className="utc-keep-read" aria-hidden="true">
                    Read story <EventArrow />
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>}
      </div>
    </main>
  );
}
