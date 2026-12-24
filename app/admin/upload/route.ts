import { canEdit } from "@/lib/auth/roles";
import { getAdmin } from "@/lib/auth/session";
import { MEDIA_PREFIX } from "@/lib/media";
import { getMediaBucket } from "@/lib/media/bucket";
import { getSupabase } from "@/lib/supabase/server";

// Takes one image from the admin portal (already resized in the browser) and
// keeps it in the MEDIA R2 bucket under a new random key, served at
// /media/<key>, with a row in the Supabase `media` table. Only for users whose
// roles change a section with images.

const TYPES: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/avif": "avif",
  "image/gif": "gif",
};
const MAX_BYTES = 8 * 1024 * 1024;

export async function POST(request: Request) {
  const admin = await getAdmin();
  if (!admin) return Response.json({ error: "Sign in again to upload." }, { status: 401 });
  if (!(["teams", "events", "news", "gallery"] as const).some((section) => canEdit(admin.roles, section))) {
    return Response.json({ error: "You don't have access to upload images." }, { status: 403 });
  }

  // The session cookie is SameSite=Lax; this also refuses posts from other sites.
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) {
    return Response.json({ error: "Upload refused." }, { status: 403 });
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No image was sent." }, { status: 400 });
  const extension = TYPES[file.type];
  if (!extension) return Response.json({ error: "Upload a WebP, JPEG, PNG, AVIF or GIF image." }, { status: 415 });
  if (file.size > MAX_BYTES) return Response.json({ error: "That image is over 8 MB." }, { status: 413 });

  const width = Number(form.get("width")) || null;
  const height = Number(form.get("height")) || null;
  const name = String(form.get("name") ?? file.name).slice(0, 200);
  const now = new Date();
  const key = `uploads/${now.getUTCFullYear()}/${crypto.randomUUID()}.${extension}`;

  const bucket = await getMediaBucket();
  await bucket.put(key, await file.arrayBuffer(), {
    httpMetadata: { contentType: file.type, cacheControl: "public, max-age=31536000, immutable" },
  });
  const supabase = await getSupabase();
  const { error } = await supabase.from("media").insert({
    key,
    name,
    content_type: file.type,
    size: file.size,
    width,
    height,
    uploaded_at: now.toISOString(),
    uploaded_by: admin.email,
  });
  if (error) {
    // Without its record nothing would ever find the file again, so take it back out.
    console.error("Upload not recorded in the media table:", error);
    await bucket.delete(key).catch((problem) => console.error(`Could not delete ${key}:`, problem));
    return Response.json({ error: "The image could not be saved. Try again." }, { status: 500 });
  }

  return Response.json({ src: `${MEDIA_PREFIX}${key}`, width, height });
}
