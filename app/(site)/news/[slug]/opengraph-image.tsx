import { notFound } from "next/navigation";
import { formatNewsDate } from "@/components/news/newsContent";
import { getStory } from "@/lib/cms/content";
import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/og";

// Each story's link preview: its title and date. Made on request, as stories are edited in the admin portal.
export const alt = "UOWD Tech Club news story";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const story = (await getStory(slug))?.story;
  if (!story) notFound();
  return ogImage({
    kicker: ">_ News",
    title: story.title,
    footer: `${formatNewsDate(story.date)} / UOWD Tech Club`,
  });
}
