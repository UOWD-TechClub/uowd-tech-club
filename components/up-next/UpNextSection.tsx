import { getEvents } from "@/lib/cms/content";
import { UpNext } from "./UpNext";

/** The homepage's events row, read from the admin portal's content on each visit. */
export async function UpNextSection() {
  const events = await getEvents();
  return events.length ? <UpNext events={events} /> : null;
}
