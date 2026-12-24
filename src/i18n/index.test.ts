import { describe, expect, it } from 'vitest';
import { en } from './en';
import { tr } from './tr';
import { fill } from './format';
import { pickLanguage, routes, languages, t } from './index';

describe('pickLanguage', () => {
  it('uses a saved choice over the country', () => {
    expect(pickLanguage('en', 'TR')).toBe('en');
    expect(pickLanguage('tr', 'DE')).toBe('tr');
  });
  it('sends visitors in Türkiye to Turkish', () => {
    expect(pickLanguage(undefined, 'TR')).toBe('tr');
    expect(pickLanguage(undefined, 'tr')).toBe('tr');
  });
  it('sends everyone else, and unknown locations, to English', () => {
    expect(pickLanguage(undefined, 'DE')).toBe('en');
    expect(pickLanguage(undefined, null)).toBe('en');
    expect(pickLanguage(undefined, 'XX')).toBe('en');
    expect(pickLanguage(undefined, '')).toBe('en');
  });
  it('ignores cookie values outside the allow-list', () => {
    expect(pickLanguage('de', 'TR')).toBe('tr');
    expect(pickLanguage('//evil.example', 'DE')).toBe('en');
    expect(pickLanguage('EN', 'TR')).toBe('tr');
  });
});

describe('pickLanguage edge cases', () => {
  it('reads the country case-insensitively and ignores surrounding whitespace', () => {
    for (const country of ['Tr', 'tR', ' TR', 'TR ', '\tTR\n']) expect(pickLanguage(undefined, country), JSON.stringify(country)).toBe('tr');
  });
  it('does not treat other codes that contain TR as Türkiye', () => {
    for (const country of ['TUR', 'T R', 'TRX', 'T1']) expect(pickLanguage(undefined, country), country).toBe('en');
  });
  it('ignores a cookie with whitespace or odd casing (exact allow-list match only)', () => {
    expect(pickLanguage(' en', 'TR')).toBe('tr');
    expect(pickLanguage('en ', 'TR')).toBe('tr');
    expect(pickLanguage('Tr', 'DE')).toBe('en');
  });
  it('falls back to the country when the cookie is empty or null', () => {
    expect(pickLanguage('', 'TR')).toBe('tr');
    expect(pickLanguage(null, 'TR')).toBe('tr');
    expect(pickLanguage(null, undefined)).toBe('en');
  });
});

function keyPaths(obj: unknown, prefix = ''): string[] {
  if (Array.isArray(obj)) return obj.flatMap((v, i) => keyPaths(v, `${prefix}[${i}]`));
  if (obj && typeof obj === 'object')
    return Object.entries(obj).flatMap(([k, v]) => keyPaths(v, prefix ? `${prefix}.${k}` : k));
  return [prefix];
}

describe('translations', () => {
  it('Turkish and English have exactly the same keys and list lengths', () => {
    expect(keyPaths(tr).sort()).toEqual(keyPaths(en).sort());
  });
  it('no string is empty', () => {
    for (const s of [en, tr]) {
      for (const path of keyPaths(s)) {
        const value = path
          .split(/\.|\[|\]/)
          .filter(Boolean)
          .reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], s);
        expect(String(value).trim(), path).not.toBe('');
      }
    }
  });
  it('every route has a path in every language, under its language prefix', () => {
    for (const r of Object.values(routes))
      for (const lang of languages) expect(r[lang].startsWith(`/${lang}/`)).toBe(true);
  });
});

describe('gallery viewer templates', () => {
  // The viewer fills {n} and {total} at runtime (Lightbox.astro); the thumbnails use `open` at build time.
  const vars = { n: '3', total: '24' };

  it('counter and open carry both {n} and {total} in every language', () => {
    for (const lang of languages)
      for (const key of ['counter', 'open'] as const) {
        const template = t(lang).gallery[key];
        expect(template, `${lang}.gallery.${key}`).toContain('{n}');
        expect(template, `${lang}.gallery.${key}`).toContain('{total}');
      }
  });

  it('render with fill() to text that shows both numbers and keeps no brace', () => {
    for (const lang of languages)
      for (const key of ['counter', 'open'] as const) {
        const rendered = fill(t(lang).gallery[key], vars);
        expect(rendered, `${lang}.gallery.${key}`).not.toMatch(/[{}]/);
        expect(rendered).toContain(vars.n);
        expect(rendered).toContain(vars.total);
        expect(rendered.trim()).not.toBe('');
      }
  });

  it('use no token other than n and total anywhere in the gallery section', () => {
    for (const lang of languages)
      for (const [key, value] of Object.entries(t(lang).gallery)) {
        const tokens = [...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
        for (const token of tokens) expect(['n', 'total'], `${lang}.gallery.${key} uses {${token}}`).toContain(token);
      }
  });
});
