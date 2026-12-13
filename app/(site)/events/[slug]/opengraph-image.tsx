import { notFound } from "next/navigation";
import { formatEventDate } from "@/components/events/eventData";
import { getEvent } from "@/lib/cms/content";
import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/og";

// Each event's link preview: its kind, title and date, with its poster's
// colour in the corner. Made on request, as events are edited in the admin portal.
export const alt = "UOWD Tech Club event";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event) notFound();
  return ogImage({
    kicker: `>_ ${event.type} / ${event.topic}`,
    title: event.title,
    footer: `${formatEventDate(event.date)} / UOWD Tech Club`,
    accent: event.accent,
  });
}
