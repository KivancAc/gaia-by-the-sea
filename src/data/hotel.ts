/**
 * Non-localised business facts (docs/spec.md, Business rules).
 * Copy in i18n/ refers to these through {tokens}; never retype them in translated strings.
 * `null` = not supplied yet: the page shows a visible [PLACEHOLDER].
 */
export type Time = { h: number; m: number };

export const hotel = {
  name: 'Gaia by the Sea',
  restaurant: 'Ritüel',
  suiteCount: 11,
  phone: { display: '+90 533 429 29 55', tel: '+905334292955' },
  email: null as string | null,
  instagram: { handle: '@gaia_hotels', url: 'https://www.instagram.com/gaia_hotels' },
  address: {
    street: '5495 Sokak No. 26',
    area: 'Şifne',
    postcode: '35930',
    district: 'Çeşme',
    city: 'İzmir',
    country: 'Türkiye',
  },
  hours: {
    breakfast: { from: { h: 8, m: 30 }, to: { h: 11, m: 30 } },
    lunch: { from: { h: 12, m: 0 }, to: { h: 17, m: 0 } },
    dinner: { from: { h: 19, m: 0 }, to: { h: 23, m: 0 } },
  },
  checkIn: { h: 15, m: 0 } as Time,
  checkOut: { h: 12, m: 0 } as Time,
  rateFrom: null as string | null,
  /** Official company name, as supplied by the hotel (2026-12-05). */
  legalEntity: 'YİSEM TURİZM VE TİCARET ANONİM ŞİRKETİ' as string | null,
  /**
   * Date the privacy notice (src/content/privacy/) was approved by the hotel's counsel, ISO YYYY-MM-DD.
   * Shown at the top of the notice. While null the page shows [DATE] and the contact form
   * cannot send (src/pages/api/contact.ts); privacy.test.ts refuses a date while placeholders remain.
   */
  privacyNoticeDate: null as string | null,
  /** The data controller's registered details for the notice; not assumed to equal the hotel's street address. */
  controller: { address: null as string | null, mersis: null as string | null },
  timezone: 'Europe/Istanbul',
  /** <meta name="theme-color">: the stucco token (a meta tag can't read CSS variables). */
  themeColor: '#f7f3ec',
} as const;

const a = hotel.address;
/** "Open in maps": a plain link, never an embedded map (no third-party requests). */
export const mapsUrl =
  'https://www.google.com/maps/search/?api=1&query=' +
  encodeURIComponent(`${hotel.name}, ${a.street}, ${a.area}, ${a.district}, ${a.city}`);

/** "HH:MM" for schema.org. */
export const isoTime = (t: Time) => `${String(t.h).padStart(2, '0')}:${String(t.m).padStart(2, '0')}`;
