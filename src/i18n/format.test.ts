import { describe, expect, it } from 'vitest';
import { clock, fill, spoken } from './format';

describe('time formatting', () => {
  it('clock', () => {
    expect(clock({ h: 8, m: 30 }, 'en')).toBe('8.30');
    expect(clock({ h: 8, m: 30 }, 'tr')).toBe('08.30');
    expect(clock({ h: 19, m: 0 }, 'tr')).toBe('19.00');
  });
  it('spoken', () => {
    expect(spoken({ h: 15, m: 0 }, 'en')).toBe('3pm');
    expect(spoken({ h: 12, m: 0 }, 'en')).toBe('noon');
    expect(spoken({ h: 11, m: 30 }, 'en')).toBe('11.30am');
    expect(spoken({ h: 0, m: 0 }, 'en')).toBe('12am');
    expect(spoken({ h: 15, m: 0 }, 'tr')).toBe('15.00');
  });
});

describe('fill', () => {
  it('replaces known tokens and leaves unknown ones visible', () => {
    expect(fill('From {rate} a night', { rate: '€300' })).toBe('From €300 a night');
    expect(fill('{a} and {b}', { a: 'x' })).toBe('x and {b}');
  });
});
