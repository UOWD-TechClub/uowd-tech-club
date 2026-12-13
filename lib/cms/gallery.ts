import {
  GALLERY_TILE_SHARES,
  type GalleryFolder,
  type GalleryItem,
} from "@/components/gallery/galleryContent";
import type { GalleryDoc, GalleryFolderRecord, GalleryTileSize } from "./types";

export const GALLERY_SHARES: Record<GalleryTileSize, number> = GALLERY_TILE_SHARES;

/** What the Gallery page shows: the `all` rows, and a folder list per filter. */
export type GalleryView = {
  rows: { item: GalleryItem; share: number }[][];
  workshops: GalleryFolder[];
  hackathons: GalleryFolder[];
};

/** A stored folder as the page shows it: each photo carries the folder's event, dates, place and credit. */
export function toGalleryFolder(record: GalleryFolderRecord): GalleryFolder {
  const { category: _category, photos, ...folder } = record;
  void _category;
  return {
    ...folder,
    photos: photos.map((photo) => ({
      ...photo,
      event: folder.title,
      date: folder.date,
      endDate: folder.endDate,
      place: folder.place,
      credit: folder.credit,
    })),
  };
}

export function galleryView(doc: GalleryDoc): GalleryView {
  const folders = new Map(doc.folders.map((record) => [record.id, toGalleryFolder(record)]));
  const items = new Map<string, GalleryItem>([...folders]);
  for (const single of doc.singles) items.set(single.id, single);

  // Three tiles a row. A full row's shares are scaled to fill it exactly; a
  // short last row keeps the usual sizes and leaves the rest of the row empty.
  const tiles = doc.all.flatMap(({ id, size }) => {
    const item = items.get(id);
    if (!item) return [];
    return [{ item, share: GALLERY_SHARES[item.kind === "folder" ? "folder" : size === "folder" ? "wide" : size] }];
  });
  const rows: GalleryView["rows"] = [];
  for (let i = 0; i < tiles.length; i += 3) {
    const row = tiles.slice(i, i + 3);
    if (row.length === 3) {
      const total = row.reduce((sum, tile) => sum + tile.share, 0);
      for (const tile of row) tile.share = Number((tile.share / total).toFixed(4));
    }
    rows.push(row);
  }

  const byCategory = (category: GalleryFolderRecord["category"]) =>
    doc.folders.filter((record) => record.category === category).map((record) => folders.get(record.id)!);

  return { rows, workshops: byCategory("workshop"), hackathons: byCategory("hackathon") };
}
