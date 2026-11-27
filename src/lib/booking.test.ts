import { describe, expect, it } from 'vitest';
import { bookingConfig, buildBookingUrl, hotelToday, nextDay, validateBooking } from './booking';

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
    const url = buildBookingUrl(req, { ...bookingConfig, baseUrl: 'https://engine.example/hotel?id=7' });
    expect(url).toBe('https://engine.example/hotel?id=7&checkin=2026-07-01&checkout=2026-07-04&adults=2&lang=tr');
  });
  it('only ever sends one or two adults', () => {
    const cfg = { ...bookingConfig, baseUrl: 'https://engine.example/' };
    expect(buildBookingUrl({ ...req, adults: 5 }, cfg)).toContain('adults=2');
    expect(buildBookingUrl({ ...req, adults: 1 }, cfg)).toContain('adults=1');
  });
  it('refuses malformed dates and non-https engines', () => {
    const cfg = { ...bookingConfig, baseUrl: 'https://engine.example/' };
    expect(buildBookingUrl({ ...req, arrival: 'x' }, cfg)).toBeNull();
    expect(buildBookingUrl({ ...req, departure: '2026-13-01' }, cfg)).toBeNull();
    expect(buildBookingUrl(req, { ...cfg, baseUrl: 'http://engine.example/' })).toBeNull();
    expect(buildBookingUrl(req, { ...cfg, baseUrl: 'javascript:alert(1)//' })).toBeNull();
  });
});
