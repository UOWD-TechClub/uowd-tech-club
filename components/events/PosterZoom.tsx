"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";

type Box = { top: number; left: number; width: number; height: number };

type PosterZoomProps = {
  src: string;
  alt: string;
  width: number;
  height: number;
  sizes: string;
  priority?: boolean;
  /** For uploads, which the image optimizer cannot read (see lib/media.ts). */
  unoptimized?: boolean;
};

const EASE = [0.22, 1, 0.36, 1] as const;
// How much of the screen the enlarged poster may take up.
const FILL = 0.9;

const boxOf = (element: Element): Box => {
  const { top, left, width, height } = element.getBoundingClientRect();
  return { top, left, width, height };
};

/**
 * The ticket's poster as a button. Clicking it grows the poster from its place
 * in the ticket to fill the screen, whole and centred, over a blurred
 * backdrop. A click anywhere, or Escape, shrinks it back into the ticket.
 *
 * The enlarged poster is rendered into <body>: the ticket's drop-shadow filter
 * would otherwise make it fixed to the ticket rather than the screen.
 */
export function PosterZoom({ src, alt, width, height, sizes, priority, unoptimized }: PosterZoomProps) {
  const reduceMotion = useReducedMotion();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  // From the press until the poster is back in the ticket, the one in the
  // ticket is hidden so only the moving copy shows.
  const [zoomed, setZoomed] = useState(false);
  const [from, setFrom] = useState<Box | null>(null);
  const [target, setTarget] = useState<Box | null>(null);
  // Already loaded, so the moving copy shows at once while the sharper,
  // full-size image loads on top of it.
  const [preview, setPreview] = useState("");

  const fit = useCallback((): Box => {
    const ratio = width / height;
    const h = Math.min(window.innerHeight * FILL, (window.innerWidth * FILL) / ratio);
    const w = h * ratio;
    return { top: (window.innerHeight - h) / 2, left: (window.innerWidth - w) / 2, width: w, height: h };
  }, [width, height]);

  const posterImage = () => buttonRef.current?.querySelector("img") ?? null;

  const show = () => {
    const image = posterImage();
    if (!image) return;
    setFrom(boxOf(image));
    setTarget(fit());
    setPreview(image.currentSrc || image.src);
    setZoomed(true);
    setOpen(true);
  };

  const hide = useCallback(() => {
    // Back to wherever the poster now is, in case the page has scrolled.
    const image = posterImage();
    if (image) setFrom(boxOf(image));
    setOpen(false);
  }, []);

  useEffect(() => {
    if (!open) return;
    dialogRef.current?.focus();
    const onResize = () => setTarget(fit());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [open, fit]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      hide();
    }
    // Nothing else to reach while it is open, so focus stays on the dialog.
    if (event.key === "Tab") event.preventDefault();
  };

  const transition = { duration: reduceMotion ? 0 : 0.55, ease: EASE };
  const fade = { duration: reduceMotion ? 0 : 0.4, ease: "easeOut" as const };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="utc-poster-zoom"
        aria-label={`View the ${alt} full screen`}
        aria-haspopup="dialog"
        data-zoomed={zoomed || undefined}
        onClick={show}
      >
        <Image src={src} alt={alt} width={width} height={height} sizes={sizes} priority={priority} unoptimized={unoptimized} />
      </button>

      {zoomed && createPortal(
        <AnimatePresence
          custom={from}
          onExitComplete={() => {
            setZoomed(false);
            buttonRef.current?.focus({ preventScroll: true });
          }}
        >
          {open && from && target && (
            <div
              key="poster"
              ref={dialogRef}
              className="utc-poster-view"
              role="dialog"
              aria-modal="true"
              aria-label={alt}
              tabIndex={-1}
              onClick={hide}
              onKeyDown={onKeyDown}
            >
              <motion.div
                className="utc-poster-view-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={fade}
              />
              <motion.div
                className="utc-poster-view-image"
                custom={from}
                variants={{
                  ticket: (box: Box) => box,
                  screen: target,
                }}
                initial="ticket"
                animate="screen"
                exit="ticket"
                transition={transition}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- the already-loaded preview, shown until the full image arrives */}
                <img src={preview} alt="" aria-hidden="true" />
                <Image src={src} alt={alt} fill sizes={`${Math.round(FILL * 100 * (width / height))}vh`} unoptimized={unoptimized} />
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
