import { describe, expect, it } from 'vitest';
import { galleryImage, gallerySrc, homeCount, homeSelection, sortGallery, viewerHeight, viewerWidth } from './gallery';

const e = (id: string, order: number, showOnHome = false) => ({ id, data: { order, showOnHome } });

describe('sortGallery', () => {
  it('sorts by order, then id for equal orders', () => {
    expect(sortGallery([e('b', 2), e('c', 1), e('a', 2)]).map((x) => x.id)).toEqual(['c', 'a', 'b']);
  });
  it('does not mutate its input', () => {
    const input = [e('b', 2), e('a', 1)];
    sortGallery(input);
    expect(input.map((x) => x.id)).toEqual(['b', 'a']);
  });
});

describe('homeSelection', () => {
  it('returns the flagged photos in order, capped', () => {
    const entries = Array.from({ length: 10 }, (_, i) => e(`p${i}`, 10 - i, true));
    const picked = homeSelection(entries);
    expect(picked).toHaveLength(homeCount);
    expect(picked.map((x) => x.data.order)).toEqual([1, 2, 3, 4, 5, 6]);
  });
  it('falls back to the first photos when nothing is flagged', () => {
    expect(homeSelection([e('a', 3), e('b', 1), e('c', 2)]).map((x) => x.id)).toEqual(['b', 'c', 'a']);
  });
  it('returns fewer than the cap when fewer are flagged, and nothing for an empty gallery', () => {
    expect(homeSelection([e('a', 1, true), e('b', 2), e('c', 3)]).map((x) => x.id)).toEqual(['a']);
    expect(homeSelection([])).toEqual([]);
  });
});

// Edge cases a staff edit can produce (docs/decisions/2026-12-24-gallery-from-design-system.md):
// duplicate orders, more or fewer than six flagged, odd order values. None of them may break the page.
describe('homeSelection with untidy data', () => {
  it('breaks duplicate orders by id, so the pick does not depend on file-system order', () => {
    const entries = [e('zeta', 1, true), e('alpha', 1, true), e('mid', 1, true)];
    const expected = ['alpha', 'mid', 'zeta'];
    expect(homeSelection(entries).map((x) => x.id)).toEqual(expected);
    expect(homeSelection([...entries].reverse()).map((x) => x.id)).toEqual(expected);
  });
  it('with more than six flagged and duplicate orders, keeps the first six by order then id', () => {
    const entries = [
      e('c', 1, true), e('a', 1, true), e('b', 1, true),
      e('e', 2, true), e('d', 2, true),
      e('g', 3, true), e('f', 3, true),
      e('h', 4, true),
    ];
    expect(homeSelection(entries).map((x) => x.id)).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
  });
  it('an unflagged photo never displaces a flagged one, whatever its order', () => {
    expect(homeSelection([e('early', 1), e('x', 50, true), e('y', 60, true)]).map((x) => x.id)).toEqual(['x', 'y']);
  });
  it('the fallback is capped too and follows the order', () => {
    const entries = Array.from({ length: 10 }, (_, i) => e(`p${i}`, 20 - i));
    expect(homeSelection(entries).map((x) => x.data.order)).toEqual([11, 12, 13, 14, 15, 16]);
  });
  it('a gallery of one photo gives a home section of one, flagged or not', () => {
    expect(homeSelection([e('only', 1)]).map((x) => x.id)).toEqual(['only']);
    expect(homeSelection([e('only', 1, true)]).map((x) => x.id)).toEqual(['only']);
  });
  it('does not throw on orders the schema would refuse (0, negative, fractional)', () => {
    const entries = [e('a', 0), e('b', -3), e('c', 1.5), e('d', 1)];
    expect(homeSelection(entries).map((x) => x.id)).toEqual(['b', 'a', 'd', 'c']);
  });
  it('handles a large gallery and keeps ascending order', () => {
    const entries = Array.from({ length: 1000 }, (_, i) => e(`p${String(i).padStart(4, '0')}`, 1000 - i, i % 3 === 0));
    const picked = homeSelection(entries);
    expect(picked).toHaveLength(homeCount);
    expect(picked.every((x) => x.data.showOnHome)).toBe(true);
    const orders = picked.map((x) => x.data.order);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });
});

describe('sortGallery edge cases', () => {
  it('falls back to id order when every order is equal', () => {
    expect(sortGallery([e('c', 5), e('a', 5), e('b', 5)]).map((x) => x.id)).toEqual(['a', 'b', 'c']);
  });
  it('returns a new array for empty and single inputs', () => {
    expect(sortGallery([])).toEqual([]);
    const one = [e('only', 1)];
    const sorted = sortGallery(one);
    expect(sorted).toEqual(one);
    expect(sorted).not.toBe(one);
  });
  it('gives the same result whatever the input order (deterministic build)', () => {
    const base = [e('b', 2), e('a', 2), e('d', 1), e('c', 3), e('e', 1)];
    const expected = sortGallery(base).map((x) => x.id);
    expect(expected).toEqual(['d', 'e', 'a', 'b', 'c']);
    expect(sortGallery([...base].reverse()).map((x) => x.id)).toEqual(expected);
    expect(sortGallery([base[2]!, base[0]!, base[4]!, base[1]!, base[3]!]).map((x) => x.id)).toEqual(expected);
  });
});

describe('image transform constants (decision 2026-12-24)', () => {
  it('one WebP transform set shared by both pages: widths 400, 800, 1200', () => {
    expect([...galleryImage.widths]).toEqual([400, 800, 1200]);
  });
  it('the viewer uses the largest grid width at 2:3, so it is the same file as the 1200w candidate', () => {
    expect(viewerWidth).toBe(Math.max(...galleryImage.widths));
    expect(viewerHeight / viewerWidth).toBe(3 / 2);
  });
  it('the src fallback is 800×1200 (2:3), not the source size', () => {
    expect(gallerySrc).toEqual({ width: 800, height: 1200 });
    expect(galleryImage.widths).toContain(gallerySrc.width);
  });
  it('the home section shows six photos', () => {
    expect(homeCount).toBe(6);
  });
});
