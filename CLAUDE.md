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
- **Hosting: Cloudflare Pages** (`@astrojs/cloudflare`), free plan: static pages on the CDN, the two on-demand routes as Workers. Country from the `CF-IPCountry` header. Rate limiting via a Cloudflare WAF rule.
- **No database.** Content (suites, dining, texts in TR and EN) lives in the repo as Astro content collections. A CMS is **Open** (spec: Roles and permissions).
- **Booking and payment: the hotel's Elektraweb online-reservation engine** (`docs/decisions/2026-11-27-booking-via-elektraweb.md`). The site only hands off to it.
- **E-mail for the contact form:** a transactional provider with an EU region, **Open** (chosen when the form is built). Spam protection: Cloudflare Turnstile.
- **Tests:** Vitest (unit), Playwright (end-to-end, 360px and 1440px).
- Fonts and tokens from `docs/design/export-2026-11-27/ds/gaia/` (Cormorant Garamond + Jost, self-hosted with latin-ext subsets for ğ ş ı İ; never loaded from Google Fonts).
- No React: interactive pieces (booking bar, gallery, form, switcher) are plain scripts or web components.

## Commands

```bash
# TODO — fill in once the project is scaffolded
# dev:    ...
# build:  ...
# test:   ...
# lint:   ...
```

## Architecture

**Reviewed by `architect` 2026-11-27: approved with changes (applied below).**

```
src/
  pages/index.ts        "/" — the only on-demand page: picks /tr/ or /en/ (no middleware.ts)
  pages/[lang]/...      one route tree, pre-rendered for lang = tr | en
  pages/404.astro       one bilingual 404
  pages/api/contact.ts  the only server endpoint (contact form → e-mail)
  content/              page copy, suites and dining entries per language (content collections)
  data/hotel.ts         non-localised business facts: suite count, hours, address, check-in/out, phone
  i18n/                 UI chrome strings tr.ts / en.ts, routes.ts (slug map), pickLanguage(), hreflang helpers
  components/           UI from the design; no business logic
  lib/booking.ts        buildBookingUrl() over one config object; date validation (spec rule 9)
  lib/contact.ts        validates and sends the contact form
  lib/consent.ts        the only gate for any non-essential script (none exist yet)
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
- A build check fails if a content entry exists in one language only, or if `tr.ts` and `en.ts` keys differ. Business facts come from `data/hotel.ts`, never retyped in copy.

**Booking hand-off**
- Components never build Elektraweb URLs; they call `buildBookingUrl({arrival, departure, adults, lang})`. Base URL, parameter names, date format, language codes and hotel id live in one config object, so Elektraweb's answers change config only.
- Runs in the browser; holds no secrets. "Arrival not in the past" uses the Europe/Istanbul date.
- Redirect (same tab, or new tab if Elektraweb requires), not an iframe, unless Elektraweb confirms embedding works on iOS Safari and with 3-D Secure. Without JS, a plain link to the engine's landing page in the page's language.
- No tracking parameters or cross-domain analytics until consent and analytics are decided.

**Contact form**
- POST only, Origin check, body-size limit, server-side validation with length caps.
- Honeypot field + minimum fill time + Turnstile verified on the server + a Cloudflare WAF rate-limit rule on `/api/contact`.
- Recipient comes from an env var. User input never goes raw into mail headers; the visitor's validated e-mail goes only in Reply-To.
- Provider call has a timeout and one retry. On failure the visitor sees an error with the hotel's phone and e-mail. The body is never logged.

**Privacy (KVKK / GDPR)**
- No third-party requests before consent: self-hosted fonts, map as a static image + "Open in maps" link (no Google Maps embed), Instagram as a link only.
- The only cookie is the strictly necessary `lang` cookie, so no consent banner until a non-essential script exists; any such script goes through `lib/consent.ts`.
- The form links the privacy notice; no pre-ticked boxes; no marketing use. The e-mail provider's log retention is set to the shortest available.
- Cloudflare and the e-mail provider are processors abroad (Cloudflare Workers run on its global network, not pinned to one region): they are named in the aydınlatma metni and the transfer basis is confirmed by the hotel's legal counsel.

**Headers and performance**
- Security headers in host config: CSP, `frame-ancestors 'none'`, HSTS, Referrer-Policy.
- Astro image pipeline (AVIF/WebP, `srcset`); source photos at most ~2500px; hero image and two font files preloaded, `font-display: swap`.
- Hotel / LodgingBusiness JSON-LD and Open Graph tags per language.

## Code style

TODO: formatter/linter settings, naming, strict typing rules.

## Working rules

- Models: the main session codes on Opus 5.5 (`.claude/settings.json`). Review runs on Fable 5.2: the `architect`, `code-reviewer` and `security` agents set `model: fable`. Always hand design review, code review and security review to those agents; do not review your own code inline and call it reviewed.
- One branch per change; `main` stays deployable.
- Plan before building anything non-trivial: `architect` reviews the design first.
- After code is written: `code-reviewer`, then `security` for anything touching auth, data, payments or secrets, then `test-writer`.
- After each task: `plan` updates `docs/status.md`.
- Never commit secrets. `.env` is ignored; `.env.example` lists the variable names with placeholders.
- Ask before anything hard to undo or outward-facing: deploys, pushes, database migrations on real data, emails or messages to clients.
- "Done" means verified: build passes, tests pass, and the change was seen working (screenshot or real request), not only written.
