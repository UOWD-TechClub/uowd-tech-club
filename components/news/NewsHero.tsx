import { ThemedImage } from "@/components/site/ThemedImage";
import type { CSSProperties } from "react";
import Link from "next/link";
import { EventArrow } from "@/components/events/EventCard";
import { DigestSignup } from "./DigestSignup";
import type { NewsDoc } from "@/lib/cms/types";
import {
  BOARD,
  formatNewsDate,
  TRENDING_SLOTS,
} from "./newsContent";

// The News page's opening screen: a heading, a bento grid of stories around
// one featured piece, and the digest sign-up underneath.
export function NewsHero({ news }: { news: Omit<NewsDoc, "stories"> }) {
  const { featured: FEATURED_STORY, announcement: ANNOUNCEMENT, recap: RECAP_STORY, stat: CLUB_STAT, trending: TRENDING } = news;
  const board = news.board ?? BOARD;
  return (
    <section className="utc-news-hero" aria-labelledby="utc-news-title">
      <header className="utc-news-heading">
        <h1 id="utc-news-title">
          Latest news<span className="hero-underscore" aria-hidden="true" />
        </h1>
      </header>

      <div className="utc-news-bento">
        <Link href={FEATURED_STORY.href} className="utc-news-tile utc-news-featured" style={{ "--i": 0 } as CSSProperties}>
          <ThemedImage
            src={FEATURED_STORY.photo.src}
            alt={FEATURED_STORY.photo.alt}
            fill
            sizes="(max-width: 700px) 92vw, (max-width: 1100px) 90vw, 46vw"
            loading="eager"
            fetchPriority="high"
            className="utc-news-photo"
            style={{ objectPosition: FEATURED_STORY.photo.position }}
          />
          <span className="utc-news-tag">{FEATURED_STORY.tag}</span>
          <div className="utc-news-featured-copy">
            <p className="utc-news-kicker">
              {FEATURED_STORY.kicker} <span aria-hidden="true">/</span>{" "}
              <time dateTime={FEATURED_STORY.date}>{formatNewsDate(FEATURED_STORY.date)}</time>
            </p>
            <h2>{FEATURED_STORY.title}</h2>
            <p className="utc-news-featured-summary">{FEATURED_STORY.summary}</p>
            <p className="utc-news-meta">
              <span>{FEATURED_STORY.readTime}</span>
              <span className="utc-news-read">
                Read story <EventArrow />
              </span>
            </p>
          </div>
        </Link>

        <Link href={ANNOUNCEMENT.href} className="utc-news-tile utc-news-announcement" style={{ "--i": 1 } as CSSProperties}>
          <p className="utc-news-kicker">
            {ANNOUNCEMENT.kicker} <span aria-hidden="true">/</span>{" "}
            <time dateTime={ANNOUNCEMENT.date}>{formatNewsDate(ANNOUNCEMENT.date)}</time>
          </p>
          <h2>{ANNOUNCEMENT.title}</h2>
          <span className="utc-news-arrow-button">
            View details <EventArrow />
          </span>
        </Link>

        <Link href={RECAP_STORY.href} className="utc-news-tile utc-news-recap" style={{ "--i": 2 } as CSSProperties}>
          <ThemedImage
            src={RECAP_STORY.photo.src}
            alt={RECAP_STORY.photo.alt}
            fill
            sizes="(max-width: 700px) 92vw, (max-width: 1100px) 45vw, 24vw"
            className="utc-news-photo"
            style={{ objectPosition: RECAP_STORY.photo.position }}
          />
          <div className="utc-news-recap-copy">
            <p className="utc-news-kicker">{RECAP_STORY.kicker}</p>
            <h2>{RECAP_STORY.title}</h2>
          </div>
        </Link>

        <div className="utc-news-tile utc-news-stat" style={{ "--i": 3 } as CSSProperties}>
          <p className="utc-news-stat-value">{CLUB_STAT.value}</p>
          <p className="utc-news-kicker">{CLUB_STAT.label}</p>
        </div>

        <Link href={board.href} className="utc-news-tile utc-news-board" style={{ "--i": 4 } as CSSProperties}>
          <div className="utc-news-board-top">
            <h2>{board.title}</h2>
            <EventArrow />
          </div>
          <ul className="utc-news-avatars" aria-label="The core team">
            {BOARD.members.map((member) => (
              <li key={member.slug} title={`${member.name}, ${member.role}`}>
                <ThemedImage
                  src={`/images/teams/core/cards/${member.slug}-v4.avif`}
                  alt={`${member.name}, ${member.role}`}
                  fill
                  sizes="96px"
                />
              </li>
            ))}
          </ul>
        </Link>

        <div className="utc-news-tile utc-news-trending" style={{ "--i": 5 } as CSSProperties}>
          <h2 className="utc-news-trending-title">
            Trending <span aria-hidden="true">&gt;_</span>
          </h2>
          <ol>
            {TRENDING.slice(0, TRENDING_SLOTS).map((story, index) => (
              <li key={story.title}>
                <Link href={story.href}>
                  <span className="utc-news-rank" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>{story.title}</span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <DigestSignup />
    </section>
  );
}
