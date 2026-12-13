import type { MetadataRoute } from "next";
import { storyHref } from "@/components/news/newsContent";
import { getEvents, getNews } from "@/lib/cms/content";
import { absoluteUrl } from "@/lib/site";

// Every page of the site, served at /sitemap.xml. Made on request from the
// same content the pages read, so an event or story published in the admin
// portal is listed straight away.
// Dated pages carry their own date; the section pages carry none, as none is
// known (the build time would claim a change on every deploy).
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [events, { stories }] = await Promise.all([getEvents(), getNews()]);
  const sections: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/events"), changeFrequency: "weekly", priority: 0.9 },
    { url: absoluteUrl("/news"), changeFrequency: "weekly", priority: 0.8 },
    { url: absoluteUrl("/about"), changeFrequency: "monthly", priority: 0.7 },
    { url: absoluteUrl("/teams"), changeFrequency: "monthly", priority: 0.7 },
    { url: absoluteUrl("/gallery"), changeFrequency: "monthly", priority: 0.6 },
    { url: absoluteUrl("/contact"), changeFrequency: "yearly", priority: 0.5 },
  ];

  const eventPages: MetadataRoute.Sitemap = events.map((event) => ({
    url: absoluteUrl(`/events/${event.slug}`),
    lastModified: event.date,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const storyPages: MetadataRoute.Sitemap = stories.map((story) => ({
    url: absoluteUrl(storyHref(story.slug)),
    lastModified: story.date,
    changeFrequency: "yearly",
    priority: 0.6,
    images: [absoluteUrl(story.photo.src)],
  }));

  return [...sections, ...eventPages, ...storyPages];
}
