import { describe, expect, it } from 'vitest';
import { swipeDirection, swipeThreshold, wrap } from './lightbox';

describe('wrap', () => {
  it('moves forward and backward with wrap-around', () => {
    expect(wrap(0, 1, 5)).toBe(1);
    expect(wrap(4, 1, 5)).toBe(0);
    expect(wrap(0, -1, 5)).toBe(4);
    expect(wrap(2, -7, 5)).toBe(0);
  });
  it('is safe on an empty or single-photo gallery', () => {
    expect(wrap(0, 1, 0)).toBe(0);
    expect(wrap(0, 1, 1)).toBe(0);
    expect(wrap(0, -1, 1)).toBe(0);
  });
});

describe('swipeDirection', () => {
  it('treats non-finite input as no swipe', () => {
    expect(swipeDirection(Number.NaN, 0)).toBeNull();
    expect(swipeDirection(-100, Number.NaN)).toBeNull();
  });
  it('needs a horizontal move at least as long as the threshold', () => {
    expect(swipeDirection(-swipeThreshold, 0)).toBe('next');
    expect(swipeDirection(swipeThreshold, 0)).toBe('prev');
    expect(swipeDirection(-(swipeThreshold - 1), 0)).toBeNull();
  });
  it('ignores mostly vertical moves (scrolling)', () => {
    expect(swipeDirection(-60, 80)).toBeNull();
    expect(swipeDirection(-60, -60)).toBeNull();
    expect(swipeDirection(-60, 20)).toBe('next');
  });
});

describe('wrap edge cases', () => {
  it('handles deltas far beyond the length in both directions', () => {
    expect(wrap(0, -1000, 7)).toBe(1);
    expect(wrap(0, -8, 7)).toBe(6);
    expect(wrap(0, 13, 5)).toBe(3);
    expect(wrap(2, 1000, 5)).toBe(2);
  });
  it('a delta of exactly ±length lands on the same photo', () => {
    expect(wrap(3, 7, 7)).toBe(3);
    expect(wrap(3, -7, 7)).toBe(3);
    expect(wrap(4, 5, 5)).toBe(4);
    expect(wrap(4, 6, 5)).toBe(0);
  });
  it('a zero delta normalises an out-of-range index (how the viewer opens a thumbnail)', () => {
    expect(wrap(2, 0, 5)).toBe(2);
    expect(wrap(7, 0, 5)).toBe(2);
    expect(wrap(-1, 0, 5)).toBe(4);
  });
  it('any delta on a single photo stays at 0', () => {
    for (const delta of [-1000, -1, 0, 1, 999]) expect(wrap(0, delta, 1), `delta ${delta}`).toBe(0);
  });
  it('treats a negative length like an empty gallery', () => {
    expect(wrap(3, 1, -2)).toBe(0);
    expect(wrap(0, 0, -1)).toBe(0);
  });
  it('always returns an integer in [0, length) and matches a floor-based modulo', () => {
    const mod = (a: number, n: number) => a - n * Math.floor(a / n);
    for (let length = 1; length <= 6; length++)
      for (let index = -10; index <= 10; index++)
        for (let delta = -25; delta <= 25; delta++) {
          const r = wrap(index, delta, length);
          expect(Number.isInteger(r), `${index} ${delta} ${length}`).toBe(true);
          expect(r).toBeGreaterThanOrEqual(0);
          expect(r).toBeLessThan(length);
          expect(r).toBe(mod(index + delta, length));
        }
  });
});

describe('swipeDirection edge cases', () => {
  it('a tap (no movement) is not a swipe', () => {
    expect(swipeDirection(0, 0)).toBeNull();
  });
  it('equal horizontal and vertical movement is not a swipe, in every quadrant', () => {
    for (const [dx, dy] of [[60, 60], [60, -60], [-60, 60], [-60, -60]] as const)
      expect(swipeDirection(dx, dy), `${dx},${dy}`).toBeNull();
  });
  it('a move just more horizontal than vertical counts', () => {
    expect(swipeDirection(-60, 59)).toBe('next');
    expect(swipeDirection(-60, -59)).toBe('next');
    expect(swipeDirection(60, -59)).toBe('prev');
  });
  it('honours a custom threshold exactly at the boundary', () => {
    expect(swipeDirection(-10, 0, 10)).toBe('next');
    expect(swipeDirection(10, 0, 10)).toBe('prev');
    expect(swipeDirection(-9, 0, 10)).toBeNull();
    expect(swipeDirection(-100, 0, 200)).toBeNull();
    expect(swipeDirection(-swipeThreshold, 0, swipeThreshold + 1)).toBeNull();
  });
  it('with a zero threshold a move still needs a horizontal component larger than the vertical', () => {
    expect(swipeDirection(0, 0, 0)).toBeNull();
    expect(swipeDirection(0, 5, 0)).toBeNull();
    expect(swipeDirection(-1, 0, 0)).toBe('next');
    expect(swipeDirection(1, 0, 0)).toBe('prev');
  });
  it('handles very large and infinite moves', () => {
    expect(swipeDirection(-1e6, 0)).toBe('next');
    expect(swipeDirection(1e6, 1e6 - 1)).toBe('prev');
    // Non-finite deltas cannot come from real pointer events; they are treated as no swipe.
    expect(swipeDirection(-Infinity, 0)).toBeNull();
    expect(swipeDirection(-Infinity, Infinity)).toBeNull();
  });
  it('the default threshold is the exported constant', () => {
    expect(swipeDirection(-swipeThreshold, 0)).toBe(swipeDirection(-swipeThreshold, 0, swipeThreshold));
    expect(swipeDirection(-(swipeThreshold - 1), 0)).toBe(swipeDirection(-(swipeThreshold - 1), 0, swipeThreshold));
  });
});
