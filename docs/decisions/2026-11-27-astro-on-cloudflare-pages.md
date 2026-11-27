# Astro static site on Cloudflare Pages
Date: 2026-11-27
Context: A bilingual content site with no accounts and no database; booking is handed to Elektraweb. It needs a geo-based first-visit language pick, one contact-form endpoint, strong SEO in TR and EN, and low cost. Reviewed by `architect` (approved with changes, applied in `CLAUDE.md`).
Decision: Astro, every page pre-rendered, with two on-demand routes (`/` language pick, `/api/contact`). Hosted on Cloudflare Pages, free plan. Translated slugs per language. No React.
Alternatives:
- Next.js: more client JavaScript and complexity with no benefit for a content site.
- Vercel: equally suitable, but its free plan does not allow commercial use (Pro is about $20/month). Owner chose Cloudflare Pages.
- Astro middleware for the language pick: it runs at build time on pre-rendered pages, so `/` is an on-demand route instead.
Consequences:
- Near-zero hosting cost; Turnstile and country header come with the platform.
- Workers run on Cloudflare's global network (not pinned to the EU); the privacy notice must name Cloudflare as a processor and the hotel's counsel confirms the transfer basis.
- A CMS, if needed later, plugs in as a headless CMS without changing the stack.
Update 2026-11-27 (scaffold): the current `@astrojs/cloudflare` adapter deploys to Cloudflare **Workers with static assets**, Cloudflare's successor to Pages. Same free plan and same architecture; `wrangler.jsonc` holds the settings (no workers.dev, no preview URLs, logging off).
