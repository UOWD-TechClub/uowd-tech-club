"use client";

import { type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, useActionState, useEffect, useMemo, useRef, useState } from "react";
import { Crop, GripHorizontal, Pencil, Repeat2, Search, Trash2 } from "lucide-react";
import { saveGallery, type GallerySaveState } from "@/app/admin/(portal)/gallery/actions";
import { GALLERY_TILE_SHARES, type GalleryPhoto } from "@/components/gallery/galleryContent";
import type { GalleryCategory, GalleryDoc, GalleryFolderRecord, GallerySingleRecord, GalleryTileSize } from "@/lib/cms/types";
import { FormMessage } from "./FormBits";
import { uploadImage } from "./uploadImage";

type FolderPhoto = GalleryFolderRecord["photos"][number];
type View = "layout" | "folders" | "photos";
type Selection = { kind: "folder" | "photo"; id: string } | null;

const CATEGORY_LABELS: Record<GalleryCategory, string> = { workshop: "Workshops", hackathon: "Hackathons", none: "All only" };
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai" }).format(new Date());
const fileName = (name: string) => name.replace(/\.[^.]+$/, "").toUpperCase().slice(0, 40) + ".JPG";
const slugOf = (text: string) => text.toLowerCase().replace(/['’]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

function move<T>(list: T[], index: number, by: -1 | 1): T[] {
  const to = index + by;
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

/** Uploads several images, one after another, with a progress count. */
function useUploader() {
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  async function upload(files: FileList | File[]): Promise<FolderPhoto[]> {
    const list = [...files];
    const done: FolderPhoto[] = [];
    setError(null);
    for (const [i, file] of list.entries()) {
      setProgress(`Uploading ${i + 1} of ${list.length}…`);
      try {
        const image = await uploadImage(file);
        done.push({ file: fileName(file.name), src: image.src, alt: "", width: image.width, height: image.height });
      } catch (problem) {
        setError(`${file.name}: ${problem instanceof Error ? problem.message : "upload failed"}`);
      }
    }
    setProgress(null);
    return done;
  }
  return { upload, progress, error };
}

/** One card on the board: a photo, or a folder shown as a stack. */
type Tile = {
  id: string;
  kind: "folder" | "photo";
  title: string;
  src?: string;
  position?: string;
  width?: number;
  height?: number;
  /** A folder's photo count. */
  count?: number;
  /** Its part of the row's width, as on the Gallery page. */
  share: number;
  /** What the search looks in: the title and the file names. */
  search?: string;
  /** A loose photo's file name, shown on it as on the site. */
  file?: string;
  /** A folder's first three photos, tucked in its folder card. */
  papers?: { src: string; position?: string }[];
};

/** Swaps two items: a dragged tile and the one it is dropped on trade places. */
function swap<T>(list: T[], idOf: (item: T) => string, a: string, b: string): T[] {
  const i = list.findIndex((item) => idOf(item) === a);
  const j = list.findIndex((item) => idOf(item) === b);
  if (i < 0 || j < 0 || i === j) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

const KEYWORDS: Record<string, number> = { left: 0, top: 0, center: 50, right: 100, bottom: 100 };

/** A focus point ("center 40%", "left top", "30% 70%") as x and y percentages. */
function focusOf(position?: string): [number, number] {
  const parts = (position ?? "").trim().split(/\s+/).filter(Boolean);
  const value = (part: string) => (part.endsWith("%") ? Number.parseFloat(part) : KEYWORDS[part] ?? 50);
  if (!parts.length) return [50, 50];
  if (parts.length === 1) return parts[0] === "top" || parts[0] === "bottom" ? [50, value(parts[0])] : [value(parts[0]), 50];
  const [a, b] = parts;
  return a === "top" || a === "bottom" || b === "left" || b === "right" ? [value(b), value(a)] : [value(a), value(b)];
}

const clamp = (n: number) => Math.round(Math.min(100, Math.max(0, n)));

/**
 * `title` is the page heading: the manager puts its save status and Publish
 * beside it. `initial` is the gallery's admin copy, and `unpublished` says it
 * differs from what the website shows.
 */
export function GalleryManager({ title, initial, version: initialVersion, unpublished: initialUnpublished }: { title: ReactNode; initial: GalleryDoc; version: number; unpublished: boolean }) {
  const [doc, setDoc] = useState(initial);
  const [version, setVersion] = useState(initialVersion);
  // Changes on the board not yet saved, and saved ones not yet on the website.
  const [dirty, setDirty] = useState(false);
  const [unpublished, setUnpublished] = useState(initialUnpublished);
  const [view, setView] = useState<View>("layout");
  const [query, setQuery] = useState("");
  // The tile with the tool bar over it, the one open in the editor, and the
  // one whose focus point is being set.
  const [selected, setSelected] = useState<Selection>(null);
  const [editing, setEditing] = useState<Selection>(null);
  const [cropping, setCropping] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const closeOnSave = useRef(false);
  const saveForm = useRef<HTMLFormElement>(null);
  const intentInput = useRef<HTMLInputElement>(null);
  // Which button sent the save form, for its "…ing" label.
  const [submitting, setSubmitting] = useState<"save" | "publish">("save");
  const [state, action, pending] = useActionState<GallerySaveState, FormData>(async (previous, form) => {
    const result = await saveGallery(previous, form);
    // The next save must name the version this one made.
    if (result.saved) {
      setVersion(result.saved);
      setDirty(false);
      setUnpublished(Boolean(result.unpublished));
      if (closeOnSave.current && !result.error) setEditing(null);
    }
    closeOnSave.current = false;
    return result;
  }, {});
  /** Done saves the board into the admin copy; Publish also puts it on the website. */
  const submit = (intent: "save" | "publish") => {
    if (intentInput.current) intentInput.current.value = intent;
    setSubmitting(intent);
    saveForm.current?.requestSubmit();
  };
  const uploader = useUploader();
  const addFolder = useRef<HTMLInputElement>(null);
  const addPhotos = useRef<HTMLInputElement>(null);
  const replaceInput = useRef<HTMLInputElement>(null);
  const replacing = useRef<Selection>(null);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const select = (next: Selection) => {
    setSelected(next);
    if (next?.id !== cropping) setCropping(null);
  };

  // A click away from the tiles, or Esc, puts the tool bar away.
  useEffect(() => {
    if (!selected || editing) return;
    const away = (event: PointerEvent) => {
      if (!(event.target as Element).closest?.(".adm-gb-tile")) select(null);
    };
    const escape = (event: KeyboardEvent) => event.key === "Escape" && select(null);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", escape);
    };
  });

  const update = (next: (doc: GalleryDoc) => GalleryDoc) => {
    setDoc(next);
    setDirty(true);
  };

  const tiles = useMemo(() => {
    const map = new Map<string, Omit<Tile, "share">>();
    for (const folder of doc.folders) {
      const [cover] = folder.photos;
      map.set(folder.id, { id: folder.id, kind: "folder", title: folder.title, src: cover?.src, position: cover?.position, width: cover?.width, height: cover?.height, count: folder.photos.length, papers: folder.photos.slice(0, 3).map(({ src, position }) => ({ src, position })), search: [folder.title, ...folder.photos.map((p) => p.file)].join(" ").toLowerCase() });
    }
    for (const single of doc.singles) {
      const { photo } = single;
      map.set(single.id, { id: single.id, kind: "photo", title: photo.event, src: photo.src, position: photo.position, width: photo.width, height: photo.height, file: photo.file, search: `${photo.event} ${photo.file}`.toLowerCase() });
    }
    return map;
  }, [doc]);

  const inAll = new Set(doc.all.map((tile) => tile.id));
  const folder = editing?.kind === "folder" ? doc.folders.find((item) => item.id === editing.id) : undefined;
  const single = editing?.kind === "photo" ? doc.singles.find((item) => item.id === editing.id) : undefined;

  const setFolder = (id: string, change: (folder: GalleryFolderRecord) => GalleryFolderRecord) =>
    update((current) => ({ ...current, folders: current.folders.map((item) => (item.id === id ? change(item) : item)) }));
  const setSingle = (id: string, change: (photo: GalleryPhoto) => GalleryPhoto) =>
    update((current) => ({ ...current, singles: current.singles.map((item) => (item.id === id ? { ...item, photo: change(item.photo) } : item)) }));
  // A folder's cover is its first photo.
  const setCover = (target: NonNullable<Selection>, patch: Partial<FolderPhoto>) =>
    target.kind === "folder"
      ? setFolder(target.id, (current) => ({ ...current, photos: current.photos.map((photo, i) => (i === 0 ? { ...photo, ...patch } : photo)) }))
      : setSingle(target.id, (current) => ({ ...current, ...patch }));
  const toggleAll = (id: string, kind: "folder" | "photo", on: boolean) =>
    update((current) => ({
      ...current,
      all: on ? [...current.all, { id, size: kind === "folder" ? "folder" : "wide" }] : current.all.filter((tile) => tile.id !== id),
    }));
  const rename = (from: string, to: string) =>
    update((current) => ({
      ...current,
      folders: current.folders.map((item) => (item.id === from ? { ...item, id: to, slug: to } : item)),
      all: current.all.map((tile) => (tile.id === from ? { ...tile, id: to } : tile)),
    }));
  const remove = (id: string) => {
    update((current) => ({
      ...current,
      folders: current.folders.filter((item) => item.id !== id),
      singles: current.singles.filter((item) => item.id !== id),
      all: current.all.filter((tile) => tile.id !== id),
    }));
    if (selected?.id === id) select(null);
    if (editing?.id === id) setEditing(null);
  };
  const confirmRemove = (tile: Pick<Tile, "id" | "kind" | "title">) =>
    window.confirm(`Delete the ${tile.kind === "folder" ? "folder" : "photo"} “${tile.title}”? (It is gone from the site once you publish.)`) && remove(tile.id);

  // Drag-and-drop swaps two tiles, and the arrow keys move one along, in
  // whichever list the view shows.
  const swapView = (from: string, to: string) =>
    update((current) =>
      view === "layout"
        ? { ...current, all: swap(current.all, (tile) => tile.id, from, to) }
        : view === "folders"
          ? { ...current, folders: swap(current.folders, (item) => item.id, from, to) }
          : { ...current, singles: swap(current.singles, (item) => item.id, from, to) },
    );
  const shift = (index: number, by: -1 | 1) =>
    update((current) =>
      view === "layout"
        ? { ...current, all: move(current.all, index, by) }
        : view === "folders"
          ? { ...current, folders: move(current.folders, index, by) }
          : { ...current, singles: move(current.singles, index, by) },
    );

  async function newFolder(files: FileList) {
    const photos = await uploader.upload(files);
    if (!photos.length) return;
    let id = "new-folder";
    for (let n = 2; tiles.has(id); n++) id = `new-folder-${n}`;
    const record: GalleryFolderRecord = { kind: "folder", id, slug: id, title: "New folder", date: today(), credit: "Media team", category: "workshop", photos };
    update((current) => ({ ...current, folders: [record, ...current.folders] }));
    setView("folders");
    select({ kind: "folder", id });
    setEditing({ kind: "folder", id });
  }

  async function newPhotos(files: FileList) {
    const photos = await uploader.upload(files);
    if (!photos.length) return;
    const records: GallerySingleRecord[] = photos.map((photo) => ({
      kind: "photo",
      id: `img-${crypto.randomUUID().slice(0, 8)}`,
      photo: { ...photo, event: "New photo", date: today(), credit: "Media team" },
    }));
    update((current) => ({
      ...current,
      singles: [...records, ...current.singles],
      all: [...records.map((record) => ({ id: record.id, size: "wide" as GalleryTileSize })), ...current.all],
    }));
    setView("photos");
    select({ kind: "photo", id: records[0].id });
    setEditing({ kind: "photo", id: records[0].id });
  }

  async function replace(files: FileList) {
    const target = replacing.current;
    if (!target) return;
    const [uploaded] = await uploader.upload([files[0]]);
    // A new photo starts with its focus in the middle.
    if (uploaded) setCover(target, { src: uploaded.src, width: uploaded.width, height: uploaded.height, position: undefined });
  }

  // The All view in rows of three, sized as on the Gallery page: a full
  // row's shares are scaled to fill it, a short last row keeps the usual sizes.
  const rows = useMemo(() => {
    const placed = doc.all.flatMap(({ id, size }) => {
      const tile = tiles.get(id);
      if (!tile) return [];
      return [{ ...tile, size, share: GALLERY_TILE_SHARES[tile.kind === "folder" ? "folder" : size === "folder" ? "wide" : size] }];
    });
    const out: (typeof placed)[] = [];
    for (let i = 0; i < placed.length; i += 3) {
      const row = placed.slice(i, i + 3);
      if (row.length === 3) {
        const total = row.reduce((sum, tile) => sum + tile.share, 0);
        for (const tile of row) tile.share /= total;
      }
      out.push(row);
    }
    return out;
  }, [doc.all, tiles]);

  // The search narrows each view. The All view keeps its rows, so the
  // layout still reads as on the site: rows with no match are hidden and the
  // other tiles in a matching row are faded.
  const needle = query.trim().toLowerCase();
  const matches = (tile: Pick<Tile, "search">) => !needle || Boolean(tile.search?.includes(needle));
  const flat: Tile[] =
    view === "folders"
      ? doc.folders.map((item) => ({ ...tiles.get(item.id)!, share: 1 / 3 }))
      : view === "photos"
        ? doc.singles.map((item) => ({ ...tiles.get(item.id)!, share: 1 / 3 }))
        : [];
  const flatShown = flat.map((tile, index) => ({ tile, index })).filter(({ tile }) => matches(tile));
  const rowsShown = rows.map((row, r) => ({ row, r })).filter(({ row }) => row.some(matches));
  const outside = [...tiles.values()].filter((tile) => !inAll.has(tile.id) && matches(tile)).map((tile) => ({ ...tile, share: 1 / 3 }));

  /** The props every tile shares; `index` is its place in the view's list. */
  const tileProps = (tile: Tile, index: number, total: number, { movable = true } = {}) => ({
    tile,
    align: (index % 3 === 0 ? "start" : index % 3 === 2 || index === total - 1 ? "end" : "center") as Align,
    selected: selected?.id === tile.id,
    cropping: cropping === tile.id,
    dragging: dragging === tile.id,
    drop: Boolean(movable && dragging && dragging !== tile.id && over === tile.id),
    movable,
    first: index === 0,
    last: index === total - 1,
    onSelect: () => select({ kind: tile.kind, id: tile.id }),
    onEdit: () => {
      select({ kind: tile.kind, id: tile.id });
      setEditing({ kind: tile.kind, id: tile.id });
    },
    onReplace: () => {
      replacing.current = { kind: tile.kind, id: tile.id };
      replaceInput.current?.click();
    },
    onCrop: () => setCropping((current) => (current === tile.id ? null : tile.id)),
    onFocus: (position: string) => setCover({ kind: tile.kind, id: tile.id }, { position }),
    onDelete: () => confirmRemove(tile),
    onShift: (by: -1 | 1) => shift(index, by),
    onDragStart: () => setDragging(tile.id),
    onDragEnd: () => {
      setDragging(null);
      setOver(null);
    },
    onOver: () => dragging && over !== tile.id && setOver(tile.id),
    onDrop: () => {
      if (dragging && over) swapView(dragging, over);
      setDragging(null);
      setOver(null);
    },
  });

  return (
    <>
      {/* The heading, with the save status and Publish on its right. Publish
          submits the save form in the row below, saving the board first if it
          has unsaved changes, and puts the admin copy on the website. */}
      <div className="adm-head">
        {title}
        <div className="adm-head-end">
          <span className="adm-status-text" data-dirty={dirty || unpublished || undefined}>
            {dirty ? "● Unsaved changes" : unpublished ? "● Unpublished changes" : state.published ? "✓ Published" : "Up to date"}
          </span>
          <button type="button" className="adm-btn" onClick={() => submit("publish")} disabled={pending || (!dirty && !unpublished)}>
            {pending && submitting === "publish" ? "Publishing…" : "Publish"}
          </button>
        </div>
      </div>
      <section aria-label="Gallery items" className="adm-gb">
        <input ref={addFolder} type="file" accept="image/*" multiple className="adm-sr" aria-label="Photos for a new folder" onChange={(e) => e.target.files?.length && newFolder(e.target.files).finally(() => (e.target.value = ""))} />
        <input ref={addPhotos} type="file" accept="image/*" multiple className="adm-sr" aria-label="Loose photos to add" onChange={(e) => e.target.files?.length && newPhotos(e.target.files).finally(() => (e.target.value = ""))} />
        <input ref={replaceInput} type="file" accept="image/*" className="adm-sr" aria-label="Replacement photo" onChange={(e) => e.target.files?.length && replace(e.target.files).finally(() => (e.target.value = ""))} />
        {(state.error || uploader.error || uploader.progress) && (
          <div style={{ display: "grid", gap: 10, marginBottom: 16 }}>
            <FormMessage error={state.error ?? uploader.error ?? undefined} />
            {uploader.progress && <p className="adm-flash">{uploader.progress}</p>}
          </div>
        )}

        {/* The view, picked from a dropdown, then the search, stretching to
            + Folder and + Photos. */}
        <form ref={saveForm} id="adm-gallery-save" action={action} className="adm-gb-bar">
          <select aria-label="Show" className="adm-select adm-filter-select" data-viewing value={view} onChange={(e) => setView(e.target.value as View)}>
            <option value="layout">All view ({doc.all.length})</option>
            <option value="folders">Folders ({doc.folders.length})</option>
            <option value="photos">Loose photos ({doc.singles.length})</option>
          </select>
          <div className="adm-search">
            <Search aria-hidden="true" className="adm-search-icon" />
            <input
              type="search"
              className="adm-input adm-search-input"
              data-viewing
              placeholder="Search the gallery"
              aria-label="Search the gallery"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              // Enter would submit the form around it, which publishes.
              onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
            />
          </div>
          <div className="adm-head-end">
            <input type="hidden" name="gallery" value={JSON.stringify(doc)} />
            <input type="hidden" name="version" value={version} />
            <input type="hidden" name="changed" value={dirty ? "1" : "0"} />
            <input ref={intentInput} type="hidden" name="intent" defaultValue="save" />
            <button type="button" className="adm-btn" onClick={() => addFolder.current?.click()} disabled={Boolean(uploader.progress)}>
              + Folder
            </button>
            <button type="button" className="adm-btn" onClick={() => addPhotos.current?.click()} disabled={Boolean(uploader.progress)}>
              + Photos
            </button>
          </div>
        </form>

        {view === "layout" ? (
          <>
            {rowsShown.length ? (
              <div className="adm-gb-board">
                {rowsShown.map(({ row, r }) => (
                  <div key={r} className="adm-gb-row">
                    <span className="adm-gb-row-label">Row {r + 1}</span>
                    <ol className="adm-gb-tiles" start={r * 3 + 1}>
                      {row.map((tile, i) => (
                        <BoardTile
                          key={tile.id}
                          {...tileProps(tile, r * 3 + i, doc.all.length)}
                          align={i === 0 ? "start" : i === row.length - 1 && row.length > 1 ? "end" : "center"}
                          dimmed={!matches(tile)}
                          size={
                            tile.kind === "photo" ? (
                              <select
                                aria-label={`${tile.title} width`}
                                className="adm-select adm-gb-size"
                                value={tile.size}
                                onChange={(e) => update((current) => ({ ...current, all: current.all.map((entry) => (entry.id === tile.id ? { ...entry, size: e.target.value as GalleryTileSize } : entry)) }))}
                              >
                                <option value="wide">Wide</option>
                                <option value="narrow">Narrow</option>
                              </select>
                            ) : undefined
                          }
                        />
                      ))}
                    </ol>
                  </div>
                ))}
              </div>
            ) : (
              <p className="adm-empty">{needle ? `Nothing in the All view matches “${query.trim()}”.` : "Nothing in the All view yet."}</p>
            )}

            <div className="adm-section adm-gb-outside">
              <h3 className="adm-section-title">Not in the All view</h3>
              {outside.length ? (
                <ul className="adm-gb-grid">
                  {outside.map((tile, index) => (
                    <BoardTile
                      key={tile.id}
                      {...tileProps(tile, index, outside.length, { movable: false })}
                      size={
                        <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => toggleAll(tile.id, tile.kind, true)}>
                          + Add
                        </button>
                      }
                    />
                  ))}
                </ul>
              ) : (
                <p className="adm-note">{needle ? "Nothing here matches." : "Everything is in the All view."}</p>
              )}
            </div>
          </>
        ) : flatShown.length ? (
          <ol className="adm-gb-grid">
            {flatShown.map(({ tile, index }) => {
              const category = tile.kind === "folder" ? doc.folders.find((item) => item.id === tile.id)?.category : undefined;
              return (
                <BoardTile
                  key={tile.id}
                  {...tileProps(tile, index, flat.length)}
                  size={
                    <span className="adm-gb-tags">
                      {category && <span className="adm-tag">{CATEGORY_LABELS[category]}</span>}
                      {!inAll.has(tile.id) && <span className="adm-tag" style={{ borderStyle: "dashed" }}>Not in All</span>}
                    </span>
                  }
                />
              );
            })}
          </ol>
        ) : (
          <p className="adm-empty">{needle ? `Nothing matches “${query.trim()}”.` : "Nothing here yet."}</p>
        )}
      </section>

      {(folder || single) && (
        <EditDialog
          heading={folder ? "Edit folder" : "Edit photo"}
          onClose={() => setEditing(null)}
          deleteLabel={folder ? "Delete folder" : "Delete photo"}
          onDelete={() => {
            const item = folder ? { id: folder.id, kind: "folder" as const, title: folder.title } : { id: single!.id, kind: "photo" as const, title: single!.photo.event };
            confirmRemove(item);
          }}
          // Done saves the whole board into the admin copy, as the events
          // editor's Done does, and closes the editor once it is saved; the
          // page's Publish puts it on the website. Save draft closes it and
          // keeps the changes on the board, unsaved.
          onDone={() => {
            if (!dirty) return setEditing(null);
            closeOnSave.current = true;
            submit("save");
          }}
          pending={pending}
          saving={pending && submitting === "save"}
          error={state.error}
        >
          {folder ? (
            <FolderEditor
              key={folder.id}
              folder={folder}
              taken={(id) => id !== folder.id && tiles.has(id)}
              inAll={inAll.has(folder.id)}
              onChange={(change) => setFolder(folder.id, change)}
              onRename={(to) => {
                rename(folder.id, to);
                setEditing({ kind: "folder", id: to });
                select({ kind: "folder", id: to });
              }}
              onAll={(on) => toggleAll(folder.id, "folder", on)}
              upload={uploader.upload}
              uploading={uploader.progress}
            />
          ) : single ? (
            <PhotoEditor
              key={single.id}
              photo={single.photo}
              inAll={inAll.has(single.id)}
              onChange={(change) => setSingle(single.id, change)}
              onAll={(on) => toggleAll(single.id, "photo", on)}
              upload={uploader.upload}
            />
          ) : null}
        </EditDialog>
      )}
    </>
  );
}

type Align = "start" | "center" | "end";

/** A tile on the board. The grip drags it (or moves it with the arrow keys),
 * a click selects it and brings up its tool bar, a double-click edits it. */
function BoardTile({ tile, align, dimmed, selected, cropping, dragging, drop, movable, first, last, size, onSelect, onEdit, onReplace, onCrop, onFocus, onDelete, onShift, onDragStart, onDragEnd, onOver, onDrop }: {
  tile: Tile;
  align: Align;
  /** Faded: it does not match the search. */
  dimmed?: boolean;
  selected: boolean;
  cropping: boolean;
  dragging: boolean;
  /** A tile is being dragged over this one: dropping it swaps the two. */
  drop: boolean;
  movable: boolean;
  first: boolean;
  last: boolean;
  /** The foot's control: the width picker, an Add button or tags. */
  size?: ReactNode;
  onSelect: () => void;
  onEdit: () => void;
  onReplace: () => void;
  onCrop: () => void;
  onFocus: (position: string) => void;
  onDelete: () => void;
  onShift: (by: -1 | 1) => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  onOver: () => void;
  onDrop: () => void;
}) {
  const card = useRef<HTMLDivElement>(null);
  // A folder's heading on two lines or more: its tags stack in a column, in
  // the corner clear of the heading, rather than sitting in one row over it.
  const folderTitle = useRef<HTMLSpanElement>(null);
  const [tallTitle, setTallTitle] = useState(false);
  useEffect(() => {
    const title = folderTitle.current;
    if (!title) return;
    const measure = () => {
      const lineHeight = parseFloat(getComputedStyle(title).lineHeight) || title.offsetHeight;
      setTallTitle(title.offsetHeight > lineHeight * 1.5);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(title);
    return () => observer.disconnect();
  }, [tile.title, tile.kind, cropping]);
  const [x, y] = focusOf(tile.position);
  const ratio = tile.width && tile.height ? tile.width / tile.height : 1.5;

  // While cropping, the whole photo shows and a press or drag on it sets the
  // point the tile's crop keeps in view.
  const focusAt = (event: ReactPointerEvent<HTMLSpanElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    onFocus(`${clamp(((event.clientX - box.left) / box.width) * 100)}% ${clamp(((event.clientY - box.top) / box.height) * 100)}%`);
  };

  const grip = movable && (
    <button
      type="button"
      className="adm-gb-handle"
      draggable
      aria-label={`Move ${tile.title}: drag it, or use the arrow keys`}
      title="Drag to move"
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData(DRAG_TYPE, tile.id);
        if (card.current) event.dataTransfer.setDragImage(card.current, 24, 24);
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      onKeyDown={(event) => {
        const by = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : 0;
        if (!by || (by === -1 && first) || (by === 1 && last)) return;
        event.preventDefault();
        onShift(by);
      }}
    >
      <GripHorizontal aria-hidden="true" />
    </button>
  );
  // A folder card while its focus point is being set shows as a plain tile,
  // with the whole cover to click on.
  // Every folder is drawn as on the Gallery page: tabbed, with its photos
  // tucked in, which slide up out of it on hover.
  const folderCard = tile.kind === "folder" && !cropping;
  // And every photo as on the site: the picture edge to edge, its file name
  // over a cobalt wash at the top.
  const photoCard = tile.kind === "photo" && !cropping;

  return (
    <li
      className={folderCard ? "adm-gb-tile adm-gf-tile" : photoCard ? "adm-gb-tile adm-gp-tile" : "adm-gb-tile"}
      data-kind={tile.kind}
      data-selected={selected || undefined}
      data-dragging={dragging || undefined}
      data-dimmed={dimmed || undefined}
      data-drop={drop || undefined}
      style={{ "--share": tile.share } as CSSProperties}
      onDragOver={(event) => {
        if (!movable || !event.dataTransfer.types.includes(DRAG_TYPE)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        onOver();
      }}
      onDrop={(event) => {
        if (!movable || !event.dataTransfer.types.includes(DRAG_TYPE)) return;
        event.preventDefault();
        onDrop();
      }}
    >
      {selected && (
        <div className="adm-gb-tools" role="toolbar" aria-label={`${tile.title}: tools`} data-align={align}>
          <button type="button" data-viewing onClick={onEdit}>
            <Pencil aria-hidden="true" /> Edit
          </button>
          <button type="button" onClick={onReplace}>
            <Repeat2 aria-hidden="true" /> Replace
          </button>
          <button type="button" onClick={onCrop} aria-pressed={cropping}>
            <Crop aria-hidden="true" /> {cropping ? "Done" : "Crop focus"}
          </button>
          <button type="button" className="adm-gb-tool-danger" onClick={onDelete}>
            <Trash2 aria-hidden="true" /> Delete
          </button>
        </div>
      )}
      {folderCard ? (
        // A click selects it, a double-click or Open folder edits it.
        <div ref={card} className="adm-gf" onClick={onSelect} onDoubleClick={onEdit}>
          {grip}
          <span className="adm-gf-back" aria-hidden="true" />
          <span className="adm-gf-papers" aria-hidden="true">
            {(tile.papers ?? []).map((paper, index) => (
              <span key={index} className="adm-gf-paper" data-paper={index}>
                {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of any upload */}
                <img src={paper.src} alt="" draggable={false} style={{ objectPosition: paper.position }} />
              </span>
            ))}
          </span>
          <span className="adm-gf-front" data-tall-title={tallTitle || undefined}>
            {size && <span className="adm-gf-tags">{size}</span>}
            <span ref={folderTitle} className="adm-gf-title">{tile.title}</span>
            <button
              type="button"
              className="adm-gf-open"
              data-viewing
              aria-label={`Open the ${tile.title} folder, ${tile.count} photos`}
              onFocus={onSelect}
              onClick={(event) => {
                event.stopPropagation();
                onEdit();
              }}
            >
              Open folder
            </button>
          </span>
        </div>
      ) : photoCard ? (
        <div ref={card} className="adm-gp">
          {grip}
          <button type="button" className="adm-gp-media" data-viewing aria-label={tile.title} aria-pressed={selected} onClick={onSelect} onDoubleClick={onEdit}>
            {tile.src && (
              // eslint-disable-next-line @next/next/no-img-element -- admin preview of any upload
              <img src={tile.src} alt="" draggable={false} style={{ objectPosition: tile.position }} />
            )}
            <span className="adm-gp-file">{tile.file}</span>
          </button>
          <div className="adm-gp-foot">
            <span className="adm-gp-title">{tile.title}</span>
            {size}
          </div>
        </div>
      ) : (
        <div ref={card} className="adm-gb-card">
          {grip}
          <button
            type="button"
            className="adm-gb-media"
            data-viewing
            aria-label={`${tile.title}${tile.kind === "folder" ? `, folder of ${tile.count} photos` : ""}`}
            aria-pressed={selected}
            data-cropping={cropping || undefined}
            onClick={onSelect}
            onDoubleClick={onEdit}
          >
            {tile.kind === "folder" && (
              <>
                <span className="adm-gb-sheet" data-sheet="2" aria-hidden="true" />
                <span className="adm-gb-sheet" data-sheet="1" aria-hidden="true" />
              </>
            )}
            <span className="adm-gb-frame">
              {cropping ? (
                <span
                  className="adm-gb-crop"
                  // Dragging sets the focus point: the cursor shows its grab ring.
                  data-cursor="grab"
                  style={{ "--ratio": ratio } as CSSProperties}
                  onPointerDown={(event) => {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    focusAt(event);
                  }}
                  onPointerMove={(event) => event.buttons === 1 && focusAt(event)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of any upload */}
                  <img src={tile.src} alt="" draggable={false} />
                  <span className="adm-gb-dot" style={{ left: `${x}%`, top: `${y}%` }} aria-hidden="true" />
                </span>
              ) : tile.src ? (
                // eslint-disable-next-line @next/next/no-img-element -- admin preview of any upload
                <img src={tile.src} alt="" draggable={false} style={{ objectPosition: tile.position }} />
              ) : null}
            </span>
            {tile.kind === "folder" && <span className="adm-gb-count">{tile.count} photos</span>}
          </button>
          <div className="adm-gb-foot">
            <span className="adm-gb-title">{tile.title}</span>
            {size}
          </div>
        </div>
      )}
    </li>
  );
}

const DRAG_TYPE = "application/x-utc-gallery-tile";
const PHOTO_DRAG_TYPE = "application/x-utc-folder-photo";

/** The editor for one folder or photo, in a lightbox like the events page's.
 * It closes only from its ×, Save draft or Done. */
function EditDialog({ heading, onClose, deleteLabel, onDelete, onDone, pending, saving, error, children }: {
  heading: string;
  onClose: () => void;
  deleteLabel: string;
  onDelete: () => void;
  onDone: () => void;
  /** Any save is under way. */
  pending: boolean;
  /** This editor's Done is the save under way. */
  saving: boolean;
  error?: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const box = dialog.current;
    if (!box) return;
    box.setAttribute("closedby", "none");
    if (!box.open) box.showModal();
    const reopen = () => {
      if (box.isConnected && !box.open) box.showModal();
    };
    box.addEventListener("close", reopen);
    return () => box.removeEventListener("close", reopen);
  }, []);

  return (
    <dialog ref={dialog} className="adm-lb adm-gb-lb" aria-labelledby="adm-gb-lb-heading" onCancel={(e) => e.preventDefault()}>
      <div className="adm-lb-frame adm-gb-lb-frame">
        <header className="adm-lb-head">
          <h2 id="adm-gb-lb-heading" className="adm-lb-heading">
            {heading}
            <span className="adm-title-underscore" aria-hidden="true" />
          </h2>
          <button type="button" className="adm-lb-close" data-viewing onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>
        <div className="adm-gb-lb-body">{children}</div>
        <footer className="adm-gb-lb-foot">
          <button type="button" className="adm-btn adm-btn-danger" onClick={onDelete} disabled={pending}>
            {deleteLabel}
          </button>
          <div className="adm-lb-message">
            <FormMessage error={error} />
          </div>
          <div className="adm-lb-actions">
            <button type="button" className="adm-btn adm-btn-ghost" onClick={onClose} disabled={pending}>
              Save draft
            </button>
            <button type="button" className="adm-btn" onClick={onDone} disabled={pending}>
              {saving ? "Saving…" : "Done"}
            </button>
          </div>
        </footer>
      </div>
    </dialog>
  );
}

function Text({ label, value, onChange, type = "text", placeholder, required = false }: { label: string; value?: string; onChange: (value: string) => void; type?: string; placeholder?: string; required?: boolean }) {
  return (
    <label className="adm-field">
      <span className={`adm-label${required ? " adm-required" : ""}`}>{label}</span>
      <input className="adm-input" type={type} value={value ?? ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function AllToggle({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <div className="adm-field">
      <span className="adm-label">In the All view</span>
      <label className="adm-toggle">
        <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />
        <span className="adm-toggle-track" aria-hidden="true" />
        <span>{on ? "Yes" : "No"}</span>
      </label>
    </div>
  );
}

function FolderEditor({ folder, taken, inAll, onChange, onRename, onAll, upload, uploading }: {
  folder: GalleryFolderRecord;
  taken: (id: string) => boolean;
  inAll: boolean;
  onChange: (change: (folder: GalleryFolderRecord) => GalleryFolderRecord) => void;
  onRename: (id: string) => void;
  onAll: (on: boolean) => void;
  upload: (files: FileList) => Promise<FolderPhoto[]>;
  uploading: string | null;
}) {
  const add = useRef<HTMLInputElement>(null);
  const [draggingPhoto, setDraggingPhoto] = useState<number | null>(null);
  const [overPhoto, setOverPhoto] = useState<number | null>(null);
  const set = (patch: Partial<GalleryFolderRecord>) => onChange((current) => ({ ...current, ...patch }));
  const setPhoto = (index: number, patch: Partial<FolderPhoto>) =>
    onChange((current) => ({ ...current, photos: current.photos.map((photo, i) => (i === index ? { ...photo, ...patch } : photo)) }));

  return (
    <div className="adm-form">
      <div className="adm-section-title">
        Photos ({folder.photos.length})
        <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => add.current?.click()} disabled={Boolean(uploading)}>
          {uploading ?? "+ Add photos"}
        </button>
      </div>
      <input
        ref={add}
        type="file"
        accept="image/*"
        multiple
        className="adm-sr"
        aria-label="Add photos to this folder"
        onChange={async (e) => {
          const files = e.target.files;
          if (!files?.length) return;
          const photos = await upload(files);
          e.target.value = "";
          onChange((current) => ({ ...current, photos: [...current.photos, ...photos] }));
        }}
      />
      <div className="adm-photo-grid">
        {folder.photos.map((photo, index) => (
          <div
            key={`${photo.src}-${index}`}
            className="adm-photo"
            data-dragging={draggingPhoto === index || undefined}
            data-drop={(draggingPhoto !== null && draggingPhoto !== index && overPhoto === index) || undefined}
            onDragOver={(event) => {
              if (draggingPhoto === null || !event.dataTransfer.types.includes(PHOTO_DRAG_TYPE)) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              if (overPhoto !== index) setOverPhoto(index);
            }}
            onDrop={(event) => {
              if (draggingPhoto === null || !event.dataTransfer.types.includes(PHOTO_DRAG_TYPE)) return;
              event.preventDefault();
              // The dragged photo and this one trade places.
              const from = draggingPhoto;
              if (from !== index) onChange((current) => ({ ...current, photos: swap(current.photos.map((item, i) => [i, item] as const), ([i]) => String(i), String(from), String(index)).map(([, item]) => item) }));
              setDraggingPhoto(null);
              setOverPhoto(null);
            }}
          >
            {/* The photo is the handle: drag it to change its place. */}
            <span
              className="adm-photo-pic"
              draggable
              title="Drag to move"
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData(PHOTO_DRAG_TYPE, String(index));
                const card = event.currentTarget.parentElement;
                if (card) event.dataTransfer.setDragImage(card, 24, 24);
                setDraggingPhoto(index);
              }}
              onDragEnd={() => {
                setDraggingPhoto(null);
                setOverPhoto(null);
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
              <img src={photo.src} alt="" draggable={false} style={{ objectPosition: photo.position }} />
            </span>
            {folder.photos.length > 1 && (
              <button type="button" className="adm-photo-remove" aria-label={`Remove ${photo.file}`} title="Remove photo" onClick={() => onChange((current) => ({ ...current, photos: current.photos.filter((_, i) => i !== index) }))}>
                ×
              </button>
            )}
            <input className="adm-input" aria-label="File name" value={photo.file} onChange={(e) => setPhoto(index, { file: e.target.value })} />
          </div>
        ))}
      </div>

      {/* The folder's details, under its photos. */}
      <div className="adm-form" style={{ marginTop: 12 }}>
        <label className="adm-field">
          <span className="adm-label adm-required">Title</span>
          <input
            className="adm-input"
            value={folder.title}
            onChange={(e) => set({ title: e.target.value })}
            // A new folder takes its path (/gallery/<slug>/) from its title; a
            // folder already on the site keeps its own, so its links still work.
            onBlur={() => {
              if (!folder.id.startsWith("new-folder")) return;
              const base = slugOf(folder.title);
              if (!base || base.startsWith("new-folder")) return;
              let next = base;
              for (let n = 2; taken(next); n++) next = `${base}-${n}`;
              if (next !== folder.id) onRename(next);
            }}
          />
        </label>
        <label className="adm-field">
          <span className="adm-label adm-required">Listed under</span>
          <select className="adm-select" value={folder.category} onChange={(e) => set({ category: e.target.value as GalleryCategory })}>
            {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <div className="adm-field">
          <span className="adm-label adm-required">Dates</span>
          <div className="adm-row-fields">
            <input aria-label="Start date" type="date" className="adm-input" value={folder.date} onChange={(e) => set({ date: e.target.value })} />
            <input aria-label="End date (optional)" type="date" className="adm-input" value={folder.endDate ?? ""} onChange={(e) => set({ endDate: e.target.value || undefined })} />
          </div>
        </div>
        <Text label="Credit" required value={folder.credit} onChange={(credit) => set({ credit })} />
        <AllToggle on={inAll} onChange={onAll} />
      </div>
    </div>
  );
}

function PhotoEditor({ photo, inAll, onChange, onAll, upload }: {
  photo: GalleryPhoto;
  inAll: boolean;
  onChange: (change: (photo: GalleryPhoto) => GalleryPhoto) => void;
  onAll: (on: boolean) => void;
  upload: (files: FileList) => Promise<FolderPhoto[]>;
}) {
  const replace = useRef<HTMLInputElement>(null);
  const set = (patch: Partial<GalleryPhoto>) => onChange((current) => ({ ...current, ...patch }));
  return (
    <div className="adm-form">
      <div className="adm-image">
        {/* eslint-disable-next-line @next/next/no-img-element -- admin preview */}
        <img src={photo.src} alt="" style={{ objectPosition: photo.position }} />
        <div className="adm-image-tools">
          <button type="button" className="adm-icon-btn" aria-label="Replace photo" title="Replace" onClick={() => replace.current?.click()}>✎</button>
        </div>
      </div>
      <input
        ref={replace}
        type="file"
        accept="image/*"
        className="adm-sr"
        aria-label="Replace photo"
        onChange={async (e) => {
          if (!e.target.files?.length) return;
          const [uploaded] = await upload(e.target.files);
          e.target.value = "";
          if (uploaded) set({ src: uploaded.src, width: uploaded.width, height: uploaded.height });
        }}
      />
      <Text label="Event" required value={photo.event} onChange={(event) => set({ event })} />
      <div className="adm-field">
        <span className="adm-label adm-required">Dates</span>
        <div className="adm-row-fields">
          <input aria-label="Date" type="date" className="adm-input" value={photo.date} onChange={(e) => set({ date: e.target.value })} />
          <input aria-label="End date (optional)" type="date" className="adm-input" value={photo.endDate ?? ""} onChange={(e) => set({ endDate: e.target.value || undefined })} />
        </div>
      </div>
      <Text label="Credit" required value={photo.credit} onChange={(credit) => set({ credit })} />
      <Text label="File name" required value={photo.file} onChange={(file) => set({ file })} />
      <AllToggle on={inAll} onChange={onAll} />
    </div>
  );
}
