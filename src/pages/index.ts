import type { APIRoute } from 'astro';
import { pickLanguage, pathFor } from '../i18n';
import { securityHeaders } from '../lib/securityHeaders';

// The only on-demand page (CLAUDE.md, Language and URLs). Astro middleware
// does not run per request on pre-rendered pages, so "/" is its own route.
export const prerender = false;

export const GET: APIRoute = ({ request, cookies }) => {
  // Country is read here only; never stored, logged or sent to the client.
  const lang = pickLanguage(cookies.get('lang')?.value, request.headers.get('cf-ipcountry'));
  return new Response(null, {
    status: 302,
    headers: {
      ...securityHeaders,
      Location: pathFor('home', lang),
      'Cache-Control': 'private, no-store',
      Vary: 'Cookie',
    },
  });
};
