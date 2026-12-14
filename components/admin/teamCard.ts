// Draws a board member's card in the browser: the original card art, with a
// new photo in its window (the tape laid back over it) and the name and role
// redrawn in its label, at the frame's own size and tilt (components/teams/
// cardFrames.ts). The result is the same size as the original art, so the
// site lays it out exactly as before.

import { CARD_COLORS, CARD_FRAMES, MEMBER_FRAMES, originalCardSrc, type FrameBox } from "@/components/teams/cardFrames";
import type { TeamBoardKey } from "@/components/teams/teamRoster";

export type CardTheme = "light" | "dark";

export type CardFonts = {
  /** The name's typeface (Anton), as a CSS font-family. */
  name: string;
  /** The role's typeface (Oswald), as a CSS font-family. */
  role: string;
};

export type CardPhoto = {
  image: CanvasImageSource & { width: number; height: number };
  /** The point of the photo kept in view, 0 to 1 across and down. */
  focus?: { x: number; y: number };
  /** How far in from filling the window: 1 fills it, 2 shows half as much. */
  zoom?: number;
};

const images = new Map<string, Promise<HTMLImageElement>>();

/** An image from this site, loaded once. */
export function loadImage(src: string): Promise<HTMLImageElement> {
  let image = images.get(src);
  if (!image) {
    image = new Promise((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => {
        images.delete(src);
        reject(new Error("An image for the card could not be loaded."));
      };
      element.src = src;
    });
    images.set(src, image);
  }
  return image;
}

const scaled = (box: FrameBox, s: number): FrameBox => ({ u0: box.u0 * s, u1: box.u1 * s, v0: box.v0 * s, v1: box.v1 * s });

/** The size, in px, at which `family`'s capitals are `cap` tall. */
function sizeForCap(ctx: CanvasRenderingContext2D, family: string, weight: number, cap: number) {
  ctx.font = `${weight} 100px ${family}`;
  const capAt100 = ctx.measureText("H").actualBoundingBoxAscent || 72;
  return (cap / capAt100) * 100;
}

