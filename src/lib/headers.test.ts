import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { languages, pathFor } from '../i18n';

// public/_headers: the contact pages detach the site-wide CSP and re-add it with exactly
// Turnstile's two sources (docs/decisions/2026-12-06-turnstile-on-interaction.md).
const file = readFileSync(new URL('../../public/_headers', import.meta.url), 'utf8');

function blocks(): Map<string, string[]> {
  const out = new Map<string, string[]>();
  let current: string[] | null = null;
  for (const line of file.split('\n')) {
    if (!line.trim() || line.startsWith('#')) continue;
    if (!/^\s/.test(line)) out.set(line.trim(), (current = []));
    else current?.push(line.trim());
  }
  return out;
}
const csp = (lines: string[] | undefined) =>
  lines?.find((l) => l.startsWith('Content-Security-Policy:'))?.slice('Content-Security-Policy:'.length).trim() ?? '';

describe('public/_headers', () => {
  const all = blocks();
  const base = csp(all.get('/*'));

  it('has a strict site-wide CSP with no third-party sources', () => {
    expect(base).toContain("script-src 'self';");
    expect(base).not.toContain('https://');
  });
  it('widens the CSP on each contact page by exactly the two Turnstile sources', () => {
    const expected = base.replace(
      "script-src 'self';",
      "script-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com;",
    );
    for (const lang of languages) {
      const lines = all.get(pathFor('contact', lang));
      expect(lines, pathFor('contact', lang)).toBeDefined();
      expect(lines).toContain('! Content-Security-Policy');
      expect(csp(lines)).toBe(expected);
    }
  });
  it('widens nothing else', () => {
    const contact = languages.map((l) => pathFor('contact', l));
    expect([...all.keys()].filter((k) => k !== '/*' && !contact.includes(k))).toEqual([]);
  });
});
