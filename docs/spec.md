# Gaia by the Sea — Spec

The source of truth for what the product must do. Agents check code against this file, so write rules concretely ("orders below 2,000 lbs are rejected"), not as goals ("handle orders well").

Drafted 2026-11-27 from the kickoff conversation and the Claude Design export in `docs/design/export-2026-11-27/`. Items marked **Open** are not decided yet; do not build them on a guess.

## Problem and users

Gaia by the Sea is a boutique hotel near Alaçatı (Ardıç, Çeşme, İzmir) on the Aegean coast: eleven suites, adults only, with the Ritüel restaurant and a private wharf. The website is the hotel's public face and a direct booking channel.

Users:
1. **Guests from Türkiye**, reading in Turkish: they want to see the suites, check availability, book, reserve a table, or ask a question.
2. **International guests**, reading in English: same goals.
3. **Hotel staff**: they receive bookings and contact-form messages.

- Today the hotel uses **Elektraweb** as PMS / channel manager, sells on Booking.com and other OTAs, and takes bookings by phone, e-mail and WhatsApp (hotel, 2026-12-05).
- Existing assets: the design, and the domain www.gaiabythesea.com (hotel, 2026-12-23; registrar and DNS access still to be clarified). The group site www.hotelsgaia.com is not used.

## Core features

1. **Home page** built from the design (`docs/design/export-2026-11-27/Main.dc.html`). Sections, in order: header (logo, nav: Suites · Dining · The sea · Gallery · Finding us · Contact, "Check availability" button) → hero with booking bar → introduction (Small · Quiet · Together) → Suites (Garden suites, Sea-view suites, amenities) → Dining (Ritüel, opening hours, "Reserve a table") → The sea (wharf) → Finding us (address, travel times, check-in/out, parking, map) → closing call to action → footer (reservations phone/e-mail, address, Instagram, legal entity, privacy link).
2. **Bilingual: Turkish and English.**
   - On a visitor's first visit, the site picks the language from the visitor's location: Turkish when the visitor is in Türkiye, English everywhere else.
   - A visible language switcher (TR / EN) is on every page. Once a visitor chooses a language, the site uses that choice on later visits and does not override it by location.
   - Every page exists in both languages at its own URL, with translated slugs (`/tr/suitler`, `/en/suites`), so search engines index both. A language URL always shows that language, whatever the visitor's location.
   - **Open:** Fallback when the location can't be determined (proposed: English).
   - **Open:** Who writes the Turkish copy (the design is in English only).