/** Text centred on `u` with its baseline at `v`, drawn `scaleX` as wide as the font sets it. */
function drawText(ctx: CanvasRenderingContext2D, text: string, u: number, v: number, scaleX: number) {
  ctx.save();
  ctx.translate(u, v);
  ctx.scale(scaleX, 1);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

/**
 * The card for `key` ("<board>:<slug>") in `theme`, as a canvas the size of
 * the original art. `base` is the art to start from (the original unless
 * given); `photo`, when given, replaces the one in it. The name and role are
 * always drawn afresh.
 */
export async function drawTeamCard({ key, name, role, theme, fonts, photo, base }: {
  key: string;
  name: string;
  role: string;
  theme: CardTheme;
  fonts: CardFonts;
  photo?: CardPhoto | null;
  base?: string;
}): Promise<HTMLCanvasElement> {
  const [board, slug] = key.split(":") as [TeamBoardKey, string];
  const spec = MEMBER_FRAMES[key];
  if (!spec) throw new Error("That member has no card.");
  const frame = CARD_FRAMES[spec.frame];
  const s = spec.scale ?? 1;
  const photoBox = scaled(frame.photo, s);
  const tape = scaled(frame.tape, s);
  const nameBox = { v0: frame.name.v0 * s, v1: frame.name.v1 * s };
  const tag = { v0: frame.tag.v0 * s, v1: frame.tag.v1 * s };

  await Promise.all([document.fonts.load(`400 100px ${fonts.name}`), document.fonts.load(`600 100px ${fonts.role}`)]);
  const art = await loadImage(base ?? originalCardSrc(board, slug, theme));
  const W = art.naturalWidth;
  const H = art.naturalHeight;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(art, 0, 0);
  const pixels = ctx.getImageData(0, 0, W, H).data;

  const angle = (frame.angle * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  /** The art's colour at a point of the upright card, averaged over 3 × 3 pixels. */
  const sample = (u: number, v: number) => {
    const x = Math.round(cos * u - sin * v + W / 2);
    const y = Math.round(sin * u + cos * v + H / 2);
    const sum = [0, 0, 0];
    let n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const px = Math.min(W - 1, Math.max(0, x + dx));
      const py = Math.min(H - 1, Math.max(0, y + dy));
      const i = (py * W + px) * 4;
      sum[0] += pixels[i];
      sum[1] += pixels[i + 1];
      sum[2] += pixels[i + 2];
      n++;
    }
    return sum.map((c) => Math.round(c / n));
  };

  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(angle);
  const centre = (photoBox.u0 + photoBox.u1) / 2;
  const photoW = photoBox.u1 - photoBox.u0;

  // The label: paint the old name and role out with the frame's own colour,
  // row by row, blending from the frame on the left to the frame on the right.
  const top = photoBox.v1 + 2 * s;
  const bottom = tag.v1 + 12 * s;
  for (let v = top; v < bottom; v += 1) {
    const left = sample(photoBox.u0 - 9 * s, v);
    const right = sample(photoBox.u1 + 9 * s, v);
    const row = ctx.createLinearGradient(photoBox.u0, 0, photoBox.u1, 0);
    row.addColorStop(0, `rgb(${left.join(",")})`);
    row.addColorStop(1, `rgb(${right.join(",")})`);
    ctx.fillStyle = row;
    ctx.fillRect(photoBox.u0 - 1, v - 0.5, photoW + 2, 2);
  }

  // The photo, filling the window around its focus point, with the tape laid
  // back over the top of it.
  if (photo) {
    const pad = 1.5 * s;
    const box = { x: photoBox.u0 - pad, y: photoBox.v0 - pad, w: photoW + 2 * pad, h: photoBox.v1 - photoBox.v0 + 2 * pad };
    const fx = photo.focus?.x ?? 0.5;
    const fy = photo.focus?.y ?? 0.35;
    const cover = Math.max(box.w / photo.image.width, box.h / photo.image.height) * Math.max(1, photo.zoom ?? 1);
    const dw = photo.image.width * cover;
    const dh = photo.image.height * cover;
    const dx = box.x + Math.min(0, Math.max(box.w - dw, box.w / 2 - fx * dw));
    const dy = box.y + Math.min(0, Math.max(box.h - dh, box.h / 2 - fy * dh));
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.clip();
    ctx.drawImage(photo.image, dx, dy, dw, dh);
    ctx.globalAlpha = 0.86;
    ctx.fillStyle = CARD_COLORS.tape[theme];
    ctx.fillRect(tape.u0, tape.v0, tape.u1 - tape.u0, tape.v1 - tape.v0);
    ctx.restore();
  }

  // The name: Anton capitals, as tall and as narrow as the art sets them;
  // a name too long for the card is set smaller to fit, as the art does.
  const maxW = photoW - 24 * s;
  ctx.fillStyle = CARD_COLORS.text;
  const nameText = name.toUpperCase();
  let nameSize = sizeForCap(ctx, fonts.name, 400, nameBox.v1 - nameBox.v0);
  ctx.font = `400 ${nameSize}px ${fonts.name}`;
  const nameW = ctx.measureText(nameText).width * frame.name.scaleX;
  if (nameW > maxW) {
    nameSize *= maxW / nameW;
    ctx.font = `400 ${nameSize}px ${fonts.name}`;
  }
  drawText(ctx, nameText, centre, nameBox.v1, frame.name.scaleX);

  // The role on its band: Oswald capitals, the band sized to the words; a
  // role too long for the card is set smaller, as the art does.
  const bandH = tag.v1 - tag.v0;
  const padX = frame.role.padX * s;
  const roleText = role.toUpperCase();
  let cap = frame.role.cap * s;
  const setRole = () => {
    const size = sizeForCap(ctx, fonts.role, 600, cap);
    ctx.font = `600 ${size}px ${fonts.role}`;
    ctx.letterSpacing = `${(size * 0.02).toFixed(2)}px`;
    return ctx.measureText(roleText).width * frame.role.scaleX;
  };
  let textW = setRole();
  if (textW + 2 * padX > maxW) {
    cap *= (maxW - 2 * padX) / textW;
    textW = setRole();
  }
  const bandW = textW + 2 * padX;
  ctx.fillStyle = CARD_COLORS.band[theme];
  ctx.beginPath();
  ctx.roundRect(centre - bandW / 2, tag.v0, bandW, bandH, bandH * 0.06);
  ctx.fill();
  ctx.fillStyle = CARD_COLORS.text;
  drawText(ctx, roleText, centre, tag.v0 + bandH / 2 + cap / 2, frame.role.scaleX);
  ctx.letterSpacing = "0px";
  ctx.restore();
  return canvas;
}

/** A canvas as a WebP (or PNG where the browser can't make WebP). */
export function canvasBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The card could not be made."))), "image/webp", 0.92),
  );
}
