"use client";

import { ThemedImage } from "@/components/site/ThemedImage";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { EventArrow } from "@/components/events/EventCard";
import { formatNewsDate, storyHref, type NewsStory } from "./newsContent";

const PAGE_SIZE = 6;

type SortOrder = "newest" | "oldest";

// The grid of stories under the hero. Every headline is the story's link, and
// its hit area stretches over the whole card.
export function MoreStories({ stories: newest }: { stories: readonly NewsStory[] }) {
  const [order, setOrder] = useState<SortOrder>("newest");
  const [shown, setShown] = useState(PAGE_SIZE);
  const list = useRef<HTMLUListElement>(null);
  // Set by "Load more", so focus moves to the first card it adds.
  const focusNewCards = useRef(false);

  const stories = order === "newest" ? newest : [...newest].reverse();
  const visible = stories.slice(0, shown);
  const hasMore = shown < stories.length;

  useEffect(() => {
    if (!focusNewCards.current) return;
    focusNewCards.current = false;
    list.current
      ?.querySelectorAll<HTMLAnchorElement>(".utc-story-link")
      [shown - PAGE_SIZE]?.focus();
  }, [shown]);

  return (
    <section className="utc-stories" aria-labelledby="utc-stories-title">
      <header className="utc-stories-heading">
        <div>
          <p className="utc-news-eyebrow">&gt;_ Latest // From the club</p>
          <h2 id="utc-stories-title">
            More stories
            <span className="hero-underscore" aria-hidden="true" />
          </h2>
        </div>
        <label className="utc-stories-sort">
          <span>Sort:</span>
          <select
            value={order}
            onChange={(event) => setOrder(event.target.value as SortOrder)}
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
          </select>
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="2" />
          </svg>
        </label>
      </header>

      <ul className="utc-stories-grid" ref={list}>
        {visible.map((story, index) => (
          <li
            key={story.slug}
            className="utc-story-card"
            data-new={index >= PAGE_SIZE ? "" : undefined}
            style={{ "--i": index % PAGE_SIZE } as CSSProperties}
          >
            <div className="utc-story-inner">
              <div className="utc-story-photo">
                <ThemedImage
                  src={story.photo.src}
                  alt={story.photo.alt}
                  fill
                  sizes="(max-width: 700px) 92vw, (max-width: 1100px) 45vw, 28vw"
                  style={{ objectPosition: story.photo.position }}
                />
                <span className="utc-story-tag">{story.kicker}</span>
              </div>
              <div className="utc-story-body">
                <p className="utc-story-meta">
                  <time dateTime={story.date}>
                    {formatNewsDate(story.date)}
                  </time>{" "}
                  <span aria-hidden="true">/</span> {story.readTime}
                </p>
                <h3>
                  <Link href={storyHref(story.slug)} className="utc-story-link">
                    {story.title}
                  </Link>
                </h3>
                <p className="utc-story-summary">{story.summary}</p>
                <span className="utc-story-read" aria-hidden="true">
                  Read story <EventArrow />
                </span>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <p className="sr-only" aria-live="polite">
        Showing {visible.length} of {stories.length} stories
      </p>

      {hasMore && (
        <button
          type="button"
          className="utc-stories-more"
          onClick={() => {
            focusNewCards.current = true;
            setShown((count) => count + PAGE_SIZE);
          }}
        >
          Load more stories <EventArrow />
        </button>
      )}
    </section>
  );
}
