import { describe, expect, it } from 'vitest';
import { bookingConfig, bookingLandingUrl, buildBookingUrl, hotelToday, nextDay, validateBooking } from './booking';

/** Same engine URL for both languages, for tests that are not about the per-language split. */
const both = (u: string) => ({ tr: u, en: u });
/** Test configs point at engine.example, so they must allow that host. */
const testHost = 'engine.example';

// 2026-06-10 22:30 UTC is already 2026-06-11 01:30 in Istanbul (UTC+3).
const lateEvening = new Date('2026-06-10T22:30:00Z');

describe('hotelToday', () => {
  it('uses the hotel’s date, not UTC', () => {
    expect(hotelToday(lateEvening)).toBe('2026-06-11');
  });
  it('always returns YYYY-MM-DD', () => {
    expect(hotelToday(new Date('2026-01-05T09:00:00Z'))).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('nextDay', () => {
  it('rolls over months and years', () => {
    expect(nextDay('2026-02-28')).toBe('2026-03-01');
    expect(nextDay('2026-12-31')).toBe('2027-01-01');
    expect(nextDay('nope')).toBe('');
  });
});

describe('validateBooking', () => {
  it('accepts a valid stay starting today', () => {
    expect(validateBooking('2026-06-11', '2026-06-12', lateEvening)).toEqual({});
  });
  it('rejects an arrival in the past (by hotel date)', () => {
    expect(validateBooking('2026-06-10', '2026-06-12', lateEvening).arrival).toBe('arrivalPast');
  });
  it('rejects departure on or before arrival', () => {
    expect(validateBooking('2026-06-12', '2026-06-12', lateEvening).departure).toBe('departureOrder');
    expect(validateBooking('2026-06-12', '2026-06-11', lateEvening).departure).toBe('departureOrder');
  });
  it('reports missing or malformed dates', () => {
    expect(validateBooking('', '', lateEvening)).toEqual({ arrival: 'arrivalMissing', departure: 'departureMissing' });
    expect(validateBooking('2026-02-30', '2026-03-02', lateEvening).arrival).toBe('arrivalMissing');
  });
});

describe('buildBookingUrl', () => {
  const req = { arrival: '2026-07-01', departure: '2026-07-04', adults: 2, lang: 'tr' as const };

  it('returns null while the engine URL is not configured', () => {
    expect(buildBookingUrl(req, { ...bookingConfig, baseUrl: null })).toBeNull();
  });
  it('builds the URL from config only', () => {
    const url = buildBookingUrl(req, { ...bookingConfig, host: testHost, baseUrl: both('https://engine.example/hotel?id=7') });
    expect(url).toBe('https://engine.example/hotel?id=7&checkin=2026-07-01&checkout=2026-07-04&adult=2&language=tr');
  });
  it('only ever sends one or two adults', () => {
    const cfg = { ...bookingConfig, host: testHost, baseUrl: both('https://engine.example/') };
    expect(buildBookingUrl({ ...req, adults: 5 }, cfg)).toContain('adult=2');
    expect(buildBookingUrl({ ...req, adults: 1 }, cfg)).toContain('adult=1');
  });
  it('refuses malformed dates and non-https engines', () => {
    const cfg = { ...bookingConfig, host: testHost, baseUrl: both('https://engine.example/') };
    expect(buildBookingUrl({ ...req, arrival: 'x' }, cfg)).toBeNull();
    expect(buildBookingUrl({ ...req, departure: '2026-13-01' }, cfg)).toBeNull();
    expect(buildBookingUrl(req, { ...cfg, baseUrl: both('http://engine.example/') })).toBeNull();
    expect(buildBookingUrl(req, { ...cfg, baseUrl: both('javascript:alert(1)//') })).toBeNull();
  });
});

describe('edge cases: hotel date at the Istanbul midnight boundary', () => {
  // Istanbul is UTC+3 all year, so local midnight is 21:00 UTC the day before.
  const lastSecondOfJune10 = new Date('2026-06-10T20:59:59Z');
  const firstSecondOfJune11 = new Date('2026-06-10T21:00:00Z');

  it('switches day exactly at Istanbul midnight', () => {
    expect(hotelToday(lastSecondOfJune10)).toBe('2026-06-10');
    expect(hotelToday(firstSecondOfJune11)).toBe('2026-06-11');
  });
  it('rule 9: arriving today is allowed up to the last second of the hotel day', () => {
    expect(validateBooking('2026-06-10', '2026-06-11', lastSecondOfJune10)).toEqual({});
  });
  it('rule 9: yesterday becomes past from the first second of the next hotel day', () => {
    expect(validateBooking('2026-06-10', '2026-06-11', firstSecondOfJune11).arrival).toBe('arrivalPast');
  });
  it('uses the hotel date on New Year’s Eve, when UTC is still in the old year', () => {
    expect(hotelToday(new Date('2026-12-31T21:30:00Z'))).toBe('2027-01-01');
  });
});

describe('edge cases: nextDay around leap days', () => {
  it('goes into 29 February in a leap year and out of it', () => {
    expect(nextDay('2028-02-28')).toBe('2028-02-29');
    expect(nextDay('2028-02-29')).toBe('2028-03-01');
  });
  it('rolls over 30-day months', () => {
    expect(nextDay('2026-04-30')).toBe('2026-05-01');
  });
  it('returns an empty string for 29 February in a non-leap year and for empty input', () => {
    expect(nextDay('2027-02-29')).toBe('');
    expect(nextDay('')).toBe('');
  });
});

describe('edge cases: validateBooking (rule 9)', () => {
  const now = new Date('2026-06-01T09:00:00Z');

  it('accepts a one-night stay (departure the day after arrival)', () => {
    expect(validateBooking('2026-06-01', '2026-06-02', now)).toEqual({});
  });
  it('accepts a stay that crosses a month end', () => {
    expect(validateBooking('2026-06-30', '2026-07-01', now)).toEqual({});
  });
  it('accepts a stay that crosses the year end', () => {
    expect(validateBooking('2026-12-31', '2027-01-01', now)).toEqual({});
  });
  it('accepts a leap-day arrival in a leap year', () => {
    expect(validateBooking('2028-02-29', '2028-03-01', now)).toEqual({});
  });
  it('treats 29 February in a non-leap year as a missing date', () => {
    expect(validateBooking('2027-02-29', '2027-03-01', now).arrival).toBe('arrivalMissing');
    expect(validateBooking('2027-02-27', '2027-02-29', now).departure).toBe('departureMissing');
  });
  it('rejects a same-day departure (zero nights)', () => {
    expect(validateBooking('2026-06-01', '2026-06-01', now).departure).toBe('departureOrder');
  });
  it('compares dates across month ends, not as day numbers', () => {
    expect(validateBooking('2026-07-01', '2026-06-30', now).departure).toBe('departureOrder');
  });
  it('treats non-ISO and padded input as missing', () => {
    for (const bad of ['2026-6-2', '02.06.2026', ' 2026-06-02', '2026-06-02T00:00', '2026-00-10', '2026-06-31']) {
      expect(validateBooking(bad, '2026-07-01', now).arrival, bad).toBe('arrivalMissing');
    }
  });
  it('does not report a departure-order error when the arrival itself is wrong', () => {
    expect(validateBooking('2020-01-05', '2020-01-01', now)).toEqual({ arrival: 'arrivalPast' });
    expect(validateBooking('', '2026-06-02', now)).toEqual({ arrival: 'arrivalMissing' });
  });
  it('reports both fields when arrival is past and departure is missing', () => {
    expect(validateBooking('2020-01-05', '', now)).toEqual({ arrival: 'arrivalPast', departure: 'departureMissing' });
  });
});

describe('edge cases: buildBookingUrl', () => {
  const cfg = { ...bookingConfig, host: testHost, baseUrl: both('https://engine.example/') };
  const req = { arrival: '2026-07-01', departure: '2026-07-04', adults: 2, lang: 'en' as const };

  it('rule 2: any adult count other than one becomes two', () => {
    for (const adults of [0, -1, 3, Number.NaN]) {
      expect(new URL(buildBookingUrl({ ...req, adults }, cfg) ?? '').searchParams.get('adult'), String(adults)).toBe('2');
    }
  });
  it('maps the page language through the config’s language codes', () => {
    const url = buildBookingUrl(req, { ...cfg, langCodes: { tr: 'TR', en: 'EN-GB' } });
    expect(new URL(url ?? '').searchParams.get('language')).toBe('EN-GB');
  });
  it('uses the parameter names from config only', () => {
    const url = buildBookingUrl(req, { ...cfg, params: { arrival: 'a', departure: 'd', adults: 'p', lang: 'l' } });
    expect(url).toBe('https://engine.example/?a=2026-07-01&d=2026-07-04&p=2&l=en');
  });
  it('overwrites a same-named parameter already in the base URL instead of sending it twice', () => {
    const url = buildBookingUrl(req, { ...cfg, baseUrl: both('https://engine.example/?language=xx') });
    expect(new URL(url ?? '').searchParams.getAll('language')).toEqual(['en']);
  });
  it('refuses impossible dates such as 29 February in a non-leap year', () => {
    expect(buildBookingUrl({ ...req, arrival: '2027-02-29' }, cfg)).toBeNull();
  });
});

describe('the configured Elektraweb engine', () => {
  const req = { arrival: '2027-06-10', departure: '2027-06-13', adults: 2 };

  it('sends Turkish visitors to the engine root with language=tr', () => {
    expect(buildBookingUrl({ ...req, lang: 'tr' })).toBe(
      'https://gaiabythesea.rezervasyonal.com/?checkin=2027-06-10&checkout=2027-06-13&adult=2&language=tr',
    );
  });
  it('sends English visitors to /en/ with language=en', () => {
    expect(buildBookingUrl({ ...req, adults: 1, lang: 'en' })).toBe(
      'https://gaiabythesea.rezervasyonal.com/en/?checkin=2027-06-10&checkout=2027-06-13&adult=1&language=en',
    );
  });
  it('never uses the engine’s /tr/ path, which is a 404', () => {
    expect(buildBookingUrl({ ...req, lang: 'tr' })).not.toContain('/tr/');
    expect(bookingLandingUrl('tr')).not.toContain('/tr/');
  });
  it('gives a landing page per language for the no-JS fallback', () => {
    expect(bookingLandingUrl('tr')).toBe('https://gaiabythesea.rezervasyonal.com/');
    expect(bookingLandingUrl('en')).toBe('https://gaiabythesea.rezervasyonal.com/en/');
  });
  it('has no landing page while unconfigured or when the URL is not https', () => {
    expect(bookingLandingUrl('en', { ...bookingConfig, baseUrl: null })).toBeNull();
    expect(bookingLandingUrl('en', { ...bookingConfig, host: testHost, baseUrl: both('http://engine.example/') })).toBeNull();
  });
  it('refuses any host other than the configured engine (no open redirect)', () => {
    expect(bookingLandingUrl('en', { ...bookingConfig, baseUrl: both('https://evil.example/') })).toBeNull();
    expect(bookingLandingUrl('en', { ...bookingConfig, baseUrl: both('https://gaiabythesea.rezervasyonal.com.evil.example/') })).toBeNull();
    expect(buildBookingUrl({ ...req, lang: 'en' }, { ...bookingConfig, baseUrl: both('https://evil.example/') })).toBeNull();
  });
  it('returns null instead of throwing on a malformed base URL', () => {
    expect(bookingLandingUrl('en', { ...bookingConfig, baseUrl: both('gaiabythesea.rezervasyonal.com') })).toBeNull();
    expect(buildBookingUrl({ ...req, lang: 'tr' }, { ...bookingConfig, baseUrl: both('not a url') })).toBeNull();
  });
});
