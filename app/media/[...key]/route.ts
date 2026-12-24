import { getMediaBucket } from "@/lib/media/bucket";

// Serves images uploaded in the admin portal from the MEDIA R2 bucket. Each
// upload gets a new random key, so a file never changes once served and can
// be cached for good.
export async function GET(request: Request, { params }: RouteContext<"/media/[...key]">) {
  const { key: parts } = await params;
  const key = parts.join("/");
  if (!/^[\w-]+(\/[\w-]+)*\.(webp|jpe?g|png|avif|gif)$/i.test(key)) {
    return new Response("Not found", { status: 404 });
  }

  const object = await (await getMediaBucket()).get(key);
  if (!object) return new Response("Not found", { status: 404 });

  if (request.headers.get("if-none-match") === object.httpEtag) {
    return new Response(null, { status: 304, headers: { ETag: object.httpEtag } });
  }

  return new Response(object.body, {
    headers: {
      "Content-Type": object.httpMetadata?.contentType ?? "application/octet-stream",
      "Content-Length": String(object.size),
      "Cache-Control": "public, max-age=31536000, immutable",
      ETag: object.httpEtag,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
