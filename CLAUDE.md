# CLAUDE.md — Gaia by the Sea

This file provides guidance to Claude Code when working in this repository. Fill in every `TODO` as soon as it is known; the agents in `.claude/agents/` read their rules from this file and from `docs/spec.md`.

## Project

The public website of Gaia by the Sea, an eleven-suite, adults-only boutique hotel near Alaçatı on the Aegean coast, with the Ritüel restaurant and a private wharf. It shows the suites, dining, the sea and how to get there, in Turkish and English (language picked by visitor location, with a manual switch). Visitors can check availability and book directly, send a contact form and browse a photo gallery, so the hotel takes direct bookings instead of relying only on OTAs. The visual design and tokens come from Claude Design (`docs/design/`).

- Spec / business rules: `docs/spec.md` (the source of truth; agents check code against it)
- Status and roadmap: `docs/status.md` (kept current by the `plan` agent)
- Designs: `docs/design/README.md` (links to the Claude Design pages)
- Decisions: `docs/decisions/` (one short file per decision)

## Stack

**Reviewed by `architect` 2026-11-27: approved with changes (applied below).** Owner chose Cloudflare Pages and translated slugs the same day.

- **Astro** (latest stable, TypeScript strict). Every page is pre-rendered to static HTML. Only two routes run on demand: `/` (language pick) and `/api/contact`.
- **Hosting: Cloudflare** free plan via `@astrojs/cloudflare`, which now targets **Workers with static assets** (Cloudflare's successor to Pages): static pages served as assets, the two on-demand routes run in the Worker. Sessions are off (`session: false`), so no KV is provisioned. Country from the `CF-IPCountry` header. Rate limiting via a Cloudflare WAF rule.
- **No database.** Copy in TR and EN lives in the repo as typed TypeScript modules (`src/i18n/en.ts`, `tr.ts`); move to Astro content collections or a headless CMS when pages multiply or staff need to edit. A CMS is **Open** (spec: Roles and permissions).
- **Booking and payment: the hotel's Elektraweb online-reservation engine** (`docs/decisions/2026-11-27-booking-via-elektraweb.md`). The site only hands off to it.
- **E-mail for the contact form:** a transactional provider with an EU region, **Open** (chosen when the form is built). Spam protection: Cloudflare Turnstile.
- **Tests:** Vitest (unit), Playwright (end-to-end, 360px and 1440px).
- Fonts and tokens from `docs/design/export-2026-11-27/ds/gaia/` (Cormorant Garamond + Jost, self-hosted with latin-ext subsets for ğ ş ı İ; never loaded from Google Fonts).
- No React: interactive pieces (booking bar, gallery, form, switcher) are plain scripts or web components.

## Commands

```bash
npm run dev        # dev server on http://localhost:4321 (astro dev; stop with: npx astro dev stop)
npm run build      # astro check (types) + astro build → dist/
npm test           # unit tests (Vitest): src/**/*.test.ts
npm run test:e2e   # end-to-end (Playwright) at 1440px and 360px; screenshots in test-results/shots/
npm run check      # type check only
```

## Architecture

**Reviewed by `architect` 2026-11-27: approved with changes (applied below).**

```
src/
  pages/index.ts        "/" — the only on-demand page: picks /tr/ or /en/ (no middleware.ts)
  pages/[lang]/...      one route tree, pre-rendered for lang = tr | en; [slug].astro renders every non-home route from the slug map
  pages/404.astro       one bilingual 404
  pages/api/contact.ts  the only server endpoint (contact form → e-mail)
  data/hotel.ts         non-localised business facts: suite count, hours, address, check-in/out, phone
  i18n/                 en.ts / tr.ts (all UI copy), routes.ts (slug map), format.ts (times, dates, {token} fill), pickLanguage()
  content/privacy/      long-form legal prose as Markdown, tr.md / en.md (src/content.config.ts); facts rendered by the page, never retyped
  content/gallery/      one JSON per photo (image, alt/caption per language, order, showOnHome); photos in assets/gallery/
  components/           UI from the design; no business logic
  lib/booking.ts        buildBookingUrl() over one config object; date validation (spec rule 9)
  lib/gallery.ts        shared image settings, sortGallery(), homeSelection(); lib/lightbox.ts: wrap(), swipeDirection()
  lib/contact.ts        contact form rules shared by browser and server (validation, mail text)
  lib/contactHandler.ts server-only /api/contact flow; dependencies injected, unit-tested
  lib/turnstileClient.ts loads Turnstile on first interaction with the form
  lib/securityHeaders.ts headers for Worker responses (public/_headers covers static files)
  lib/consent.ts        the only gate for any non-essential script (to be added with the first such script)
  styles/tokens.css     converted once from ds/gaia/tokens.json
```

**Language and URLs**
- Every page exists at `/tr/...` and `/en/...`; a language URL always renders that language, whatever the visitor's location.
- `/` runs `pickLanguage(cookie, country)` (pure, unit-tested): a valid `lang` cookie (`tr` | `en` only) wins; else country `TR` → `/tr/`, anything else or unknown → `/en/`. Response: `302`, `Cache-Control: private, no-store`, `Vary: Cookie`. Never 301/308. Crawlers are not special-cased.
- The country header is read only in `/`; it is never stored, logged or sent to the client.
- The `lang` cookie is set only by a click on the language switcher, never by the geo pick (`SameSite=Lax; Secure`, 12 months). The switcher is a plain link to the alternate URL and works without JS.
- Every page has a self-referencing canonical, `hreflang` tr / en / `x-default` (→ `/en/`), and `<html lang>`. The sitemap lists both trees with alternates.
- Unprefixed paths (e.g. `/suites`) return 404, never a geo decision. One trailing-slash policy and one canonical host, fixed when the domain is known. Preview deployments are `noindex`.
- Slugs are translated (`/tr/suitler`, `/en/suites`); the mapping lives in `i18n/routes.ts` and the switcher and hreflang use it.
- `npm run build` fails if `tr.ts` and `en.ts` differ: keys through the `Strings` type, list lengths and empty strings through the Vitest suite it runs. Business facts come from `data/hotel.ts` via `{tokens}`, never retyped in copy.
- Indexing: only a build with `INDEXABLE=true` and `SITE_URL` set is indexable (the config refuses `INDEXABLE` without `SITE_URL`); every other build is `noindex`. `wrangler.jsonc` turns off `*.workers.dev` and preview URLs and Workers logging.

**Booking hand-off**
- Components never build Elektraweb URLs; they call `buildBookingUrl({arrival, departure, adults, lang, currency?})`. Per-language base URLs, the allowed engine host, parameter names, language codes, the offered currencies and the per-language default currency live in one config object, so Elektraweb's answers change config only. An unknown currency falls back to the language default; it never blocks a booking.
- Runs in the browser; holds no secrets. "Arrival not in the past" uses the Europe/Istanbul date.
- Redirect (same tab, or new tab if Elektraweb requires), not an iframe, unless Elektraweb confirms embedding works on iOS Safari and with 3-D Secure. Without JS, a plain link to the engine's landing page in the page's language.
- No tracking parameters or cross-domain analytics until consent and analytics are decided.

**Contact form**
- POST only, Origin check, body-size limit, server-side validation with length caps.
- Honeypot field + minimum fill time + Turnstile verified on the server + a Cloudflare WAF rate-limit rule on `/api/contact`.
- Recipient comes from an env var. User input never goes raw into mail headers; the visitor's validated e-mail goes only in Reply-To.
- Provider call has a timeout and one retry. On failure the visitor sees an error with the hotel's phone and e-mail. The body is never logged.

**Privacy (KVKK / GDPR)**
- No third-party requests before consent: self-hosted fonts, map as a static image + "Open in maps" link (no Google Maps embed), Instagram as a link only. One exception, approved by the owner 2026-12-06: Cloudflare Turnstile on the contact page, loaded only when the visitor first interacts with the form, announced beside the form and named in the privacy notice (`docs/decisions/2026-12-06-turnstile-on-interaction.md`).
- The only cookie is the strictly necessary `lang` cookie, so no consent banner until a non-essential script exists; any such script goes through `lib/consent.ts`. The booking bar's currency choice is not persisted anywhere (no cookie, no web storage).
- The form links the privacy notice; no pre-ticked boxes; no marketing use. The e-mail provider's log retention is set to the shortest available.
- Cloudflare and the e-mail provider are processors abroad (Cloudflare Workers run on its global network, not pinned to one region): they are named in the aydınlatma metni and the transfer basis is confirmed by the hotel's legal counsel.

**Headers and performance**
- Security headers in host config: CSP, `frame-ancestors 'none'`, HSTS, Referrer-Policy.
- Astro image pipeline (AVIF/WebP, `srcset`); source photos at most ~2500px; hero image and two font files preloaded, `font-display: swap`.
- Hotel / LodgingBusiness JSON-LD and Open Graph tags per language.

## Code style

- TypeScript `astro/tsconfigs/strictest`; `npm run build` fails on any type error (it runs `astro check`).
- Styles: design tokens as CSS variables in `src/styles/tokens.css`; shared classes in `src/styles/global.css`; component-specific CSS in the component's scoped `<style>`. No inline `style=""`, no hex values outside `tokens.css` (one exception: `hotel.themeColor` for the theme-color meta tag).
- Copy: every visitor-facing UI string lives in `src/i18n/en.ts` / `tr.ts` (`tr` is typed as `Strings`, so keys must match). Long-form legal or editorial prose lives in `src/content/<collection>/{tr,en}.md` (`docs/decisions/2026-12-22-legal-prose-as-content-collection.md`); parity is by heading outline, and business facts are rendered by the page component, never typed into the Markdown. Per-photo text (alt, caption) lives inside the gallery entry as `{tr, en}` fields validated by the schema; viewer labels and counters stay in `src/i18n`. Business facts come from `src/data/hotel.ts` and are inserted with `fill()`; Turkish templates must not glue suffixes onto inserted values. A missing fact renders a visible `[PLACEHOLDER]`. Turkish words inside upper-cased labels on the English page get `lang="tr"` (İ/ı casing).
- Images: originals in `src/assets/` (never beside content files), ≤ 2000px, EXIF stripped, rendered with `astro:assets` `<Image>` (WebP, `widths` + `sizes`). Only above-the-fold images are `loading="eager"` (the hero; the gallery page's first row).
- Interactive pieces are small `<script>` blocks in their component, no framework; logic they need lives in `src/lib/` and is unit-tested.
- Files: components `PascalCase.astro`, modules `camelCase.ts`, tests beside the module as `*.test.ts`, e2e in `tests/e2e/`.

## Working rules

- Models: the main session codes on Opus 5.5 (`.claude/settings.json`). Review runs on Fable 5.2: the `architect`, `code-reviewer` and `security` agents set `model: fable`. Always hand design review, code review and security review to those agents; do not review your own code inline and call it reviewed.
- One branch per change; `main` stays deployable.
- Plan before building anything non-trivial: `architect` reviews the design first.
- After code is written: `code-reviewer`, then `security` for anything touching auth, data, payments or secrets, then `test-writer`.
- After each task: `plan` updates `docs/status.md`.
- Never commit secrets. `.env` is ignored; `.env.example` lists the variable names with placeholders.
- Ask before anything hard to undo or outward-facing: deploys, pushes, database migrations on real data, emails or messages to clients.
- "Done" means verified: build passes, tests pass, and the change was seen working (screenshot or real request), not only written.
