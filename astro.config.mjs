// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

// Every page is pre-rendered; only routes with `export const prerender = false`
// ("/" language pick, later /api/contact) run on Cloudflare Workers.
// Indexing is opt-in for the production build only (CLAUDE.md, Language and URLs).
if (process.env.INDEXABLE === 'true' && !process.env.SITE_URL) {
  throw new Error('INDEXABLE=true requires SITE_URL (the canonical host).');
}

export default defineConfig({
  // Canonical host, set once the domain is known (CLAUDE.md, Language and URLs).
  ...(process.env.SITE_URL ? { site: process.env.SITE_URL } : {}),
  output: 'static',
  trailingSlash: 'always',
  // No sessions: the site keeps no server-side state (no KV namespace provisioned).
  session: false,
  adapter: cloudflare({ imageService: 'compile' }),
  // Emit every script as a file (never inline) so the CSP can be script-src 'self'.
  vite: { build: { assetsInlineLimit: 0 } },
});
