// Site-wide facts for metadata, the sitemap, robots.txt and structured data.

/**
 * The site's public origin, with no trailing slash. Set NEXT_PUBLIC_SITE_URL
 * (e.g. https://uowdtechclub.com) when building for production: canonical
 * links, Open Graph URLs, the sitemap and robots.txt are all built from it.
 * Until it is set they point at localhost, and the build warns about it. The
 * https:// may be left out: without this, that stopped the build.
 */
const configured = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
export const SITE_URL = (configured.includes("://") ? configured : `https://${configured}`).replace(/\/+$/, "");

if (!process.env.NEXT_PUBLIC_SITE_URL && process.env.NODE_ENV === "production") {
  console.warn("[site] NEXT_PUBLIC_SITE_URL is not set: canonical URLs, Open Graph tags, the sitemap and robots.txt will point at http://localhost:3000.");
}

export const SITE_NAME = "UOWD Tech Club";
export const SITE_SHORT_NAME = "UTC";
export const SITE_DESCRIPTION =
  "UOWD Tech Club is the student tech community at the University of Wollongong in Dubai: workshops, hackathons and competitions in development, AI, cybersecurity and design.";
export const SITE_KEYWORDS = [
  "UOWD Tech Club",
  "UOWD",
  "University of Wollongong in Dubai",
  "student tech club",
  "Dubai",
  "workshops",
  "hackathons",
  "AI",
  "programming",
  "cybersecurity",
];

/** The brand blue, for the browser UI and the web app manifest. */
export const THEME_COLOR = "#1042d6";

/** An absolute URL on the site, from a path. */
export const absoluteUrl = (path = "/") => new URL(path, `${SITE_URL}/`).toString();
