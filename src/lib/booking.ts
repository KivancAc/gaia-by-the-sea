import { hotel } from '../data/hotel';
import type { Lang } from '../i18n';

/**
 * Hand-off to the hotel's Elektraweb online-reservation engine
 * (docs/decisions/2026-11-27-booking-via-elektraweb.md).
 *
 * Everything Elektraweb-specific lives in this config. Its URL and parameter
 * names are not known yet (brain follow-up / docs/status.md known issue #1):
 * while `baseUrl` is null, buildBookingUrl returns null and the booking bar
 * shows the reservations phone number instead.
 */
export const bookingConfig: {
  baseUrl: string | null;
  /** UNCONFIRMED placeholders: replace with Elektraweb's real parameter names before setting baseUrl. */
  params: { arrival: string; departure: string; adults: string; lang: string };
  /** Date format the engine expects; only ISO YYYY-MM-DD is implemented so far. */
  dateFormat: 'iso';
  langCodes: Record<Lang, string>;
} = {
  baseUrl: null,
  params: { arrival: 'checkin', departure: 'checkout', adults: 'adults', lang: 'lang' },
  dateFormat: 'iso',
  langCodes: { tr: 'tr', en: 'en' },
};

export type BookingRequest = { arrival: string; departure: string; adults: number; lang: Lang };

export type BookingError = 'arrivalMissing' | 'arrivalPast' | 'departureMissing' | 'departureOrder';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function isRealDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** Today's date (YYYY-MM-DD) at the hotel, whatever the visitor's timezone. */
export function hotelToday(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: hotel.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** The ISO date one day after `date` (YYYY-MM-DD), or '' if `date` is not a real date. */
export function nextDay(date: string): string {
  if (!isRealDate(date)) return '';
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** Spec business rule 9: arrival not in the past; departure after arrival. */
export function validateBooking(
  arrival: string,
  departure: string,
  now: Date = new Date(),
): { arrival?: BookingError; departure?: BookingError } {
  const errors: { arrival?: BookingError; departure?: BookingError } = {};
  if (!isRealDate(arrival)) errors.arrival = 'arrivalMissing';
  else if (arrival < hotelToday(now)) errors.arrival = 'arrivalPast';
  if (!isRealDate(departure)) errors.departure = 'departureMissing';
  else if (!errors.arrival && departure <= arrival) errors.departure = 'departureOrder';
  return errors;
}

/** Returns the engine URL, or null while the engine is not configured. */
export function buildBookingUrl(req: BookingRequest, config = bookingConfig): string | null {
  if (!config.baseUrl) return null;
  // Defence in depth: never hand off malformed dates or to a non-https target.
  if (!isRealDate(req.arrival) || !isRealDate(req.departure)) return null;
  const url = new URL(config.baseUrl);
  if (url.protocol !== 'https:') return null;
  url.searchParams.set(config.params.arrival, req.arrival);
  url.searchParams.set(config.params.departure, req.departure);
  url.searchParams.set(config.params.adults, String(req.adults === 1 ? 1 : 2));
  url.searchParams.set(config.params.lang, config.langCodes[req.lang]);
  return url.toString();
}
