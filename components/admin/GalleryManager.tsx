"use client";

import { type ReactNode, useActionState, useEffect, useMemo, useRef, useState } from "react";
import { saveGallery } from "@/app/admin/(portal)/gallery/actions";
import type { GalleryPhoto } from "@/components/gallery/galleryContent";
import type { FormState } from "@/lib/admin/forms";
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

function Thumb({ src, position }: { src?: string; position?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail of any upload
  return src ? <img className="adm-thumb adm-thumb-sm" src={src} alt="" style={{ objectPosition: position }} /> : <span className="adm-thumb adm-thumb-sm" />;
}

/** `title` is the page heading: the manager puts its save status and buttons beside it. */
export function GalleryManager({ title, initial, version: initialVersion }: { title: ReactNode; initial: GalleryDoc; version: number }) {
  const [doc, setDoc] = useState(initial);
  const [version, setVersion] = useState(initialVersion);
  const [dirty, setDirty] = useState(false);
  const [view, setView] = useState<View>("layout");
  const [selected, setSelected] = useState<Selection>(null);
  const [state, action, pending] = useActionState<FormState & { saved?: number }, FormData>(async (previous, form) => {
    const result = await saveGallery(previous, form);
    // The next save must name the version this one made.
    if (result.saved) {
      setVersion(result.saved);
      setDirty(false);
    }
    return result;
  }, {});
  const uploader = useUploader();
  const addFolder = useRef<HTMLInputElement>(null);
  const addPhotos = useRef<HTMLInputElement>(null);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const update = (next: (doc: GalleryDoc) => GalleryDoc) => {
    setDoc(next);
    setDirty(true);
  };

  const items = useMemo(() => {
    const map = new Map<string, { title: string; kind: "folder" | "photo"; src?: string; position?: string }>();
    for (const folder of doc.folders) map.set(folder.id, { title: folder.title, kind: "folder", src: folder.photos[0]?.src, position: folder.photos[0]?.position });
    for (const single of doc.singles) map.set(single.id, { title: single.photo.event, kind: "photo", src: single.photo.src, position: single.photo.position });
    return map;
  }, [doc]);

  const inAll = new Set(doc.all.map((tile) => tile.id));
  const folder = selected?.kind === "folder" ? doc.folders.find((item) => item.id === selected.id) : undefined;
  const single = selected?.kind === "photo" ? doc.singles.find((item) => item.id === selected.id) : undefined;

  const setFolder = (id: string, change: (folder: GalleryFolderRecord) => GalleryFolderRecord) =>
    update((current) => ({ ...current, folders: current.folders.map((item) => (item.id === id ? change(item) : item)) }));
  const setSingle = (id: string, change: (photo: GalleryPhoto) => GalleryPhoto) =>
    update((current) => ({ ...current, singles: current.singles.map((item) => (item.id === id ? { ...item, photo: change(item.photo) } : item)) }));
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

  async function newFolder(files: FileList) {
    const photos = await uploader.upload(files);
    if (!photos.length) return;
    let id = "new-folder";
    for (let n = 2; items.has(id); n++) id = `new-folder-${n}`;
    const record: GalleryFolderRecord = { kind: "folder", id, slug: id, title: "New folder", date: today(), credit: "Media team", category: "workshop", photos };
    update((current) => ({ ...current, folders: [record, ...current.folders] }));
    setView("folders");
    setSelected({ kind: "folder", id });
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
    setSelected({ kind: "photo", id: records[0].id });
  }

  const list =
    view === "layout"
      ? doc.all.map((tile) => ({ id: tile.id, ...items.get(tile.id)! })).filter((item) => item.title !== undefined)
      : view === "folders"
        ? doc.folders.map((item) => ({ id: item.id, title: item.title, kind: "folder" as const, src: item.photos[0]?.src, position: item.photos[0]?.position }))
        : doc.singles.map((item) => ({ id: item.id, title: item.photo.event, kind: "photo" as const, src: item.photo.src, position: item.photo.position }));

  return (
    <>
      <form action={action} className="adm-head">
        {title}
        <div className="adm-head-end">
          <input type="hidden" name="gallery" value={JSON.stringify(doc)} />
          <input type="hidden" name="version" value={version} />
          <span className="adm-status-text" data-dirty={dirty || undefined}>
            {dirty ? "● Unsaved changes" : state.saved ? "✓ Published" : "Up to date"}
          </span>
          <button type="button" className="adm-btn adm-btn-ghost" onClick={() => addFolder.current?.click()} disabled={Boolean(uploader.progress)}>
            + Folder
          </button>
          <button type="button" className="adm-btn adm-btn-ghost" onClick={() => addPhotos.current?.click()} disabled={Boolean(uploader.progress)}>
            + Photos
          </button>
          <button type="submit" className="adm-btn" disabled={pending || !dirty}>
            {pending ? "Publishing…" : "Publish"}
          </button>
        </div>
      </form>
      <div className="adm-split">
        <section aria-label="Gallery items">
          <input ref={addFolder} type="file" accept="image/*" multiple className="adm-sr" aria-label="Photos for a new folder" onChange={(e) => e.target.files?.length && newFolder(e.target.files).finally(() => (e.target.value = ""))} />
          <input ref={addPhotos} type="file" accept="image/*" multiple className="adm-sr" aria-label="Loose photos to add" onChange={(e) => e.target.files?.length && newPhotos(e.target.files).finally(() => (e.target.value = ""))} />
          {(state.error || uploader.error || uploader.progress) && (
            <div style={{ display: "grid", gap: 10, marginBottom: 16 }}>
              <FormMessage error={state.error ?? uploader.error ?? undefined} />
              {uploader.progress && <p className="adm-flash">{uploader.progress}</p>}
            </div>
          )}

          <nav className="adm-chips" aria-label="Gallery views">
            {(
              [
                ["layout", "All view", doc.all.length],
                ["folders", "Folders", doc.folders.length],
                ["photos", "Loose photos", doc.singles.length],
              ] as const
            ).map(([key, label, count]) => (
              <button key={key} type="button" className="adm-chip" aria-current={view === key ? "true" : undefined} onClick={() => setView(key)}>
                {label} <span className="adm-chip-count">{count}</span>
              </button>
            ))}
          </nav>
          {view === "layout" && (
            <p className="adm-note" style={{ marginBottom: 14 }}>
              The Gallery page&apos;s main grid, three tiles to a row, in this order. Pick each photo&apos;s width; folders keep theirs.
            </p>
          )}

          {list.length ? (
            <ol className="adm-list">
              {list.map((item, index) => {
                const tile = doc.all.find((entry) => entry.id === item.id);
                return (
                  <li key={item.id} className="adm-list-item" aria-current={selected?.id === item.id ? "true" : undefined}>
                    <Thumb src={item.src} position={item.position} />
                    <button type="button" onClick={() => setSelected({ kind: item.kind, id: item.id })} style={{ all: "unset", cursor: "pointer", minWidth: 0 }}>
                      <p className="adm-row-title" style={{ fontSize: 16 }}>{item.title}</p>
                      <p className="adm-cell-mono" style={{ margin: "4px 0 0", color: "var(--adm-muted)" }}>
                        {view === "layout" ? `Row ${Math.floor(index / 3) + 1} · ` : ""}
                        {item.kind === "folder" ? `Folder · ${doc.folders.find((f) => f.id === item.id)?.photos.length ?? 0} photos` : "Photo"}
                      </p>
                    </button>
                    <div className="adm-list-tools">
                      {view === "layout" && tile && (
                        <>
                          {item.kind === "photo" && (
                            <select
                              aria-label={`${item.title} width`}
                              className="adm-select"
                              style={{ minHeight: 32, padding: "4px 34px 4px 10px", fontSize: 12, width: "auto" }}
                              value={tile.size}
                              onChange={(e) => update((current) => ({ ...current, all: current.all.map((entry) => (entry.id === item.id ? { ...entry, size: e.target.value as GalleryTileSize } : entry)) }))}
                            >
                              <option value="wide">Wide</option>
                              <option value="narrow">Narrow</option>
                            </select>
                          )}
                          <button type="button" className="adm-icon-btn" aria-label="Move up" disabled={index === 0} onClick={() => update((current) => ({ ...current, all: move(current.all, index, -1) }))}>↑</button>
                          <button type="button" className="adm-icon-btn" aria-label="Move down" disabled={index === list.length - 1} onClick={() => update((current) => ({ ...current, all: move(current.all, index, 1) }))}>↓</button>
                          <button type="button" className="adm-icon-btn" aria-label={`Take ${item.title} out of the All view`} title="Take out of the All view" onClick={() => toggleAll(item.id, item.kind, false)}>×</button>
                        </>
                      )}
                      {view === "folders" && (
                        <>
                          <span className="adm-tag">{CATEGORY_LABELS[doc.folders.find((f) => f.id === item.id)!.category]}</span>
                          <button type="button" className="adm-icon-btn" aria-label="Move up" disabled={index === 0} onClick={() => update((current) => ({ ...current, folders: move(current.folders, index, -1) }))}>↑</button>
                          <button type="button" className="adm-icon-btn" aria-label="Move down" disabled={index === list.length - 1} onClick={() => update((current) => ({ ...current, folders: move(current.folders, index, 1) }))}>↓</button>
                        </>
                      )}
                      {view !== "layout" && !inAll.has(item.id) && <span className="adm-tag" style={{ borderStyle: "dashed" }}>Not in All</span>}
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="adm-empty">Nothing here yet.</p>
          )}

          {view === "layout" && (
            <div className="adm-section">
              <h3 className="adm-section-title">Not in the All view</h3>
              {[...items].filter(([id]) => !inAll.has(id)).length ? (
                <ul className="adm-list">
                  {[...items]
                    .filter(([id]) => !inAll.has(id))
                    .map(([id, item]) => (
                      <li key={id} className="adm-list-item">
                        <Thumb src={item.src} position={item.position} />
                        <span className="adm-row-title" style={{ fontSize: 15 }}>{item.title}</span>
                        <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => toggleAll(id, item.kind, true)}>Add</button>
                      </li>
                    ))}
                </ul>
              ) : (
                <p className="adm-note">Everything is in the All view.</p>
              )}
            </div>
          )}
        </section>

        <section aria-label="Gallery item editor">
          {folder ? (
            <FolderEditor
              key={folder.id}
              folder={folder}
              taken={(id) => id !== folder.id && items.has(id)}
              inAll={inAll.has(folder.id)}
              onChange={(change) => setFolder(folder.id, change)}
              onRename={(to) => {
                rename(folder.id, to);
                setSelected({ kind: "folder", id: to });
              }}
              onAll={(on) => toggleAll(folder.id, "folder", on)}
              onDelete={() => {
                update((current) => ({ ...current, folders: current.folders.filter((item) => item.id !== folder.id), all: current.all.filter((tile) => tile.id !== folder.id) }));
                setSelected(null);
              }}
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
              onDelete={() => {
                update((current) => ({ ...current, singles: current.singles.filter((item) => item.id !== single.id), all: current.all.filter((tile) => tile.id !== single.id) }));
                setSelected(null);
              }}
              upload={uploader.upload}
            />
          ) : (
            <div className="adm-empty" style={{ marginTop: 8 }}>
              Pick a folder or photo to edit it.
              <br />
              Changes go live when you press Publish.
            </div>
          )}
        </section>
      </div>
    </>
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

function FolderEditor({ folder, taken, inAll, onChange, onRename, onAll, onDelete, upload, uploading }: {
  folder: GalleryFolderRecord;
  taken: (id: string) => boolean;
  inAll: boolean;
  onChange: (change: (folder: GalleryFolderRecord) => GalleryFolderRecord) => void;
  onRename: (id: string) => void;
  onAll: (on: boolean) => void;
  onDelete: () => void;
  upload: (files: FileList) => Promise<FolderPhoto[]>;
  uploading: string | null;
}) {
  const [slug, setSlug] = useState(folder.id);
  const add = useRef<HTMLInputElement>(null);
  const set = (patch: Partial<GalleryFolderRecord>) => onChange((current) => ({ ...current, ...patch }));
  const setPhoto = (index: number, patch: Partial<FolderPhoto>) =>
    onChange((current) => ({ ...current, photos: current.photos.map((photo, i) => (i === index ? { ...photo, ...patch } : photo)) }));

  return (
    <div className="adm-form">
      <h2 className="adm-subtitle">Edit folder</h2>
      <Text label="Title" required value={folder.title} onChange={(title) => set({ title })} />
      <label className="adm-field">
        <span className="adm-label adm-required">Slug</span>
        <span>
          <input
            className="adm-input"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            onBlur={() => {
              const next = slugOf(slug) || folder.id;
              if (taken(next)) {
                window.alert(`Another item already uses "${next}".`);
                setSlug(folder.id);
              } else if (next !== folder.id) {
                onRename(next);
              } else {
                setSlug(next);
              }
            }}
          />
          <span className="adm-hint" style={{ display: "block" }}>Shown as the folder&apos;s path, like {folder.id}/.</span>
        </span>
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
      <Text label="Place" value={folder.place} placeholder="Optional" onChange={(place) => set({ place: place || undefined })} />
      <Text label="Credit" required value={folder.credit} onChange={(credit) => set({ credit })} />
      <AllToggle on={inAll} onChange={onAll} />

      <div className="adm-section-title" style={{ marginTop: 12 }}>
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
      <p className="adm-note">The first four make up the folder&apos;s cover.</p>
      <div className="adm-photo-grid">
        {folder.photos.map((photo, index) => (
          <div key={`${photo.src}-${index}`} className="adm-photo">
            {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
            <img src={photo.src} alt="" style={{ objectPosition: photo.position }} />
            <input className="adm-input" aria-label="File name" value={photo.file} onChange={(e) => setPhoto(index, { file: e.target.value })} />
            <input className="adm-input" aria-label="Description" placeholder="Description *" value={photo.alt} onChange={(e) => setPhoto(index, { alt: e.target.value })} />
            <input className="adm-input" aria-label="Focus point" placeholder="Focus: center" value={photo.position ?? ""} onChange={(e) => setPhoto(index, { position: e.target.value || undefined })} />
            <div className="adm-list-tools">
              <button type="button" className="adm-icon-btn" aria-label="Move earlier" disabled={index === 0} onClick={() => onChange((current) => ({ ...current, photos: move(current.photos, index, -1) }))}>←</button>
              <button type="button" className="adm-icon-btn" aria-label="Move later" disabled={index === folder.photos.length - 1} onClick={() => onChange((current) => ({ ...current, photos: move(current.photos, index, 1) }))}>→</button>
              <button type="button" className="adm-icon-btn" aria-label="Remove photo" disabled={folder.photos.length === 1} onClick={() => onChange((current) => ({ ...current, photos: current.photos.filter((_, i) => i !== index) }))}>×</button>
            </div>
          </div>
        ))}
      </div>

      <div className="adm-actions" style={{ justifyContent: "flex-start" }}>
        <button type="button" className="adm-btn adm-btn-danger" onClick={() => window.confirm(`Delete the folder “${folder.title}”? (It is gone from the site once you publish.)`) && onDelete()}>
          Delete folder
        </button>
      </div>
    </div>
  );
}

function PhotoEditor({ photo, inAll, onChange, onAll, onDelete, upload }: {
  photo: GalleryPhoto;
  inAll: boolean;
  onChange: (change: (photo: GalleryPhoto) => GalleryPhoto) => void;
  onAll: (on: boolean) => void;
  onDelete: () => void;
  upload: (files: FileList) => Promise<FolderPhoto[]>;
}) {
  const replace = useRef<HTMLInputElement>(null);
  const set = (patch: Partial<GalleryPhoto>) => onChange((current) => ({ ...current, ...patch }));
  return (
    <div className="adm-form">
      <h2 className="adm-subtitle">Edit photo</h2>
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
      <Text label="Description" required value={photo.alt} onChange={(alt) => set({ alt })} placeholder="What the photo shows" />
      <div className="adm-field">
        <span className="adm-label adm-required">Dates</span>
        <div className="adm-row-fields">
          <input aria-label="Date" type="date" className="adm-input" value={photo.date} onChange={(e) => set({ date: e.target.value })} />
          <input aria-label="End date (optional)" type="date" className="adm-input" value={photo.endDate ?? ""} onChange={(e) => set({ endDate: e.target.value || undefined })} />
        </div>
      </div>
      <Text label="Place" value={photo.place} placeholder="Optional" onChange={(place) => set({ place: place || undefined })} />
      <Text label="Credit" required value={photo.credit} onChange={(credit) => set({ credit })} />
      <Text label="File name" required value={photo.file} onChange={(file) => set({ file })} />
      <Text label="Focus point" value={photo.position} placeholder="center" onChange={(position) => set({ position: position || undefined })} />
      <AllToggle on={inAll} onChange={onAll} />
      <div className="adm-actions" style={{ justifyContent: "flex-start" }}>
        <button type="button" className="adm-btn adm-btn-danger" onClick={() => window.confirm(`Delete this photo? (It is gone from the site once you publish.)`) && onDelete()}>
          Delete photo
        </button>
      </div>
    </div>
  );
}
