import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hotel } from '../../data/hotel';
import { languages } from '../../i18n';

// Rules for the privacy notice (docs/decisions/2026-12-22-legal-prose-as-content-collection.md):
// TR and EN share an outline, no hotel fact is retyped into the Markdown, and [PLACEHOLDER] tokens
// may exist only while the notice is unapproved (hotel.privacyNoticeDate is null).

const file = (lang: string) => readFileSync(new URL(`./${lang}.md`, import.meta.url), 'utf8');
const split = (text: string) => {
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
  if (!m) throw new Error('frontmatter missing');
  return { frontmatterKeys: m[1]!.split('\n').map((l) => l.split(':')[0]!.trim()).filter(Boolean).sort(), body: m[2]! };
};
const headings = (body: string) => body.split('\n').filter((l) => /^##\s/.test(l)).length;
const subheadings = (body: string) => body.split('\n').filter((l) => /^###\s/.test(l)).length;
// A Markdown link's text ([Contact](/en/contact/)) is not a placeholder: the lookahead skips it.
const placeholders = (body: string) => [...body.matchAll(/\[[A-ZÇĞİÖŞÜ][^\]\n]*\](?!\()/g)].map((m) => m[0]);

const docs = Object.fromEntries(languages.map((l) => [l, split(file(l))]));

describe('privacy notice files', () => {
  it('exist for every language with the same frontmatter keys', () => {
    expect(docs.tr!.frontmatterKeys).toEqual(['description', 'lead', 'title']);
    expect(docs.en!.frontmatterKeys).toEqual(docs.tr!.frontmatterKeys);
  });
  it('share the same outline (sections and sub-sections)', () => {
    expect(headings(docs.en!.body)).toBe(headings(docs.tr!.body));
    expect(subheadings(docs.en!.body)).toBe(subheadings(docs.tr!.body));
    expect(headings(docs.tr!.body)).toBeGreaterThanOrEqual(6);
  });
  it('never retype a hotel fact (the page renders facts from data/hotel.ts)', () => {
    const forbidden = [
      hotel.legalEntity ?? 'YİSEM',
      hotel.address.street.split(' ')[0]!,
      hotel.phone.tel.slice(-7),
      hotel.phone.display,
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
      for (const term of ['turnstile', 'cloudflare', 'rezervasyonal.com', 'lang', '12']) expect(b, `${lang}: ${term}`).toContain(term);
    }
    expect(docs.tr!.body).toMatch(/ülke/i); // first-visit country lookup
    expect(docs.en!.body).toMatch(/country/i);
  });
});

describe('approval gate (hotel.privacyNoticeDate)', () => {
  const found = Object.fromEntries(languages.map((l) => [l, placeholders(docs[l]!.body)]));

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
    });
    it('once approved: the date is a real ISO date', () => {
      expect(hotel.privacyNoticeDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(new Date(`${hotel.privacyNoticeDate}T00:00:00Z`).toISOString().slice(0, 10)).toBe(hotel.privacyNoticeDate);
    });
  }
});
