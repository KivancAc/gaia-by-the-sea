import { describe, expect, it } from 'vitest';
import { en } from './en';
import { tr } from './tr';
import { pickLanguage, routes, languages } from './index';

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
