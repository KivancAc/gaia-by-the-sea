import type { Lang } from './index';

/**
 * Translated slugs: one route id → its path per language (CLAUDE.md, Language and URLs).
 * Every non-home route is exactly /<lang>/<one ASCII segment>/ (checked by routes.test.ts).
 */
export const routes = {
  home: { tr: '/tr/', en: '/en/' },
  contact: { tr: '/tr/iletisim/', en: '/en/contact/' },
  privacy: { tr: '/tr/gizlilik/', en: '/en/privacy/' },
  gallery: { tr: '/tr/galeri/', en: '/en/gallery/' },
} as const satisfies Record<string, Record<Lang, string>>;

export type RouteId = keyof typeof routes;
export type PageRouteId = Exclude<RouteId, 'home'>;

export function pathFor(route: RouteId, lang: Lang): string {
  return routes[route][lang];
}

/** The slug of a non-home route: '/tr/iletisim/' → 'iletisim'. */
export function slugFor(route: PageRouteId, lang: Lang): string {
  return routes[route][lang].split('/')[2] ?? '';
}

/** Every non-home route id, for getStaticPaths. */
export const pageRoutes = (Object.keys(routes) as RouteId[]).filter((r): r is PageRouteId => r !== 'home');
