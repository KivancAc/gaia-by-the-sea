import type { Lang } from './index';

/**
 * Translated slugs: one route id → its path per language (CLAUDE.md, Language and URLs).
 * Only the home page exists so far.
 */
export const routes = {
  home: { tr: '/tr/', en: '/en/' },
} as const satisfies Record<string, Record<Lang, string>>;

export type RouteId = keyof typeof routes;

export function pathFor(route: RouteId, lang: Lang): string {
  return routes[route][lang];
}
