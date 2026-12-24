import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

// The R2 bucket for images uploaded in the admin portal: the MEDIA binding in
// wrangler.jsonc. The live site and local work use different buckets. The
// project does not ship the Workers runtime types, so these describe just the
// parts of R2 that are called here.

export interface R2ObjectBody {
  body: ReadableStream;
  httpEtag: string;
  size: number;
  httpMetadata?: { contentType?: string };
}

export interface R2Bucket {
  put(
    key: string,
    value: ArrayBuffer | ReadableStream | string,
    options?: { httpMetadata?: { contentType?: string; cacheControl?: string } },
  ): Promise<unknown>;
  get(key: string): Promise<R2ObjectBody | null>;
  delete(key: string | string[]): Promise<void>;
}

/** The R2 bucket for uploaded images. Throws when the binding is missing. */
export async function getMediaBucket(): Promise<R2Bucket> {
  const { env } = await getCloudflareContext({ async: true });
  const { MEDIA } = env as unknown as { MEDIA?: R2Bucket };
  if (!MEDIA) throw new Error("The MEDIA binding is not available. Locally, see \"Uploaded images\" in the README; otherwise check r2_buckets in wrangler.jsonc.");
  return MEDIA;
}
