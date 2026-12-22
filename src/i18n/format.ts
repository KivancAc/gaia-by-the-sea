import type { Time } from '../data/hotel';
import type { Lang } from './index';

const mm = (t: Time) => String(t.m).padStart(2, '0');

/** Opening-hours style: EN "8.30", TR "08.30". */
export function clock(t: Time, lang: Lang): string {
  return lang === 'tr' ? `${String(t.h).padStart(2, '0')}.${mm(t)}` : `${t.h}.${mm(t)}`;
}

/** Running-text style: EN "3pm", "noon", "11.30am"; TR same as clock. */
export function spoken(t: Time, lang: Lang): string {
  if (lang === 'tr') return clock(t, lang);
  if (t.h === 12 && t.m === 0) return 'noon';
  const h12 = t.h % 12 === 0 ? 12 : t.h % 12;
  return `${h12}${t.m ? `.${mm(t)}` : ''}${t.h < 12 ? 'am' : 'pm'}`;
}

/** A date for running text: EN "22 December 2026", TR "22 Aralık 2026". `iso` is YYYY-MM-DD. */
export function longDate(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === 'tr' ? 'tr-TR' : 'en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(`${iso}T00:00:00Z`),
  );
}

/** Replaces {key} tokens; an unknown token is left visible so it is caught in review. */
export function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) =>
    Object.hasOwn(vars, key) ? (vars[key] as string) : whole,
  );
}
