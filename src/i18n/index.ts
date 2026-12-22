import { en } from './en';
import { tr } from './tr';

export const languages = ['tr', 'en'] as const;
export type Lang = (typeof languages)[number];

const strings = { tr, en };

export function t(lang: Lang) {
  return strings[lang];
}

export function isLang(value: unknown): value is Lang {
  return typeof value === 'string' && (languages as readonly string[]).includes(value);
}

export function otherLang(lang: Lang): Lang {
  return lang === 'tr' ? 'en' : 'tr';
}

/** Lifetime of the `lang` cookie: 12 months (CLAUDE.md, Language and URLs; stated in the privacy notice). */
export const langCookieMaxAgeSeconds = 365 * 24 * 60 * 60;

/** x-default points at the English version. */
export const defaultLang: Lang = 'en';

/**
 * First-visit language for "/" (docs/spec.md, Bilingual).
 * A valid saved choice wins; otherwise Türkiye → tr, anywhere else or unknown → en.
 */
export function pickLanguage(cookie: string | undefined | null, country: string | undefined | null): Lang {
  if (isLang(cookie)) return cookie;
  return country?.trim().toUpperCase() === 'TR' ? 'tr' : 'en';
}

export { routes, pathFor, slugFor, pageRoutes, type RouteId, type PageRouteId } from './routes';