3. **Booking.** The visitor enters arrival date, departure date, number of guests (one or two adults) and, optionally, a currency in the booking bar, then is handed to the hotel's **Elektraweb online-reservation engine**, which shows availability and price, takes the booking and takes payment (decision: `docs/decisions/2026-11-27-booking-via-elektraweb.md`).
   - The site stores no availability, rates or bookings.
   - The hand-off passes arrival date, departure date, adults, the page language and the currency, as far as the engine's URL accepts them. The site validates the dates (business rule 9) before handing off.
   - Engine: `https://gaiabythesea.rezervasyonal.com/` (Turkish) and `/en/` (English). The hand-off is a redirect, never an iframe. It sends `checkin`, `checkout` (YYYY-MM-DD), `adult`, `language` and `currency` (hotel, 2026-12-05; parameters from the engine's published deep-link template, verified by a real click-through).
   - Payment is **full payment online** at booking, taken by the Elektraweb engine. Card data never reaches our site (hotel, 2026-12-05).
   - Bookings from the site appear in Elektraweb under the separate agency "online rezervasyon", so the hotel can tell them apart.
   - Currency (hotel 2026-12-23, owner 2026-12-24; `docs/decisions/2026-12-24-currency-switch-no-persistence.md`): the hand-off always sends `currency`. Default TRY (the hotel's "TL") from `/tr/`, EUR from `/en/`; the visitor may pick TRY, EUR or USD in a select in the booking bar. GBP is accepted by the engine but not offered. The choice is not stored (no cookie, no web storage, no URL state); it applies only to the hand-off made from that form, and switching language resets it to that language's default. Without JavaScript the link opens the engine in the page's language with that language's default currency. The site itself shows no prices in any currency (the "from" rate is a separate open item: the engine publishes no price feed, checked 2026-12-23; the owner is asking Elektraweb).
   - **Open:** Can the visitor pick a specific suite type (Garden / Sea-view) before the hand-off?
4. **Contact form**, on its own page: `/tr/iletisim/` and `/en/contact/`, linked from the header and footer (owner, 2026-12-05). The visitor sends name, e-mail, phone (optional) and a message. The hotel receives it by e-mail; the visitor sees a confirmation on screen. Invalid or missing required fields show a written error next to the field.
   - The visitor does not receive an e-mail copy (so the form can't be used to spam third parties); the on-screen confirmation is the receipt.
   - Messages go to bythesea@hotelsgaia.com and are answered by the reservations team (hotel, 2026-12-23). **Open:** which e-mail provider sends them; until it is set and the privacy notice is approved, the form shows the phone number instead of sending.
   - A failed send is not recorded anywhere (owner, 2026-12-24: "as on the existing site", a WordPress form with no error record visible to the hotel). Workers logging stays off and the privacy notice's no-log sentence stands; the visitor sees the error with the reservation phone and e-mail.
   - Spam protection: honeypot, minimum fill time of 3 seconds, Cloudflare Turnstile (loaded on first interaction with the form) and a rate limit.
5. **Gallery.** Photos of the suites, garden, restaurant, wharf and surroundings, viewable full-screen and navigable by swipe on phones and by keyboard and mouse on desktop.
   - Both a short gallery section on the home page and a full gallery page (hotel, 2026-12-23). Built from the existing design system, no separate canvas (owner, 2026-12-24; `docs/decisions/2026-12-24-gallery-from-design-system.md`).
   - Home section (after Finding us): the first six photos flagged for the home page, cropped 4:5, each linking to the gallery page, with a "See all photos" link. Gallery page (`/tr/galeri/`, `/en/gallery/`, in the main navigation): every photo in a 3-column grid (2 on phones) at 2:3; a photo opens full-screen in a viewer with previous/next buttons, arrow keys, swipe and Escape; focus returns to the photo on close. Without JavaScript each thumbnail is a plain link to the 1200px image.
   - Data: one JSON file per photo in `src/content/gallery/` (image, alt text per language, optional caption per language, order, show-on-home flag), validated at build; photos in `src/assets/gallery/`, EXIF stripped, served as WebP only. Duplicate orders or a wrong number of home flags never fail the build (the future staff CMS edits these files).
   - Photo set: the hotel's 2024 shoot (80 frames, received 2026-12-24); the first selection is 24 frames without people. **Open:** the photographer's web licence and model releases (needed before publication, not before build); restaurant, food and wide exterior photos are missing from the set.
6. **Table reservation at Ritüel.** The design has a "Reserve a table" button.
   - A plain link to the restaurant's WhatsApp line, +90 531 981 35 53 (hotel, 2026-12-23); nothing loads until the visitor clicks.
7. **Map and directions.** "Open in maps" opens the hotel's location in the visitor's maps app.

## Business rules

Facts shown on the site, taken from the design. They must be correct in both languages.
1. The hotel has exactly 11 suites, in two types: Garden suites and Sea-view suites.
2. Adults only. The booking form offers one or two adults and no child option.
3. Dogs and cats stay free in every suite.
4. Breakfast is included in the room rate and served 08.30–11.30.
5. Ritüel hours: lunch 12.00–17.00, dinner 19.00–23.00.
6. Check-in from 15.00; check-out by 12.00.
7. Parking is free with valet; EV charging is available.
8. Address: 5495 Sokak No. 26, Şifne, 35930 Çeşme, İzmir, Türkiye (updated from the design, 2026-11-27).
9. A booking's departure date must be after its arrival date; the arrival date cannot be in the past.
10. Phones (hotel, 2026-12-23): reservation line +90 542 391 10 77, hotel landline +90 232 729 77 77; both are shown with a label, the reservation line in booking and contact fallbacks, the landline as the official number in JSON-LD and the privacy notice. Reservations e-mail: bythesea@hotelsgaia.com. Instagram: @gaia_hotels. The hotel is one of three Gaia Hotels in Çeşme, with Gaia Alaçatı and Gaia Bazaar. The design's `+90 533 429 29 55` is not used.

- **Open:** Room rate ("From [RATE] a night" in the design): the hotel wants it fed from Elektraweb (seasonal), which has no public price feed; decide manual entry vs dropping the line. Minimum stay, seasonal opening dates, cancellation policy still open.
- **Open:** Maximum booking window (how far ahead visitors can book).
- Legal entity: YİSEM TURİZM VE TİCARET ANONİM ŞİRKETİ (hotel, 2026-12-05).

## Roles and permissions

1. **Visitor:** reads the site, checks availability, books, sends the contact form, reserves a table.
2. **Hotel staff:** receive bookings and messages.

- Hotel's answer (2026-12-23): staff should be able to make basic content updates themselves through an admin panel; technical changes stay with the developers. Owner (2026-12-24): start before launch. Proposed: a Git-based CMS (Sveltia) at `/admin/` behind Cloudflare Access, staff content as schema-validated JSON in the repo (`docs/decisions/2026-12-24-cms-sveltia-git-based.md`, status Proposed). **Open:** the owner's answers listed in that file (GitHub organisation, editors, publish model, editable list).

## Sensitive data

- Guest names, e-mail addresses, phone numbers, stay dates and message content are personal data under **KVKK** (Türkiye) and **GDPR** (EU visitors). Only hotel staff may see them. They must never appear in logs, analytics or client-side code.
- Payment card data must never touch our servers. Online payment happens on the Elektraweb engine, not on our site.
- The site needs a privacy notice (KVKK aydınlatma metni) in both languages, and a cookie consent banner shown before any non-essential cookies or analytics load. The notice lives at `/tr/gizlilik/` and `/en/privacy/` (`src/content/privacy/`), linked from the footer and the contact form; its text is Claude's draft until the hotel's counsel approves it, which sets `hotel.privacyNoticeDate` and lets the contact form send.
- MERSİS 0981 1472 5980 0001 (hotel, 2026-12-23).
- **Open (counsel):** the data controller's registered address; the KVKK contact e-mail; retention period for contact messages; the transfer-abroad basis (KVKK art. 9) and GDPR transfer mechanism; whether Elektraweb acts as processor or separate controller; the legal bases proposed in the notice.
- Visitor location is used only to choose the language. It is not stored beyond the language choice.
- **Open:** Analytics tool, if any.

## Scale and constraints

- Low traffic: a boutique hotel site, at most thousands of visits a month, with seasonal peaks.
- Mobile-first: most hotel visitors browse on phones. Every page must work from 360px to 1440px wide (the design is drawn at 1440px).
- Fast and well indexed in both languages (SEO), because direct bookings depend on search.
- Accessibility follows the design tokens (contrast ratios in `docs/design/export-2026-11-27/ds/gaia/tokens.json`): keyboard navigation, visible focus rings, 44px minimum tap targets.
- Deadline: none. Budget: none stated.
- Hosting: Cloudflare Pages, free plan (owner, 2026-11-27).
- Domain: www.gaiabythesea.com (hotel, 2026-12-23); canonical host `www`, apex redirects to it.

## Out of scope (for now)

- Languages other than Turkish and English.
- Guest accounts or log-in.
- Native mobile apps.
- Spa, evening and full restaurant pages (the design system mentions them; no designs exist yet).
