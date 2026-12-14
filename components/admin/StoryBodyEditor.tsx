"use client";

import { useRef, useState } from "react";
import { photoMarkup, readPhotoLine } from "@/lib/admin/storyMarkup";
import { uploadImage } from "./uploadImage";

/**
 * A piece of the body: text as it is typed (headings, paragraphs and ```
 * code), or a photo, shown as the photo. "cover" is the story's own photo,
 * placed with [photo].
 */
type Chunk =
  | { id: number; kind: "text"; text: string }
  | { id: number; kind: "photo"; src: string; alt: string }
  | { id: number; kind: "cover" }
  | { id: number; kind: "uploading" };

let nextId = 1;
const textChunk = (text: string): Chunk => ({ id: nextId++, kind: "text", text });

/** The body's markup in chunks: each photo line becomes a photo, the lines between it stay text. */
function toChunks(markup: string): Chunk[] {
  const chunks: Chunk[] = [];
  let lines: string[] = [];
  const flush = () => {
    chunks.push(textChunk(lines.join("\n").replace(/^\n+|\s+$/g, "")));
    lines = [];
  };
  let inCode = false;
  for (const line of markup.replace(/\r\n?/g, "\n").split("\n")) {
    if (line.trim().startsWith("```")) inCode = !inCode;
    const photo = inCode ? null : readPhotoLine(line);
    if (!photo) {
      lines.push(line);
      continue;
    }
    flush();
    chunks.push(photo.cover ? { id: nextId++, kind: "cover" } : { id: nextId++, kind: "photo", src: photo.src, alt: photo.alt });
  }
  flush();
  return chunks;
}

/** Back to the markup the server reads (lib/admin/storyMarkup.ts). */
function toMarkup(chunks: readonly Chunk[], fallbackAlt: string): string {
  return chunks
    .map((chunk) => {
      if (chunk.kind === "text") return chunk.text.trim();
      if (chunk.kind === "cover") return "[photo]";
      if (chunk.kind === "photo") return photoMarkup(chunk.src, chunk.alt || fallbackAlt);
      return "";
    })
    .filter(Boolean)
    .join("\n\n");
}

/** Text chunks that end up side by side (a photo between them removed) join into one. */
function merge(chunks: Chunk[]): Chunk[] {
  const merged: Chunk[] = [];
  for (const chunk of chunks) {
    const last = merged.at(-1);
    if (chunk.kind === "text" && last?.kind === "text") {
      merged[merged.length - 1] = { ...last, text: [last.text.trim(), chunk.text.trim()].filter(Boolean).join("\n\n") };
    } else {
      merged.push(chunk);
    }
  }
  // There is always text to type in after the last photo.
  if (merged.at(-1)?.kind !== "text") merged.push(textChunk(""));
  return merged;
}

/**
 * The story's body as one box of text and photos. Paste or drop an image
 * where the cursor is, or press + Add photo, and it uploads and shows in
 * place; × takes it out again. The form gets the body as markup.
 */
