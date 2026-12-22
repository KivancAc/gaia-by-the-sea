# Contact form spam protection: Cloudflare Turnstile, loaded on first interaction
Date: 2026-12-06
Context: CLAUDE.md requires Turnstile on the contact form and also says "no third-party requests before consent". Turnstile is a request to Cloudflare (challenges.cloudflare.com). Without it, only the honeypot, minimum fill time and a WAF rate limit stop spam.
Decision: Turnstile loads only on the contact page and only when the visitor first focuses or taps the form, so viewing the page sends nothing to Cloudflare. A line beside the form says it is protected by Cloudflare Turnstile, with the privacy link. It is treated as security processing outside `lib/consent.ts`. Owner approved the exception to the privacy rule on 2026-12-06; the legal basis is for the hotel's counsel (brain follow-up kvkk-counsel-review) and Turnstile is named in the privacy notice (Task 1.4).
Alternatives:
- Load Turnstile on page view: simpler, but sends a request to Cloudflare from every visit to the page. Rejected.
- No Turnstile: keeps the rule as written but leaves the hotel's inbox open to spam. Rejected by the owner.
- Pre-clearance mode: sets a `cf_clearance` cookie. Not used.
Consequences:
- The contact pages carry a wider CSP (`script-src` and `frame-src` add `https://challenges.cloudflare.com`), in `public/_headers`, guarded by a unit test.
- Production builds need `PUBLIC_TURNSTILE_SITE_KEY` at build time and `TURNSTILE_SECRET_KEY` on the Worker; without the secret the form fails closed with the phone number.
