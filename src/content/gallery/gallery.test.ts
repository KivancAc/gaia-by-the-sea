import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { languages } from '../../i18n';

// Rules for gallery entries and photos (docs/decisions/2026-12-24-gallery-from-design-system.md):
// per-language alt text that is real text (no tokens, no markup), photos ≤ 2000px with EXIF stripped.
// Rules a legitimate staff edit could break (unique order, exactly six on the home page, a fixed
// photo count) are deliberately NOT tested here; src/lib/gallery.ts tolerates them.

const contentDir = new URL('./', import.meta.url);
const assetsDir = new URL('../../assets/gallery/', import.meta.url);

/** `{ }` are a developer concept (tokens), `<` is markup: neither belongs in staff text (content.config.ts `plain()`). */
const forbiddenInStaffText = /[{}<]/;
const allowedKeys = ['image', 'alt', 'caption', 'order', 'showOnHome'];
const altMax = 160;
const captionMax = 200;
const maxSide = 2000;

type Entry = {
  image?: unknown;
  alt?: Record<string, unknown>;
  caption?: Record<string, unknown>;
  order?: unknown;
  showOnHome?: unknown;
};

const files = readdirSync(contentDir).filter((f) => f.endsWith('.json')).sort();
const entries = files.map((file) => ({ file, data: JSON.parse(readFileSync(new URL(file, contentDir), 'utf8')) as Entry }));

const photoFiles = readdirSync(assetsDir).filter((f) => !f.startsWith('.')).sort();

/** Pixel size of a JPEG from its first SOF marker, or of a PNG from its IHDR; null for anything else. */
function imageSize(buf: Buffer): { width: number; height: number } | null {
  if (buf.length > 24 && buf.toString('latin1', 1, 4) === 'PNG') return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) return null;
    const marker = buf[i + 1]!;
    if (marker === 0xff) { i += 1; continue; } // fill byte
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; } // stand-alone markers
    const isSof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isSof) return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    if (marker === 0xda) return null; // scan data before any frame header
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
}

describe('gallery entries (src/content/gallery/*.json)', () => {
  it('there is at least one photo', () => {
    expect(entries.length).toBeGreaterThan(0);
  });

  it('use only the keys the schema knows (a typo would be silently dropped by the build)', () => {
    for (const { file, data } of entries)
      for (const key of Object.keys(data)) expect(allowedKeys, `${file}: unknown key "${key}"`).toContain(key);
  });

  it('have alt text in both languages: non-empty, within the cap, and without { } or <', () => {
    for (const { file, data } of entries) {
      expect(data.alt, `${file}: alt missing`).toBeTypeOf('object');
      for (const lang of languages) {
        const alt = data.alt?.[lang];
        expect(alt, `${file}: alt.${lang} missing`).toBeTypeOf('string');
        const text = (alt as string).trim();
        expect(text, `${file}: alt.${lang} empty`).not.toBe('');
        expect(text.length, `${file}: alt.${lang} longer than ${altMax}`).toBeLessThanOrEqual(altMax);
        expect(text, `${file}: alt.${lang} contains { } or <`).not.toMatch(forbiddenInStaffText);
      }
    }
  });

  it('have alt text that is actually translated (TR and EN differ)', () => {
    for (const { file, data } of entries)
      expect(String(data.alt?.tr).trim(), `${file}: alt.tr equals alt.en`).not.toBe(String(data.alt?.en).trim());
  });

  it('when a caption exists, it follows the same rules in both languages', () => {
    for (const { file, data } of entries) {
      if (data.caption === undefined) continue;
      for (const lang of languages) {
        const caption = data.caption[lang];
        expect(caption, `${file}: caption.${lang} missing`).toBeTypeOf('string');
        const text = (caption as string).trim();
        expect(text, `${file}: caption.${lang} empty`).not.toBe('');
        expect(text.length, `${file}: caption.${lang} longer than ${captionMax}`).toBeLessThanOrEqual(captionMax);
        expect(text, `${file}: caption.${lang} contains { } or <`).not.toMatch(forbiddenInStaffText);
      }
      expect(String(data.caption.tr).trim(), `${file}: caption.tr equals caption.en`).not.toBe(String(data.caption.en).trim());
    }
  });

  it('have a positive integer order and, if set, a boolean showOnHome', () => {
    for (const { file, data } of entries) {
      expect(Number.isInteger(data.order) && (data.order as number) >= 1, `${file}: order ${String(data.order)}`).toBe(true);
      if (data.showOnHome !== undefined) expect(data.showOnHome, `${file}: showOnHome`).toBeTypeOf('boolean');
    }
  });

  it('point at a photo that exists in src/assets/gallery/ (relative to the entry)', () => {
    for (const { file, data } of entries) {
      expect(data.image, `${file}: image missing`).toBeTypeOf('string');
      const image = data.image as string;
      expect(image, `${file}: image must live in src/assets/gallery/`).toMatch(/^\.\.\/\.\.\/assets\/gallery\/[^/]+$/);
      expect(existsSync(new URL(image, new URL(file, contentDir))), `${file}: ${image} not found`).toBe(true);
    }
  });
});

describe('gallery photos (src/assets/gallery/)', () => {
  it('are web image files only', () => {
    expect(photoFiles.length).toBeGreaterThan(0);
    for (const f of photoFiles) expect(f, `${f}: unexpected file`).toMatch(/\.(jpe?g|png|webp|avif)$/i);
  });

  it('carry no EXIF (and no XMP) metadata', () => {
    const exif = Buffer.from('Exif\0\0', 'latin1');
    const xmp = Buffer.from('ns.adobe.com/xap', 'latin1');
    for (const f of photoFiles) {
      const buf = readFileSync(new URL(f, assetsDir));
      expect(buf.includes(exif), `${f}: contains an EXIF block`).toBe(false);
      expect(buf.includes(xmp), `${f}: contains an XMP packet`).toBe(false);
    }
  });

  it(`are at most ${maxSide}px on the longer side`, () => {
    for (const f of photoFiles) {
      const size = imageSize(readFileSync(new URL(f, assetsDir)));
      expect(size, `${f}: could not read its dimensions (JPEG and PNG are supported)`).not.toBeNull();
      expect(Math.max(size!.width, size!.height), `${f}: ${size!.width}×${size!.height}`).toBeLessThanOrEqual(maxSide);
      expect(Math.min(size!.width, size!.height)).toBeGreaterThan(0);
    }
  });
});
