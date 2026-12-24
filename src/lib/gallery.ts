/**
 * Gallery helpers shared by the home section and the gallery page (spec feature 5).
 * Pure over a minimal entry shape, so tests never import astro:content.
 */
export type GalleryLike = { id: string; data: { order: number; showOnHome: boolean } };

/** One transform set for both pages (WebP only): 400/800 for the grid, 1200 for the viewer and 2x phones. */
export const galleryImage = {
  widths: [400, 800, 1200],
  sizes: '(min-width: 1296px) 384px, (min-width: 601px) 33vw, 50vw',
} as const;

/** The viewer's full-size source: the largest grid width at 2:3, so it is the same file as the 1200w srcset candidate. */
export const viewerWidth = 1200;
export const viewerHeight = 1800;

/** The `src` fallback (browsers without srcset) and intrinsic size: 2:3 at the middle width, not the 2000px source. */
export const gallerySrc = { width: 800, height: 1200 } as const;

export const homeCount = 6;

/** By `order`, then id: duplicate orders are allowed (a staff edit must never fail the build). */
export function sortGallery<T extends GalleryLike>(entries: readonly T[]): T[] {
  return [...entries].sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id));
}

/** The first `homeCount` flagged photos in order; if none are flagged, the first photos overall. */
export function homeSelection<T extends GalleryLike>(entries: readonly T[]): T[] {
  const sorted = sortGallery(entries);
  const flagged = sorted.filter((e) => e.data.showOnHome);
  return (flagged.length ? flagged : sorted).slice(0, homeCount);
}
