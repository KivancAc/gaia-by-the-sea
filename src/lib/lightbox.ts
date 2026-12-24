/** Pure helpers for the gallery's full-screen viewer (src/components/Lightbox.astro). */

/** Index after moving `delta` steps from `index`, wrapping at both ends. */
export function wrap(index: number, delta: number, length: number): number {
  if (length <= 0) return 0;
  return (((index + delta) % length) + length) % length;
}

/** Swipe threshold in CSS pixels: a shorter or mostly vertical move is not a swipe. */
export const swipeThreshold = 40;

/** 'next' for a leftward swipe, 'prev' for a rightward one, null when it is not a horizontal swipe. */
export function swipeDirection(dx: number, dy: number, threshold = swipeThreshold): 'next' | 'prev' | null {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return null;
  if (Math.abs(dx) < threshold || Math.abs(dx) <= Math.abs(dy)) return null;
  return dx < 0 ? 'next' : 'prev';
}
