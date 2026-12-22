// @ts-check
import { defineConfig, envField } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

// Every page is pre-rendered; only routes with `export const prerender = false`
// ("/" language pick, later /api/contact) run on Cloudflare Workers.
// Indexing is opt-in for the production build only (CLAUDE.md, Language and URLs).
if (process.env.INDEXABLE === 'true' && !process.env.SITE_URL) {
  throw new Error('INDEXABLE=true requires SITE_URL (the canonical host).');
}
// The Turnstile site key is inlined into the page at build time, so a production build needs it.
if (process.env.INDEXABLE === 'true' && !process.env.PUBLIC_TURNSTILE_SITE_KEY) {
  throw new Error('INDEXABLE=true requires PUBLIC_TURNSTILE_SITE_KEY (contact form).');
}

export default defineConfig({
  // Canonical host, set once the domain is known (CLAUDE.md, Language and URLs).
  ...(process.env.SITE_URL ? { site: process.env.SITE_URL } : {}),
  output: 'static',
  trailingSlash: 'always',
  // No sessions: the site keeps no server-side state (no KV namespace provisioned).
  session: false,
  // Contact form settings (src/pages/api/contact.ts). Secrets are read per request on the
  // Worker, never inlined. All optional: a missing one makes the form fail closed with the
  // phone fallback. The e-mail provider is not chosen yet (docs/spec.md, feature 4).
  env: {
    schema: {
      CONTACT_TO: envField.string({ context: 'server', access: 'secret', optional: true }),
      TURNSTILE_SECRET_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      PUBLIC_TURNSTILE_SITE_KEY: envField.string({ context: 'client', access: 'public', optional: true }),
    },
  },
  adapter: cloudflare({ imageService: 'compile' }),
  // Emit every script as a file (never inline) so the CSP can be script-src 'self'.
  vite: { build: { assetsInlineLimit: 0 } },
});
