# Gaia by the Sea — Project status

**Created:** 2026-11-27
**Current stage:** Stage 1 — Build

Maintained by the `plan` agent. Task format:

```markdown
### Task N.N — Name
| Field | Value |
|---|---|
| **Status** | pending / in_progress / completed / blocked |
| **Started** | |
| **Completed** | |
| **Files** | |
| **Decisions** | |
| **Agent validations** | |
| **Notes** | |
```

---

## Stage 0 — Definition — COMPLETED 2026-11-27 (with exception: spec Open items)

**Gate:** `docs/spec.md` and the Stack / Architecture sections of `CLAUDE.md` are filled in and reviewed by `architect`.

**Summary:** Spec drafted, designs linked, stack chosen (Astro on Cloudflare Workers static assets, Elektraweb booking hand-off) and the project scaffolded.
Closed with one exception: Task 0.1 stays `in_progress` as an ongoing task until the spec's remaining Open items are resolved. None of them block Stage 1. **Next stage:** Stage 1 — Build.

### Task 0.1 — Write the spec
| Field | Value |
|---|---|
| **Status** | in_progress (ongoing) |
| **Started** | 2026-11-27 |
| **Files** | `docs/spec.md` |
| **Notes** | Draft done from the kickoff conversation and the design export. 2026-11-27: booking, payment, hosting, URL slugs and contact-form copy resolved (see Task 0.3). 2026-12-05: Elektraweb engine URL / parameters / embed and deposit vs. full payment resolved (full payment; see Task 1.2). Still **Open** in the spec: domain, CMS, gallery, table reservation, rates, placeholders, Turkish copy author, contact recipient e-mail, contact e-mail provider. Kept open as an ongoing task while Stage 1 runs; items are resolved as the owner answers them. |

