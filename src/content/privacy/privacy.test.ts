import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hotel } from '../../data/hotel';
import { langCookieMaxAgeSeconds, languages, pathFor, routes, type RouteId } from '../../i18n';
import { findPlaceholders } from './placeholders';

// Rules for the privacy notice (docs/decisions/2026-12-22-legal-prose-as-content-collection.md):
// TR and EN share an outline, no hotel fact is retyped into the Markdown, and [PLACEHOLDER] tokens
// may exist only while the notice is unapproved (hotel.privacyNoticeDate is null).

const file = (lang: string) => readFileSync(new URL(`./${lang}.md`, import.meta.url), 'utf8');
const split = (text: string) => {
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
  if (!m) throw new Error('frontmatter missing');
  return { frontmatter: m[1]!, frontmatterKeys: m[1]!.split('\n').map((l) => l.split(':')[0]!.trim()).filter(Boolean).sort(), body: m[2]! };
};
const headings = (body: string) => body.split('\n').filter((l) => /^##\s/.test(l)).length;
const subheadings = (body: string) => body.split('\n').filter((l) => /^###\s/.test(l)).length;

const docs = Object.fromEntries(languages.map((l) => [l, split(file(l))]));

describe('privacy notice files', () => {
  it('exist for every language with the same frontmatter keys', () => {
    expect(docs.tr!.frontmatterKeys).toEqual(['description', 'lead', 'note', 'title']);
    expect(docs.en!.frontmatterKeys).toEqual(docs.tr!.frontmatterKeys);
  });
  it('share the same outline (sections and sub-sections)', () => {
    expect(headings(docs.en!.body)).toBe(headings(docs.tr!.body));
    expect(subheadings(docs.en!.body)).toBe(subheadings(docs.tr!.body));
    expect(headings(docs.tr!.body)).toBeGreaterThanOrEqual(6);
  });
  it('link only to the site’s own routes, spelled as routes.ts spells them', () => {
    for (const lang of languages) {
      const targets = [...docs[lang]!.body.matchAll(/\]\((\/[^)]*)\)/g)].map((m) => m[1]);
      expect(targets.length).toBeGreaterThan(0);
      const own = (Object.keys(routes) as RouteId[]).map((r) => pathFor(r, lang));
      for (const target of targets) expect(own, `${lang}.md links to ${target}`).toContain(target);
    }
  });
  it('do not ship the editorial note as an HTML comment', () => {
    for (const lang of languages) expect(docs[lang]!.body).not.toContain('<!--');
  });
  it('never retype a hotel fact (the page renders facts from data/hotel.ts)', () => {
    const forbidden = [
      hotel.legalEntity ?? 'YİSEM',
      hotel.address.street.split(' ')[0]!,
      hotel.phone.tel.slice(-7),
      hotel.phone.display,
      hotel.landline.tel.slice(-7),
      hotel.landline.display,
      hotel.whatsapp.restaurant.display,
      hotel.whatsapp.restaurant.url.slice(-7),
      ...(hotel.email ? [hotel.email] : []),
      ...(hotel.controller.address ? [hotel.controller.address] : []),
      ...(hotel.controller.mersis ? [hotel.controller.mersis] : []),
    ];
    for (const lang of languages) {
      for (const f of forbidden) expect(docs[lang]!.body, `${lang}.md contains "${f}"`).not.toContain(f);
      // Only the links to the hotel's own pages or the reservation engine may contain "@"-less URLs; no e-mail addresses.
      expect(docs[lang]!.body, `${lang}.md contains an e-mail address`).not.toMatch(/\b[\w.+-]+@[\w-]+\.[\w.]+\b/);
    }
  });
  it('mention every processing activity the site performs', () => {
    for (const lang of languages) {
      const b = docs[lang]!.body.toLowerCase();
      for (const term of ['turnstile', 'cloudflare', 'rezervasyonal.com', '"lang"']) expect(b, `${lang}: ${term}`).toContain(term);
    }
    const months = Math.round(langCookieMaxAgeSeconds / (365 * 24 * 60 * 60) * 12);
    expect(docs.tr!.body).toContain(`${months} ay`);
    expect(docs.en!.body).toContain(`${months} months`);
    expect(docs.tr!.body).toMatch(/ülke/i); // first-visit country lookup
    expect(docs.en!.body).toMatch(/country/i);
  });
});

describe('approval gate (hotel.privacyNoticeDate)', () => {
  // Frontmatter is scanned too (title, lead… are rendered); the editorial `note` is excluded because it describes the placeholders.
  const found = Object.fromEntries(languages.map((l) => [l, findPlaceholders(`${docs[l]!.frontmatter.replace(/^note:.*$/m, '')}\n${docs[l]!.body}`)]));

  if (hotel.privacyNoticeDate === null) {
    it('while unapproved: lists exactly the open placeholders, so a new one is a deliberate change', () => {
      expect(found.tr).toEqual([
        '[HUKUKİ SEBEPLER: aşağıda yazılan hukuki sebepler öneridir; otelin hukukçusunun onayını bekler.]',
        '[E-POSTA SAĞLAYICISI]',
        '[E-POSTA SAĞLAYICISI]',
        '[SAĞLAYICI ÜLKESİ VE GÜNLÜK SAKLAMA SÜRESİ]',
        "[ELEKTRAWEB'İN ROLÜ: veri işleyen mi, ayrı veri sorumlusu mu]",
        '[AKTARIM DAYANAĞI: standart sözleşme / açık rıza / yeterlilik kararı]',
        '[SAKLAMA SÜRESİ]',
      ]);
      expect(found.en).toEqual([
        "[LEGAL BASES: the bases given below are proposals awaiting the hotel's counsel.]",
        '[E-MAIL PROVIDER]',
        '[E-MAIL PROVIDER]',
        '[PROVIDER COUNTRY AND LOG RETENTION]',
        "[ELEKTRAWEB'S ROLE: processor or separate controller]",
        '[TRANSFER BASIS: standard contract / explicit consent / adequacy decision]',
        '[GDPR TRANSFER MECHANISM]',
        '[RETENTION PERIOD]',
      ]);
    });
  } else {
    it('once approved: no placeholder remains in either language', () => {
      expect(found.tr).toEqual([]);
      expect(found.en).toEqual([]);
    });
    it('once approved: the controller facts the notice shows are all supplied', () => {
      expect(hotel.legalEntity).toBeTruthy();
      expect(hotel.email).toBeTruthy();
      expect(hotel.controller.address).toBeTruthy();
      expect(hotel.controller.mersis).toBeTruthy();
    });
    it('once approved: the date is a real ISO date', () => {
      expect(hotel.privacyNoticeDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(new Date(`${hotel.privacyNoticeDate}T00:00:00Z`).toISOString().slice(0, 10)).toBe(hotel.privacyNoticeDate);
    });
  }
});
