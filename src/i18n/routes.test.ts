import { describe, expect, it } from 'vitest';
import { languages, pageRoutes, pathFor, routes, slugFor } from './index';

describe('routes', () => {
  it('every non-home route is /<lang>/<one ASCII segment>/', () => {
    for (const route of pageRoutes) {
      for (const lang of languages) {
        expect(pathFor(route, lang), `${route}/${lang}`).toMatch(new RegExp(`^/${lang}/[a-z0-9-]+/$`));
        expect(`/${lang}/${slugFor(route, lang)}/`).toBe(pathFor(route, lang));
      }
    }
  });
  it('lists every route id except home as a page route', () => {
    expect([...pageRoutes, 'home'].sort()).toEqual(Object.keys(routes).sort());
  });
  it('has translated contact slugs', () => {
    expect(pathFor('contact', 'tr')).toBe('/tr/iletisim/');
    expect(pathFor('contact', 'en')).toBe('/en/contact/');
    expect(pathFor('privacy', 'tr')).toBe('/tr/gizlilik/');
    expect(pathFor('privacy', 'en')).toBe('/en/privacy/');
    expect(pathFor('gallery', 'tr')).toBe('/tr/galeri/');
    expect(pathFor('gallery', 'en')).toBe('/en/gallery/');
  });
});
