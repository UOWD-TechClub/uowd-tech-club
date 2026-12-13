"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { EventArrow } from "@/components/events/EventCard";
import { GalleryLightbox, type LightboxSet } from "./GalleryLightbox";
import { SkeletonImage } from "./SkeletonImage";
import type { GalleryView } from "@/lib/cms/gallery";
import {
  GALLERY_FILTERS,
  type GalleryFilter,
  type GalleryFolder,
  type GalleryItem,
  type GalleryPhoto,
} from "./galleryContent";

type Row = { tiles: { item: GalleryItem; share: number }[] };

const FOLDERS_PER_ROW = 3;
// `all` shows this many rows at first, and "Load more" adds as many again.
const ROWS_PER_PAGE = 3;

// `all` is rows of loose photos mixed with folders; `workshops` and
// `hackathons` are a folder per event, three to a row.
function rowsFor(view: GalleryView, filter: GalleryFilter): Row[] {
  if (filter === "all") return view.rows.map((tiles) => ({ tiles }));
  const folders = filter === "workshops" ? view.workshops : view.hackathons;
  const rows: Row[] = [];
  for (let i = 0; i < folders.length; i += FOLDERS_PER_ROW) {
    rows.push({
      tiles: folders.slice(i, i + FOLDERS_PER_ROW).map((item) => ({ item, share: 1 / FOLDERS_PER_ROW })),
    });
  }
  return rows;
}

// Where each row's tiles start in the rise-in order. With `paged`, each page
// of rows rises in from its own first tile, so loaded rows don't wait.
function riseStarts(rows: Row[], paged: boolean): number[] {
  const starts: number[] = [];
  let count = 0;
  rows.forEach((row, rowIndex) => {
    if (paged && rowIndex % ROWS_PER_PAGE === 0) count = 0;
    starts.push(count);
    count += row.tiles.length;
  });
  return starts;
}

// The Gallery page: a heading, terminal-prompt filters, and one grid of loose
// photos and event folders. A photo opens with the other loose photos to step
// through; a folder opens with its own set.
export function Gallery({ view }: { view: GalleryView }) {
  const [filter, setFilter] = useState<GalleryFilter>("all");
  const [open, setOpen] = useState<LightboxSet | null>(null);
  // From the first open until the window has finished closing.
  const [opened, setOpened] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const [shownRows, setShownRows] = useState(ROWS_PER_PAGE);
  const grid = useRef<HTMLDivElement>(null);
  // Set by "Load more", so focus moves to the first tile it adds.
  const focusNewTiles = useRef(false);

  const allRows = useMemo(() => rowsFor(view, filter), [view, filter]);
  const paged = filter === "all";
  const rows = useMemo(
    () => (paged ? allRows.slice(0, shownRows) : allRows),
    [allRows, paged, shownRows],
  );
  const hasMore = paged && shownRows < allRows.length;

  useEffect(() => {
    if (!focusNewTiles.current) return;
    focusNewTiles.current = false;
    grid.current
      ?.querySelectorAll<HTMLElement>(".utc-gallery-row")
      [shownRows - ROWS_PER_PAGE]?.querySelector<HTMLElement>(".utc-gallery-tile")
      ?.focus();
  }, [shownRows]);

  // The loose photos showing, in grid order: the set a single photo opens in.
  const loosePhotos = useMemo(
    () =>
      rows.flatMap((row) =>
        row.tiles.flatMap(({ item }) => (item.kind === "photo" ? [item.photo] : [])),
      ),
    [rows],
  );

  const openPhoto = (photo: GalleryPhoto, button: HTMLElement) => {
    opener.current = button;
    setOpened(true);
    setOpen({ photos: loosePhotos, start: loosePhotos.indexOf(photo), path: "~/gallery/" });
  };

  const openFolder = (folder: GalleryFolder, button: HTMLElement) => {
    opener.current = button;
    setOpened(true);
    setOpen({ photos: folder.photos, start: 0, path: `~/gallery/${folder.slug}/`, title: folder.title });
  };

  const rowStarts = useMemo(() => riseStarts(rows, paged), [rows, paged]);

  return (
    <section className="utc-gallery" aria-labelledby="utc-gallery-title">
      <header className="utc-gallery-heading">
        <h1 id="utc-gallery-title">
          Gallery<span className="hero-underscore" aria-hidden="true" />
        </h1>
        <div className="utc-gallery-filters" role="group" aria-label="Filter the gallery">
          {GALLERY_FILTERS.map((name) => (
            <button
              key={name}
              type="button"
              className="utc-gallery-filter"
              aria-pressed={filter === name}
              onClick={() => {
                setFilter(name);
                setShownRows(ROWS_PER_PAGE);
              }}
            >
              &gt;_{name}
            </button>
          ))}
        </div>
      </header>

      <div className="utc-gallery-grid" data-filter={filter} ref={grid}>
        {rows.map((row, rowIndex) => (
          <div key={`${filter}-${rowIndex}`} className="utc-gallery-row">
            {row.tiles.map(({ item, share }, tileIndex) => {
              const style = {
                "--share": share,
                "--i": rowStarts[rowIndex] + tileIndex,
              } as CSSProperties;

              if (item.kind === "folder") {
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="utc-gallery-tile utc-gallery-folder"
                    style={style}
                    aria-haspopup="dialog"
                    aria-label={`Open the ${item.title} folder, ${item.photos.length} photos`}
                    onClick={(event) => openFolder(item, event.currentTarget)}
                  >
                    <span className="utc-gallery-folder-back" aria-hidden="true" />
                    {/* The first three photos, tucked in the folder. They
                        slide up a little on hover. */}
                    <span className="utc-gallery-folder-papers" aria-hidden="true">
                      {item.photos.slice(0, 3).map((photo, index) => (
                        <span key={photo.file} className="utc-gallery-folder-paper" data-paper={index}>
                          <SkeletonImage
                            src={photo.src}
                            alt=""
                            fill
                            sizes="(max-width: 900px) 70vw, 20vw"
                            style={{ objectPosition: photo.position }}
                          />
                        </span>
                      ))}
                    </span>
                    <span className="utc-gallery-folder-front">
                      <span className="utc-gallery-folder-title">{item.title}</span>
                      <span className="utc-gallery-folder-button" aria-hidden="true">
                        Open folder
                      </span>
                    </span>
                  </button>
                );
              }

              const { photo } = item;
              return (
                <button
                  key={item.id}
                  type="button"
                  className="utc-gallery-tile utc-gallery-photo"
                  style={style}
                  aria-haspopup="dialog"
                  aria-label={`Open ${photo.file}: ${photo.alt}`}
                  onClick={(event) => openPhoto(photo, event.currentTarget)}
                >
                  <SkeletonImage
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    sizes="(max-width: 700px) 92vw, 44vw"
                    loading="eager"
                    style={{ objectPosition: photo.position }}
                  />
                  <span className="utc-gallery-file">{photo.file}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {paged && (
        <p className="sr-only" aria-live="polite">
          Showing {rows.length} of {allRows.length} rows
        </p>
      )}

      {hasMore && (
        <button
          type="button"
          className="utc-gallery-more"
          onClick={() => {
            focusNewTiles.current = true;
            setShownRows((count) => count + ROWS_PER_PAGE);
          }}
        >
          Load more <EventArrow />
        </button>
      )}

      {opened && (
        <GalleryLightbox
          set={open}
          onClose={() => setOpen(null)}
          onClosed={() => {
            setOpened(false);
            opener.current?.focus({ preventScroll: true });
          }}
        />
      )}
    </section>
  );
}
