import type { StoryBlock, StorySection } from "@/components/news/storyArticles";
import { FormError, slugify } from "./forms";

// A story's sections as plain text, for editing in one box:
//
//   ## Overview
//   A paragraph. A blank line starts the next one.
//
//   [photo]
//
//   [photo: /media/lab-night.webp | Members at the lab benches]
//
//   ```
//   git checkout -b feature/my-first-pr
//   ```
//
// "## " starts a section (its title goes in the table of contents), "[photo]"
// places the story's photo, "[photo: <image> | <description>]" another photo,
// and ``` fences hold terminal commands.

const PHOTO = /^\[photo:\s*(\S+)\s*(?:\|\s*(.*?))?\s*\]$/;

/** What a body line places: the cover ("[photo]"), another photo, or nothing. */
export function readPhotoLine(line: string): { cover: true } | { cover: false; src: string; alt: string } | null {
  const trimmed = line.trim();
  if (trimmed === "[photo]") return { cover: true };
  const match = trimmed.match(PHOTO);
  return match ? { cover: false, src: match[1], alt: (match[2] ?? "").trim() } : null;
}

/** A photo added in the story, as its line in the body. */
export function photoMarkup(src: string, alt: string): string {
  return `[photo: ${src} | ${alt.replace(/[\]\r\n]+/g, " ").trim()}]`;
}

export function sectionsToMarkup(sections: readonly StorySection[]): string {
  return sections
    .map((section) => {
      const blocks = section.blocks.map((block) => {
        if (block.kind === "photo") return block.src ? photoMarkup(block.src, block.alt ?? "") : "[photo]";
        if (block.kind === "code") return ["```", ...block.lines, "```"].join("\n");
        return block.text;
      });
      return [`## ${section.title}`, ...blocks].join("\n\n");
    })
    .join("\n\n");
}

export function markupToSections(markup: string): StorySection[] {
  const lines = markup.replace(/\r\n?/g, "\n").split("\n");
  const sections: StorySection[] = [];
  const ids = new Set<string>();
  let paragraph: string[] = [];
  let code: string[] | null = null;

  const current = () => {
    const section = sections.at(-1);
    if (!section) throw new FormError('Start the story\'s body with a section heading, like "## Overview".');
    return section.blocks as StoryBlock[];
  };
  const endParagraph = () => {
    const text = paragraph.join(" ").replace(/\s+/g, " ").trim();
    paragraph = [];
    if (text) current().push({ kind: "text", text });
  };

  for (const line of lines) {
    if (code) {
      if (line.trim() === "```") {
        if (code.length) current().push({ kind: "code", lines: code });
        code = null;
      } else if (line.trim()) {
        code.push(line.trim());
      }
      continue;
    }
    const trimmed = line.trim();
    if (trimmed.startsWith("## ")) {
      endParagraph();
      const title = trimmed.slice(3).trim();
      if (!title) throw new FormError("A section heading has no title.");
      let id = slugify(title) || "section";
      for (let n = 2; ids.has(id); n++) id = `${slugify(title) || "section"}-${n}`;
      ids.add(id);
      sections.push({ id, title, blocks: [] });
    } else if (trimmed === "[photo]") {
      endParagraph();
      current().push({ kind: "photo" });
    } else if (PHOTO.test(trimmed)) {
      endParagraph();
      const [, src, alt = ""] = trimmed.match(PHOTO)!;
      if (!/^\/(images|media)\/[\w./-]+$/.test(src) || src.includes("..")) throw new FormError(`"${trimmed}" is not a photo uploaded here.`);
      if (!alt.trim()) throw new FormError(`Describe the photo ${src}: write it after a | inside its [photo: …].`);
      current().push({ kind: "photo", src, alt: alt.trim() });
    } else if (trimmed.startsWith("```")) {
      endParagraph();
      current();
      code = [];
    } else if (!trimmed) {
      endParagraph();
    } else {
      paragraph.push(trimmed);
    }
  }
  if (code) throw new FormError("A ``` code block is not closed.");
  endParagraph();

  if (!sections.length) throw new FormError('The story needs at least one section, starting with "## ".');
  const empty = sections.find((section) => !section.blocks.length);
  if (empty) throw new FormError(`The section "${empty.title}" is empty.`);
  return sections;
}

/** "4 min read", from the words in the intro and sections (about 200 a minute). */
export function readTimeFor(intro: string, sections: readonly StorySection[]): string {
  const words = [intro, ...sections.flatMap((section) => section.blocks.map((block) => (block.kind === "text" ? block.text : "")))]
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
  return `${Math.max(1, Math.round(words / 200))} min read`;
}
