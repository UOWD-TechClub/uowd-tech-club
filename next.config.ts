import type { NextConfig } from "next";
import { getCloudflareContext, initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Smaller responses: no X-Powered-By header.
  poweredByHeader: false,
  images: {
    // AVIF first, WebP for browsers without AVIF. The source images are AVIF
    // too, so a browser with neither still gets a resized copy it can show.
    // On Cloudflare this runs through the IMAGES binding (wrangler.jsonc).
    formats: ["image/avif", "image/webp"],
    qualities: [75],
  },
  // The pages the worker serves (static files get theirs from public/_headers).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
      // The link previews' font, imported as its bytes (lib/og.tsx).
      "*.ttf": { type: "bytes" },
    },
  },
};

/**
 * Gives `next dev` the Cloudflare bindings (the "local" environment in
 * wrangler.jsonc) through getCloudflareContext(). The media bucket there is
 * shared and remote, so it needs a Cloudflare login with access to the club's
 * account. Without one, only uploaded images stop working: a bucket on this
 * computer would hide the problem, and leave everyone else on the shared
 * database with broken images.
 * See https://opennext.js.org/cloudflare/get-started
 */
async function connectCloudflare() {
  try {
    await initOpenNextCloudflareForDev({ environment: "local" });
  } catch (error) {
    console.warn("Uploaded images are off: no access to the shared media bucket. See \"Uploaded images\" in the README.", error);
    await initOpenNextCloudflareForDev({ environment: "local", remoteBindings: false });
    Reflect.deleteProperty((await getCloudflareContext({ async: true })).env, "MEDIA");
  }
}

// Awaited, so no page is served before the bindings are there. A build does
// without them, as it must not need a Cloudflare login.
export default async function config(phase: string): Promise<NextConfig> {
  if (phase !== PHASE_PRODUCTION_BUILD) await connectCloudflare();
  return nextConfig;
}
