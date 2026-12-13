// Images uploaded in the admin portal are kept in R2 and served by the worker
// at /media/<key> (app/media/[...key]/route.ts). next/image's optimizer on
// Cloudflare only reads the static assets, so these skip it: the portal
// resizes each upload in the browser before sending it instead.

export const MEDIA_PREFIX = "/media/";

export const isUploadedImage = (src: unknown) => typeof src === "string" && src.startsWith(MEDIA_PREFIX);
