// Resizes an image in the browser and uploads it to the admin portal's media
// store (app/admin/upload/route.ts). Uploads skip next/image's optimizer (see
// lib/media.ts), so they are made web-sized here: at most MAX_SIDE pixels on
// the long side, as WebP.

const MAX_SIDE = 2000;
const QUALITY = 0.86;

export type UploadedImage = { src: string; width: number; height: number };

async function resize(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  // GIFs would lose their animation on a canvas, so they go up as they are.
  if (file.type === "image/gif") {
    const bitmap = await createImageBitmap(file);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return { blob: file, ...size };
  }
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", QUALITY));
  // Browsers without a WebP encoder hand back a PNG; JPEG keeps photos small.
  if (blob && blob.type === "image/webp") return { blob, width, height };
  const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY));
  if (!jpeg) throw new Error("This browser could not prepare the image.");
  return { blob: jpeg, width, height };
}

export async function uploadImage(file: File): Promise<UploadedImage> {
  if (!file.type.startsWith("image/")) throw new Error("That file is not an image.");
  const { blob, width, height } = await resize(file);
  return uploadBlob(blob, file.name, width, height);
}

/** An image already made to size (a team card drawn in the browser, say), sent as it is. */
export async function uploadBlob(blob: Blob, name: string, width: number, height: number): Promise<UploadedImage> {
  const body = new FormData();
  body.set("file", blob, name);
  body.set("name", name);
  body.set("width", String(width));
  body.set("height", String(height));
  const response = await fetch("/admin/upload", { method: "POST", body });
  const result = (await response.json().catch(() => ({}))) as Partial<UploadedImage> & { error?: string };
  if (!response.ok || !result.src) throw new Error(result.error ?? "The upload failed. Try again.");
  return { src: result.src, width, height };
}
