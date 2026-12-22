import { describe, expect, it } from 'vitest';
import { clock, fill, longDate, spoken } from './format';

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

describe('time formatting edge cases', () => {
  it('spoken: the half hours after noon and midnight', () => {
    expect(spoken({ h: 12, m: 30 }, 'en')).toBe('12.30pm');
    expect(spoken({ h: 0, m: 30 }, 'en')).toBe('12.30am');
  });
  it('spoken: last hour of the day and single-digit minutes', () => {
    expect(spoken({ h: 23, m: 0 }, 'en')).toBe('11pm');
    expect(spoken({ h: 8, m: 5 }, 'en')).toBe('8.05am');
  });
  it('clock: midnight pads both parts in Turkish only', () => {
    expect(clock({ h: 0, m: 5 }, 'tr')).toBe('00.05');
    expect(clock({ h: 0, m: 5 }, 'en')).toBe('0.05');
  });
});

describe('fill edge cases', () => {
  it('replaces every occurrence of a repeated token', () => {
    expect(fill('{n} suites, {n} gardens', { n: '11' })).toBe('11 suites, 11 gardens');
  });
  it('replaces adjacent tokens', () => {
    expect(fill('{a}{b}', { a: '1', b: '2' })).toBe('12');
  });
  it('an empty-string value replaces the token (it is not treated as missing)', () => {
    expect(fill('x{a}y', { a: '' })).toBe('xy');
  });
  it('does not re-expand tokens that appear inside an inserted value', () => {
    expect(fill('{a}', { a: '{b}', b: 'no' })).toBe('{b}');
  });
  it('leaves non-word braces and an empty template untouched', () => {
    expect(fill('{not-a-token} { a }', { a: 'x' })).toBe('{not-a-token} { a }');
    expect(fill('', { a: 'x' })).toBe('');
  });
  it('handles non-ASCII text around tokens', () => {
    expect(fill('Şifne’de {n} süit', { n: '11' })).toBe('Şifne’de 11 süit');
  });
  it('leaves tokens named like Object built-ins visible instead of printing the built-in', () => {
    expect(fill('{constructor} {toString}', {})).toBe('{constructor} {toString}');
  });
});

describe('longDate', () => {
  it('writes the date in each language, from an ISO day, without timezone drift', () => {
    expect(longDate('2026-12-22', 'en')).toBe('22 December 2026');
    expect(longDate('2026-12-22', 'tr')).toBe('22 Aralık 2026');
    expect(longDate('2027-01-01', 'en')).toBe('1 January 2027');
  });
});