### Task 0.2 — Link the designs
| Field | Value |
|---|---|
| **Status** | completed |
| **Started** | 2026-11-27 |
| **Completed** | 2026-11-27 |
| **Files** | `docs/design/README.md`, `docs/design/export-2026-11-27/` |
| **Notes** | `docs/design/README.md` links the Claude Design canvas (https://claude.ai/code/artifact/3a134c78-dd61-45ca-abf9-a997a021f815), lists the screens and records the deliberate differences between the build and the design. |

### Task 0.3 — Choose the stack and architecture
| Field | Value |
|---|---|
| **Status** | completed |
| **Started** | 2026-11-27 |
| **Completed** | 2026-11-27 |
| **Files** | Modified: `CLAUDE.md` (Stack, Architecture), `docs/spec.md`. Created: `docs/decisions/2026-11-27-booking-via-elektraweb.md`, `docs/decisions/2026-11-27-astro-on-cloudflare-pages.md`. Branch `stage0/stack-and-booking`. |
| **Decisions** | (1) Booking and payment run on the hotel's existing Elektraweb engine via a redirect hand-off; the site builds no booking engine and handles no card data (see `docs/decisions/2026-11-27-booking-via-elektraweb.md`). (2) Astro static site on the Cloudflare Pages free plan (see `docs/decisions/2026-11-27-astro-on-cloudflare-pages.md`). (3) Translated URL slugs per language. (4) Contact form sends no e-mail copy to the visitor. |
| **Agent validations** | architect (Fable): approve with changes; all required changes applied to `CLAUDE.md`: on-demand `/` route instead of middleware for language pick, SEO/URL rules, cookie rules, redirect-first config-driven booking hand-off, contact-form abuse controls, KVKK items. |
| **Notes** | Booking hand-off is config-driven so the Elektraweb URL/parameters can be filled in later without code changes; engine details are still unknown (Known issue #1). |

### Task 0.4 — Scaffold the project
| Field | Value |
|---|---|
| **Status** | completed |
| **Started** | 2026-11-27 |
| **Completed** | 2026-11-27 |
| **Files** | Created: `package.json`, `astro.config.mjs`, `tsconfig.json`, `wrangler.jsonc`, `public/_headers`, Vitest and Playwright configs. Modified: `CLAUDE.md` (Commands, Code style). |
| **Decisions** | Astro 7 + `@astrojs/cloudflare`, which deploys to Cloudflare **Workers with static assets** (Cloudflare's successor to Pages; same free plan and architecture). Recorded as an update in `docs/decisions/2026-11-27-astro-on-cloudflare-pages.md`. TypeScript `strictest`, Vitest for unit tests, Playwright for e2e. |
| **Agent validations** | Covered by the Task 1.1 reviews (scaffold and home page reviewed together): code-reviewer and security (Fable). No separate scaffold review was done. |
| **Notes** | `wrangler.jsonc`: logging off, no workers.dev and no preview URLs (security finding, see Task 1.1). |

---

## Stage 1 — Build — IN PROGRESS (started 2026-11-27)

**Gate (proposed, owner to confirm):** all Stage 1 pages built in TR + EN from the design, reviewed by code-reviewer / security / test-writer, build and tests pass, and the site seen working on the deployed Cloudflare Worker.

Branches: `stage0/stack-and-booking`, `feat/home-page` and `feat/booking-handoff` merged into local `main` on 2026-12-05 (owner approved the merge). `feat/contact-form` (Task 1.3) merged into local `main` on 2026-12-22 (owner approved; merge commit `279dce6`). `feat/privacy-page` (Task 1.4) branched from `main`, commits `fb1cf55` (page) and `c36957f` (review fixes), not merged. `main` not pushed. Nothing pushed or deployed.

### Task 1.1 — Home page (TR + EN) from the design
| Field | Value |
|---|---|
| **Status** | completed |
| **Started** | 2026-11-27 |
| **Completed** | 2026-11-27 |
| **Files** | Created: `src/**` — components, layouts, `src/pages/[lang]/index.astro`, `src/pages/index.ts` (on-demand language-pick route), `src/pages/404.astro`, `src/data/hotel.ts`, `src/i18n/*`, `src/lib/booking.ts`, `src/lib/securityHeaders.ts`, `src/styles/*`; `tests/e2e/home.spec.ts`. Commit `9f04bf6` on `feat/home-page`. |
| **Decisions** | Security hardening from review: `INDEXABLE` flag controls indexing; Worker sets security headers (`src/lib/securityHeaders.ts`); JSON-LD output is escaped; no-JS booking works without putting data in the URL; booking hand-off accepts https targets only; CSP extended as needed. |
| **Agent validations** | code-reviewer (Fable): 0 critical, 9 important, 11 minor — all important and nearly all minor fixed. security (Fable): 0 critical/high, 2 medium, 6 low — all fixed (`wrangler.jsonc` logging off + no workers.dev/preview URLs, `INDEXABLE` flag, `.dev.vars` ignored, Worker security headers, JSON-LD escaping, no-JS booking without URL data, https-only hand-off, CSP additions). test-writer: added 29 unit + 32 e2e tests (`src/lib/booking.test.ts`, `src/i18n/index.test.ts`, `src/i18n/format.test.ts`, new `tests/e2e/home-edges.spec.ts`); found 1 real bug, fixed: `fill()` in `src/i18n/format.ts` returned inherited Object properties for tokens like `{constructor}` (now uses `Object.hasOwn`). |
| **Notes** | Verified before test-writer: build clean; 21 unit + 42 e2e tests pass at 1440px and 360px; `/` redirects checked with real requests; CSP checked against the built output in Chromium; screenshots reviewed against the design. After test-writer: build clean, 57 unit + 106 e2e tests pass. Follow-ups: Turkish copy and placeholders need owner input (Known issues #2, #3); e2e runs against `astro dev` (Known issue #4); Safari cookie cap (Known issue #5). |

### Task 1.2 — Booking hand-off config
| Field | Value |
|---|---|
| **Status** | completed |
| **Started** | 2026-12-05 (was blocked from 2026-11-27 on Elektraweb details) |
| **Completed** | 2026-12-05 |
| **Files** | Modified: `src/lib/booking.ts` (per-language `baseUrl`, allowed-host check, `bookingLandingUrl`, returns `null` on malformed config), `src/lib/booking.test.ts`, `src/components/BookingBar.astro` (`<noscript>` link to the engine), `src/layouts/Base.astro` + `public/nojs.css` (hide the booking form without JS), `src/components/Footer.astro` + `src/data/hotel.ts` (legal entity), `src/i18n/en.ts` + `tr.ts` (`openEngine` string), `tests/e2e/home.spec.ts`, `tests/e2e/home-edges.spec.ts`, `docs/spec.md`, `docs/decisions/2026-11-27-booking-via-elektraweb.md`, `CLAUDE.md` (booking config description). Branch `feat/booking-handoff` (from `feat/home-page`), commit `3f53072`. Not merged, not pushed. |
| **Decisions** | Hotel's answers (2026-12-05), recorded in `docs/decisions/2026-11-27-booking-via-elektraweb.md` and `docs/spec.md`: (1) Engine at `https://gaiabythesea.rezervasyonal.com/` (TR) and `/en/` (EN), so `baseUrl` is per language. (2) Full online payment on the engine. (3) Site bookings show in Elektraweb under agency "online rezervasyon". (4) Engine opens as its own page (redirect, no iframe). (5) Parameters `checkin` / `checkout` (YYYY-MM-DD) / `adult` / `language`, taken from the engine's published deep-link template. (6) Hand-off only goes to an allow-listed host; a malformed config yields `null` and the site falls back to the engine landing page instead of building a bad URL. (7) Legal entity shown in the footer: YİSEM TURİZM VE TİCARET ANONİM ŞİRKETİ (from `hotel.ts`). |
| **Agent validations** | code-reviewer (Fable): 0 critical, 0 important, 5 minor — all fixed. security (Fable): 0 critical, 0 high, 1 medium, 5 low — fixed: host allow-list, malformed-config fallback; not code-fixable, carried forward: MEDIUM privacy-notice content (see Task 1.4), LOW keep `hotel.ts` and i18n public-only, LOW validate `privacyUrl` / e-mail if a CMS arrives. test-writer: not run separately; tests were added with the change. |
| **Notes** | Verified: build passes, 64 unit + 108 e2e tests pass; deep links checked by real click-through to the engine in TR and EN. Carried forward (security LOW): `src/data/hotel.ts` and `src/i18n/*` ship to the browser, so they must hold public data only; if a CMS is introduced, validate `privacyUrl` and e-mail values from it. Open with the hotel: which phone / e-mail to show (Known issue #6), currency per language (Known issue #7). |

### Task 1.3 — Contact form
| Field | Value |
|---|---|
| **Status** | completed (code) — launch blockers open: the form cannot send mail in production until Known issues #9–#12 are done and the privacy notice is approved by counsel (Task 1.4, #15) |
| **Started** | 2026-12-05 |
| **Completed** | 2026-12-06 (code); merged into local `main` 2026-12-22 (`279dce6`), not pushed |
| **Files** | Branch `feat/contact-form` (from `main`), commit `56f30e5`. Created: `src/lib/contact.ts` (shared validation, ASCII e-mail allow-list, invisible-character stripping, fixed subject), `src/lib/contactHandler.ts` (POST only / 405, own Origin check, urlencoded only, 64 KB cap, honeypot + 3 s minimum fill time, validation before Turnstile, siteverify with hostname check + 5 s timeout, mail timeout + one retry, fails closed with 503 and phone fallback, try/catch), `src/lib/turnstileClient.ts` (loads Turnstile on first interaction; 20 s / script-error fallback to phone), `src/pages/api/contact.ts` (dev: pass-through verifier + discard mailer; production mailer `null`, also gated on `hotel.privacyUrl` — gate changed to `hotel.privacyNoticeDate` in Task 1.4), `src/pages/[lang]/[slug].astro` (renders non-home routes from `src/i18n/routes.ts`), contact page `/tr/iletisim/` + `/en/contact/`, tests beside the modules and in `tests/e2e/`, `docs/decisions/2026-12-06-turnstile-on-interaction.md`. Modified: header nav ("Contact") and footer link, `src/i18n/*`, `src/i18n/routes.ts`, astro:env schema (`CONTACT_TO`, `TURNSTILE_SECRET_KEY`, `PUBLIC_TURNSTILE_SITE_KEY`; an `INDEXABLE` build requires the site key), `public/_headers` (contact-page CSP with `challenges.cloudflare.com` for script/frame), `src/lib/securityHeaders.ts` (deny-all CSP + CORP on Worker responses), `src/layouts/Base.astro` (JSON-LD `url` → home), `docs/spec.md` (features 1 and 4). |
| **Decisions** | (1) Contact is its own page, not a home-page section (owner, 2026-12-05). (2) Turnstile loads only on first interaction with the form, so no Cloudflare request happens before the visitor engages; owner approved this exception to the `CLAUDE.md` "no third-party requests before consent" rule on 2026-12-06 (`docs/decisions/2026-12-06-turnstile-on-interaction.md`). (3) The handler fails closed: with no mailer, no Turnstile secret or no privacy URL it returns 503 and the visitor sees the hotel's phone. (4) Validation runs before Turnstile so malformed posts never reach Cloudflare's siteverify. |
| **Agent validations** | architect (Fable): approved with changes, all applied. code-reviewer (Fable): 0 critical, 6 important, 10 minor. security (Fable): 0 critical, 0 high, 3 medium, 7 low. All fixed in code except the items carried below as launch blockers. test-writer: not run separately; tests written with the change. |
| **Notes** | Verified: build passes; 101 unit + 148 e2e tests pass. Real Turnstile checked on a production build under `astro preview` with Cloudflare test keys: no Cloudflare request before interaction, no CSP errors, API returns 503 at the `send` stage (no mailer) and the phone fallback is shown. **Launch blockers (also Known issues):** (a) e-mail provider not chosen, owner deferred (#9) — security requirements for wiring it are listed there, followed by a new security review; (b) `CONTACT_TO` recipient not supplied (#10); (c) Turnstile account + widget not set up (#11); (d) WAF rate-limit rule on `/api/contact` (#12, Task 1.6); (e) privacy notice must exist and name Cloudflare Turnstile; the mailer stays off until the notice is approved by counsel and `hotel.privacyNoticeDate` is set (page built in Task 1.4 on 2026-12-22; approval open, #15); (f) form failures are not monitored — owner decision (#13); (g) check that Workers static assets honours the `! Content-Security-Policy` detach in `public/_headers` (#4, Task 1.6). |

### Task 1.4 — Privacy notice (KVKK) page
| Field | Value |
|---|---|
| **Status** | completed (draft text) — counsel approval open: the page exists in TR and EN, but the text is Claude's draft and must be reviewed by the hotel's counsel before launch (Known issue #15) |
| **Started** | 2026-12-22 |
| **Completed** | 2026-12-22 (code; branch `feat/privacy-page`, commits `fb1cf55` page + `c36957f` review fixes; not merged, not pushed) |
| **Files** | Created: `src/content.config.ts`, `src/content/privacy/tr.md`, `src/content/privacy/en.md`, `src/content/privacy/placeholders.ts`, `src/content/privacy/privacy.test.ts`, `src/components/pages/PrivacyPage.astro`, `tests/e2e/privacy.spec.ts`, `docs/decisions/2026-12-22-legal-prose-as-content-collection.md`. Modified: `src/pages/[lang]/[slug].astro`, `src/data/hotel.ts` (new `privacyNoticeDate` ISO date, `null`; new `controller { address, mersis }`, `null`; `privacyUrl` removed), `src/pages/api/contact.ts` (mailer gate now `privacyNoticeDate`), `src/i18n/routes.ts`, `index.ts`, `en.ts`, `tr.ts`, `format.ts` (+ tests), `src/lib/turnstileClient.ts`, `src/components/Footer.astro`, `ContactForm.astro`, `LanguageSwitch.astro`, `tests/e2e/contact.spec.ts`, `CLAUDE.md` (copy rule + tree), `docs/spec.md`, `docs/design/README.md`. |
| **Decisions** | (1) Legal prose lives as a Markdown content collection (`src/content/privacy/{tr,en}.md`), not in the i18n string modules: one readable file per language for counsel, inline links, TR/EN parity checked by heading outline — architect's call, recorded in `docs/decisions/2026-12-22-legal-prose-as-content-collection.md`. (2) The controller block (legal entity, `controller.address`, `controller.mersis`, e-mail, phone) and "last updated" are rendered by `PrivacyPage.astro` from `data/hotel.ts`, never retyped in the prose. (3) `hotel.privacyUrl` removed; footer and contact form link `pathFor('privacy', lang)`. (4) Approval gate: the contact form's production mailer is on only when `hotel.privacyNoticeDate` is set; `astro build` refuses an `INDEXABLE` build while the date is `null`, and refuses any build if the date is set while a `[PLACEHOLDER]` remains (verified by a real refused build). (5) `privacy.test.ts` snapshots the open placeholders, checks TR/EN outline parity, no retyped hotel facts, links only to `routes.ts` paths, and that the cookie lifetime comes from the `langCookieMaxAgeSeconds` constant. (6) Turnstile now loads on touching a form field, not on any interaction anywhere in the form. |
| **Agent validations** | architect (Fable): approved with changes, all applied. code-reviewer (Fable): 0 critical, 3 important, 6 minor — all fixed. security (Fable): 0 critical, 0 high, 1 medium, 7 low — all fixed in code. test-writer: not run separately; tests written with the change. |
| **Notes** | Verified: build passes; 109 unit + 166 e2e tests pass; screenshots TR/EN at 1440px and 360px reviewed. Routes: `/tr/gizlilik/`, `/en/privacy/`. Resolves the `[PRIVACY LINK]` placeholder (Known issue #3; `[EMAIL]` and `[RATE]` remain). **Open for counsel — launch blockers for this task (Known issue #15):** (a) controller's registered address and MERSİS number (`hotel.controller`); (b) KVKK contact e-mail (`hotel.email`, see #6); (c) e-mail provider, its country and log retention (#9); (d) retention period for contact messages; (e) transfer-abroad basis (KVKK art. 9) and GDPR transfer mechanism for Cloudflare and the e-mail provider; (f) Elektraweb's role (processor vs. independent controller); (g) confirmation of the proposed legal bases (KVKK art. 5/2-c and 5/2-f; GDPR 6(1)(b) and 6(1)(f); Turnstile). When all are supplied and counsel approves, counsel's date goes into `hotel.privacyNoticeDate`, which lifts the build gate and turns on the contact mailer. The new routes must be added to the sitemap when one exists (Known issue #14). |

### Task 1.5 — Gallery
| Field | Value |
|---|---|
| **Status** | pending |
| **Notes** | Not designed yet; gallery is an Open item in the spec. Needs a design before building. |

### Task 1.6 — Deploy to Cloudflare
| Field | Value |
|---|---|
| **Status** | pending |
| **Notes** | Needs the owner's OK (outward-facing) and the domain (Open in spec; Known issue #8). After deploy, run e2e / CSP checks against the real Worker (Known issue #4). Deploy steps from Task 1.3: (1) set `PUBLIC_TURNSTILE_SITE_KEY` at build and `TURNSTILE_SECRET_KEY` on the Worker (`wrangler secret put`), widget hostnames restricted to the production host (#11); (2) set `CONTACT_TO` and the e-mail provider key as Worker secrets once chosen (#9, #10); (3) add the Cloudflare WAF rate-limit rule on POST `/api/contact/` and `/api/contact` and verify a burst returns 429 (#12); (4) confirm the contact page's `! Content-Security-Policy` detach in `public/_headers` is honoured by Workers static assets (#4); (5) keep Workers observability/logging off. From Task 1.4: (6) the Workers Builds command must be `npm run build`, not `astro build` alone — the unit tests (placeholder snapshot, TR/EN parity, approval gate) are part of the build gate; (7) keep Cloudflare zone features that set cookies or inject scripts **off** — Bot Fight Mode / Managed Challenge, Web Analytics, Rocket Loader, Email Obfuscation — and verify in DevTools on the deployed Worker that no cookie or script beyond the site's own appears; if any such feature is ever turned on, the privacy notice must be re-read and updated first. |

---

## Known issues

| # | Issue | Severity | Context |
|---|---|---|---|
| 2 | Turkish copy is a draft written by Claude | medium | Needs owner/hotel approval before launch. Raised 2026-11-27 (Task 1.1). |
| 3 | Placeholders still visible on the site: `[RATE]`, `[EMAIL]` | medium | Must be replaced before launch; `[EMAIL]` depends on #6. `[LEGAL ENTITY]` filled 2026-12-05 (Task 1.2). `[PRIVACY LINK]` resolved 2026-12-22 (Task 1.4): footer and contact form now link `pathFor('privacy', lang)`; `hotel.privacyUrl` no longer exists. The privacy notice itself still carries placeholders for the controller's address / MERSİS and the e-mail provider; those are tracked in #15 and the build refuses to ship them once `hotel.privacyNoticeDate` is set. Raised 2026-11-27 (Task 1.1). |
| 4 | e2e tests run against `astro dev`, not the built Worker | low | CSP was verified separately against the built output. Re-check on the deployed Worker (Task 1.6). Raised 2026-11-27 (Task 1.1). 2026-12-06 (Task 1.3): also confirm at deploy that Workers static assets honours the `! Content-Security-Policy` detach for the contact page in `public/_headers` (it worked under `astro preview`). |
| 5 | Safari caps JS-set cookies at 7 days | low | The visitor's manual language choice may be forgotten sooner in Safari. Raised 2026-11-27 (Task 1.1). |
| 6 | Which phone and e-mail to show on the site | medium | The booking engine shows +90 232 729 77 77 and bythesea@hotelsgaia.com; the design shows +90 533 429 29 55. Hotel to decide; feeds `src/data/hotel.ts` and the `[EMAIL]` placeholder (#3). Raised 2026-12-05 (Task 1.2). |
| 7 | Currency per language for the booking engine | low | Engine supports EUR / GBP / TRY / USD, default EUR; the site currently passes no currency. Hotel to decide whether TR visitors get TRY. Config-only change. Raised 2026-12-05 (Task 1.2). |
| 8 | Domain not decided | medium | The hotel already has www.hotelsgaia.com. Needed for `SITE_URL`, canonical host, trailing-slash policy and deploy (Task 1.6). Open in `docs/spec.md`. Raised 2026-12-05 (Task 1.2). |
| 9 | Contact e-mail provider not chosen (owner deferred) | high (launch blocker) | Production mailer is `null`; the form returns 503 with the phone fallback. Security requirements when wiring it: API key as an astro:env server secret via `wrangler secret put`; provider JSON API with structured fields only (never raw MIME); fixed From on a hotel-verified domain (SPF/DKIM/DMARC), visitor only in Reply-To, no copy to the visitor; text only; open/click tracking off; EU region and shortest log retention, named in the privacy notice (Task 1.4); mailer honours AbortSignal and never logs or throws provider bodies; idempotency key for the retry, no retry on 429; validate `CONTACT_TO` as a single address; keep observability off. Then a new security review. Raised 2026-12-06 (Task 1.3). 2026-12-22 (Task 1.4): the privacy notice has a placeholder for the provider's name, country and log retention; counsel also needs these for the transfer-abroad basis (#15). |
| 10 | Contact recipient `CONTACT_TO` not supplied | high (launch blocker) | Hotel to give the address; set as a Worker secret (Task 1.6). Open in `docs/spec.md`. Raised 2026-12-06 (Task 1.3). |
| 11 | Turnstile not set up | high (launch blocker) | Hotel needs a Cloudflare account and a Turnstile widget (site key + secret) with the hostname list restricted to the production host. `PUBLIC_TURNSTILE_SITE_KEY` at build, `TURNSTILE_SECRET_KEY` on the Worker (Task 1.6). Raised 2026-12-06 (Task 1.3). |
| 12 | WAF rate-limit rule on the contact endpoint | high (launch blocker) | Cloudflare WAF rate-limit rule on POST `/api/contact/` and `/api/contact`, verified with a burst returning 429. Done at Task 1.6. Raised 2026-12-06 (Task 1.3). |
| 13 | Contact-form failures are not monitored | low (owner decision) | No logging by design, so failed sends go unnoticed. Option: one console line with stage + status code only, no personal data (would need observability on). Owner to decide. Raised 2026-12-06 (Task 1.3). |
| 14 | No sitemap, although `CLAUDE.md` promises one with `hreflang` alternates | low | Pre-existing gap: `@astrojs/sitemap` is not installed and no sitemap is generated. When it is added, it must list both language trees with alternates, including the new `/tr/gizlilik/` and `/en/privacy/` routes and the contact pages, and respect the `INDEXABLE` flag. Raised 2026-12-22 (Task 1.4). |
| 15 | Privacy notice text is Claude's draft; counsel approval and facts outstanding | high (launch blocker) | The page exists (Task 1.4) but cannot ship until the hotel's counsel supplies and confirms: (a) controller's registered address and MERSİS (`hotel.controller`); (b) KVKK contact e-mail (`hotel.email`, #6); (c) e-mail provider, country and log retention (#9); (d) retention period for contact messages; (e) transfer-abroad basis (KVKK art. 9) and GDPR mechanism for Cloudflare and the e-mail provider; (f) Elektraweb's role (processor vs. controller); (g) the proposed legal bases (KVKK art. 5/2-c, 5/2-f; GDPR 6(1)(b), 6(1)(f); Turnstile). Counsel's approval date then goes into `hotel.privacyNoticeDate`; until it is set, `INDEXABLE` builds are refused and the contact mailer stays off. Raised 2026-12-22 (Task 1.4). |

---

## Progress summary

```
PROJECT STATUS: Gaia by the Sea
Overall: 70% (7/10 tasks)
Current stage: 1 — Build [IN PROGRESS] (4/6)
  In progress: 0.1 Write the spec (ongoing, Open items)
  Next: 1.5 Gallery (needs design), 1.6 Deploy
Blockers: none for building; launch blocked on #9–#12 (contact form) and #15 (privacy notice counsel approval)
Known issues: 14 (see docs/status.md)
```

Stage 0 closed 2026-11-27 with the exception that Task 0.1 stays open as an ongoing task. `stage0/stack-and-booking`, `feat/home-page` and `feat/booking-handoff` merged into local `main` 2026-12-05; `feat/contact-form` (Task 1.3) merged into local `main` 2026-12-22 (`279dce6`), both with owner approval. Task 1.4 on `feat/privacy-page` (commits `fb1cf55`, `c36957f`), not merged. Nothing pushed or deployed. Completed: 0.2, 0.3, 0.4, 1.1, 1.2, 1.3, 1.4 (1.3 and 1.4 counted as completed for code; their launch blockers are tracked as Known issues #9–#12 and #15).

## Changelog

| Date | Change |
|---|---|
| 2026-11-27 | Project created from the claude-project-template. |
| 2026-11-27 | Spec draft from kickoff conversation; Claude Design home-page export added to `docs/design/`. Next: stack and architecture. |
| 2026-11-27 | Task 0.3 completed (branch `stage0/stack-and-booking`): booking + payment via Elektraweb redirect hand-off, Astro static on Cloudflare Pages free plan, translated slugs, no visitor e-mail copy; architect approved with changes, all applied. Task 0.1 spec partly resolved. Known issue #1 added (Elektraweb engine details). Next: Task 0.4 scaffold. |
| 2026-11-27 | Tasks 0.2 and 0.4 completed (Astro 7 + `@astrojs/cloudflare` on Workers static assets, TS strictest, Vitest, Playwright). Stage 0 closed with 0.1 kept open as ongoing. Stage 1 — Build started; Task 1.1 home page (TR + EN) completed on `feat/home-page` (commit `9f04bf6`), code-reviewer and security findings fixed, test-writer running. Tasks 1.2–1.6 added (1.2 blocked). Known issues #2–#5 added. Not merged, pushed or deployed. |
| 2026-11-27 | Task 1.1: test-writer finished (+29 unit, +32 e2e tests; fixed `fill()` inherited-property bug in `src/i18n/format.ts` with `Object.hasOwn`); now 57 unit + 106 e2e tests pass, build clean. Stage 1 gate added as a proposal (owner to confirm). Task 0.4 validations confirmed as covered by the Task 1.1 reviews. |
| 2026-12-05 | Task 1.2 booking hand-off completed (branch `feat/booking-handoff`, commit `3f53072`; not merged or pushed): hotel's Elektraweb answers applied (per-language engine URL on `gaiabythesea.rezervasyonal.com`, `checkin`/`checkout`/`adult`/`language` deep link, full payment, redirect not iframe, legal entity in footer); host allow-list and malformed-config fallback; no-JS link to the engine. code-reviewer 0/0/5 minor (fixed), security 0/0/1 medium/5 low (code items fixed; privacy-notice content carried to Task 1.4). 64 unit + 108 e2e pass. Known issue #1 resolved and removed, #3 updated (legal entity filled); #6 phone/e-mail choice, #7 engine currency, #8 domain added. Task 0.1 notes updated; blocker cleared. |
| 2026-12-05 | Owner approved merging: `stage0/stack-and-booking`, `feat/home-page` and `feat/booking-handoff` merged into local `main` (not pushed). |
| 2026-12-06 | Task 1.3 contact form completed (code) on `feat/contact-form` (commit `56f30e5`; not merged or pushed): contact page `/tr/iletisim/` + `/en/contact/`, `[lang]/[slug].astro`, `src/lib/contact.ts`, `contactHandler.ts`, `turnstileClient.ts`, `/api/contact` (fails closed, phone fallback), astro:env schema, contact-page CSP, Worker deny-all CSP + CORP. Decision `docs/decisions/2026-12-06-turnstile-on-interaction.md` (owner approved the privacy exception). architect approved with changes (applied); code-reviewer 0/6/10, security 0/0/3/7 — fixed except carried items. 101 unit + 148 e2e pass; Turnstile verified with test keys on a production build. Known issues #9–#13 added (e-mail provider, `CONTACT_TO`, Turnstile setup, WAF rate limit, failure monitoring); #3 and #4 extended. Tasks 1.4 and 1.6 notes extended with the new requirements and deploy steps. |
| 2026-12-22 | Owner approved merging `feat/contact-form` into local `main` (`279dce6`; not pushed). Task 1.4 privacy notice completed (draft text) on `feat/privacy-page` (commits `fb1cf55`, `c36957f`; not merged or pushed): `/tr/gizlilik/` + `/en/privacy/` as a Markdown content collection (`src/content/privacy/`), `PrivacyPage.astro` renders the controller block and "last updated" from `hotel.ts`; new facts `hotel.privacyNoticeDate` and `hotel.controller` (both `null`), `hotel.privacyUrl` removed; approval gate in the build and the contact mailer; Turnstile loads on touching a field. Decision `docs/decisions/2026-12-22-legal-prose-as-content-collection.md`. architect approved with changes (applied); code-reviewer 0/3/6, security 0/0/1/7 — all fixed. 109 unit + 166 e2e pass. `[PRIVACY LINK]` resolved (#3 updated); #14 sitemap gap and #15 counsel approval (launch blocker) added; #9 and Task 1.3 notes updated; Task 1.6 deploy steps (6)–(7) added. Next: 1.5 Gallery (needs design), 1.6 Deploy. |
