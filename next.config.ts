import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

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
    },
  },
};

export default nextConfig;

// Gives `next dev` the Cloudflare bindings (the "local" environment in
// wrangler.jsonc) through getCloudflareContext(). See https://opennext.js.org/cloudflare/get-started
initOpenNextCloudflareForDev({ environment: "local" });