export function StoryBodyEditor({ initial, cover, fallbackAlt }: {
  /** The body's markup. */
  initial: string;
  /** The cover image's address, for the [photo] that places it. */
  cover: string;
  /** The description for a photo given none: the story's title. */
  fallbackAlt: string;
}) {
  const [chunks, setChunks] = useState<Chunk[]>(() => merge(toChunks(initial)));
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  // The text chunk and the place in it where the cursor last was.
  const caret = useRef<{ id: number; at: number } | null>(null);

  const setText = (id: number, text: string) =>
    setChunks((list) => list.map((chunk) => (chunk.id === id && chunk.kind === "text" ? { ...chunk, text } : chunk)));

  /** Uploads the image and puts it where the cursor was, splitting that text in two; at the end if the cursor was nowhere. */
  async function addPhoto(image: File | undefined) {
    if (!image) return;
    if (!image.type.startsWith("image/")) {
      setError("That file is not an image.");
      return;
    }
    setError(null);
    const placeholder: Chunk = { id: nextId++, kind: "uploading" };
    const where = caret.current;
    setChunks((list) => {
      const index = where ? list.findIndex((chunk) => chunk.id === where.id) : -1;
      const target = list[index];
      if (!where || target?.kind !== "text") return merge([...list, placeholder]);
      const before = target.text.slice(0, where.at).replace(/\s+$/, "");
      const after = target.text.slice(where.at).replace(/^\s+/, "");
      return merge([...list.slice(0, index), textChunk(before), placeholder, textChunk(after), ...list.slice(index + 1)]);
    });
    caret.current = null;
    try {
      const { src } = await uploadImage(image);
      setChunks((list) => list.map((chunk) => (chunk.id === placeholder.id ? { id: chunk.id, kind: "photo", src, alt: "" } : chunk)));
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "The upload failed.");
      setChunks((list) => merge(list.filter((chunk) => chunk.id !== placeholder.id)));
    } finally {
      if (file.current) file.current.value = "";
    }
  }

  const remove = (id: number) => setChunks((list) => merge(list.filter((chunk) => chunk.id !== id)));
  const firstText = chunks.find((chunk) => chunk.kind === "text")?.id;

  return (
    <div>
      <input type="hidden" name="body" value={toMarkup(chunks, fallbackAlt)} />
      <div
        className="adm-body"
        data-over={over || undefined}
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
        }}
        onDrop={(e) => {
          const image = e.dataTransfer.files[0];
          setOver(false);
          if (!image) return;
          e.preventDefault();
          addPhoto(image);
        }}
      >
        {chunks.map((chunk) => {
          if (chunk.kind === "text") {
            return (
              <textarea
                key={chunk.id}
                id={chunk.id === firstText ? "body" : undefined}
                aria-label={chunk.id === firstText ? undefined : "Body, continued"}
                className="adm-body-text"
                value={chunk.text}
                rows={chunk.id === firstText && chunks.length === 1 ? 12 : 2}
                placeholder={chunk.id === firstText ? "## Overview\n\nWhat happened, in a paragraph or two.\n\n## What's next\n\nAnother section." : "Keep writing…"}
                onChange={(e) => setText(chunk.id, e.target.value)}
                onSelect={(e) => (caret.current = { id: chunk.id, at: e.currentTarget.selectionEnd })}
                onPaste={(e) => {
                  const image = [...e.clipboardData.files].find((item) => item.type.startsWith("image/"));
                  if (!image) return;
                  e.preventDefault();
                  caret.current = { id: chunk.id, at: e.currentTarget.selectionEnd };
                  addPhoto(image);
                }}
              />
            );
          }
          if (chunk.kind === "uploading") {
            return (
              <div key={chunk.id} className="adm-body-photo adm-body-photo-busy">
                Uploading…
              </div>
            );
          }
          return (
            <figure key={chunk.id} className="adm-body-photo">
              {/* eslint-disable-next-line @next/next/no-img-element -- a preview of the photo */}
              <img src={chunk.kind === "cover" ? cover : chunk.src} alt="" />
              {chunk.kind === "cover" && <span className="adm-body-photo-note">Cover image</span>}
              <div className="adm-image-tools">
                <button type="button" className="adm-icon-btn" onClick={() => remove(chunk.id)} aria-label="Remove this photo from the story" title="Remove">
                  ×
                </button>
              </div>
            </figure>
          );
        })}
        <div className="adm-body-bar">
          <input ref={file} type="file" accept="image/*" className="adm-sr" tabIndex={-1} aria-hidden="true" onChange={(e) => addPhoto(e.target.files?.[0])} />
          <button
            type="button"
            className="adm-btn adm-btn-ghost adm-body-add"
            // Keep the cursor's place in the text: the photo goes there.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => file.current?.click()}
          >
            + Add photo
          </button>
          {error && <span className="adm-body-error">{error}</span>}
        </div>
      </div>
    </div>
  );
}
