# Gaia by the Sea — Spec

The source of truth for what the product must do. Agents check code against this file, so write rules concretely ("orders below 2,000 lbs are rejected"), not as goals ("handle orders well").

Drafted 2026-11-27 from the kickoff conversation and the Claude Design export in `docs/design/export-2026-11-27/`. Items marked **Open** are not decided yet; do not build them on a guess.

## Problem and users

Gaia by the Sea is a boutique hotel near Alaçatı (Ardıç, Çeşme, İzmir) on the Aegean coast: eleven suites, adults only, with the Ritüel restaurant and a private wharf. The website is the hotel's public face and a direct booking channel.

Users:
1. **Guests from Türkiye**, reading in Turkish: they want to see the suites, check availability, book, reserve a table, or ask a question.
2. **International guests**, reading in English: same goals.
3. **Hotel staff**: they receive bookings and contact-form messages.

- **Open:** How the hotel takes bookings today (phone, e-mail, Booking.com or other OTAs, a channel manager or PMS).
- Existing assets: none apart from the design (no existing site; domain not stated).

## Core features

1. **Home page** built from the design (`docs/design/export-2026-11-27/Main.dc.html`). Sections, in order: header (logo, nav: Suites · Dining · The sea · Finding us, "Check availability" button) → hero with booking bar → introduction (Small · Quiet · Together) → Suites (Garden suites, Sea-view suites, amenities) → Dining (Ritüel, opening hours, "Reserve a table") → The sea (wharf) → Finding us (address, travel times, check-in/out, parking, map) → closing call to action → footer (reservations phone/e-mail, address, Instagram, legal entity, privacy link).
2. **Bilingual: Turkish and English.**
   - On a visitor's first visit, the site picks the language from the visitor's location: Turkish when the visitor is in Türkiye, English everywhere else.
   - A visible language switcher (TR / EN) is on every page. Once a visitor chooses a language, the site uses that choice on later visits and does not override it by location.
   - Every page exists in both languages at its own URL, so search engines index both. A language URL always shows that language, whatever the visitor's location.
   - **Open:** Fallback when the location can't be determined (proposed: English).
   - **Open:** Who writes the Turkish copy (the design is in English only).
3. **Booking.** The visitor enters arrival date, departure date and number of guests (one or two adults), sees availability and price, and books.
   - **Open:** Build our own booking engine, or embed or link a hotel booking engine / channel manager (so availability stays in sync with OTAs)? This choice drives most of the architecture.
   - **Open:** Online payment at booking (full, deposit, or card guarantee only), or pay at the hotel? Which payment provider?
   - **Open:** Can the visitor pick a specific suite type (Garden / Sea-view) in the booking flow?
4. **Contact form.** The visitor sends name, e-mail, phone (optional) and a message. The hotel receives it by e-mail; the visitor sees a confirmation on screen. Invalid or missing required fields show a written error next to the field.
   - **Open:** Which e-mail address receives messages; should the visitor also receive a copy?
5. **Gallery.** Photos of the suites, garden, restaurant, wharf and surroundings, viewable full-screen and navigable by swipe on phones and by keyboard and mouse on desktop.
   - **Open:** The design has no gallery section or page yet. Where does it go (own page, or a section on the home page), and who supplies the photos?
6. **Table reservation at Ritüel.** The design has a "Reserve a table" button.
   - **Open:** What does it do: a form sent by e-mail, a phone/WhatsApp link, or a third-party restaurant booking tool?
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
8. Address: 5495. Sokak No. 26, Ardıç, 35930 Çeşme, İzmir, Türkiye.
9. A booking's departure date must be after its arrival date; the arrival date cannot be in the past.

- **Open:** Room rates ("From [RATE] a night" in the design) and currency per language (TRY / EUR?), minimum stay, seasonal opening dates, cancellation policy.
- **Open:** Maximum booking window (how far ahead visitors can book).
- **Open:** Placeholders in the design still to be supplied: reservations phone and e-mail, Instagram link, legal entity, photos, map.

## Roles and permissions

1. **Visitor:** reads the site, checks availability, books, sends the contact form, reserves a table.
2. **Hotel staff:** receive bookings and messages.

- **Open:** Does the hotel need to edit content itself (texts, photos, prices) through an admin panel or CMS, or does the developer make changes?

## Sensitive data

- Guest names, e-mail addresses, phone numbers, stay dates and message content are personal data under **KVKK** (Türkiye) and **GDPR** (EU visitors). Only hotel staff may see them. They must never appear in logs, analytics or client-side code.
- Payment card data must never touch our servers. If online payment is chosen, a PCI-compliant provider handles the card.
- The site needs a privacy notice (KVKK aydınlatma metni) in both languages, and a cookie consent banner shown before any non-essential cookies or analytics load.
- Visitor location is used only to choose the language. It is not stored beyond the language choice.
- **Open:** Legal entity name for the footer and privacy notice; analytics tool, if any.

## Scale and constraints

- Low traffic: a boutique hotel site, at most thousands of visits a month, with seasonal peaks.
- Mobile-first: most hotel visitors browse on phones. Every page must work from 360px to 1440px wide (the design is drawn at 1440px).
- Fast and well indexed in both languages (SEO), because direct bookings depend on search.
- Accessibility follows the design tokens (contrast ratios in `docs/design/export-2026-11-27/ds/gaia/tokens.json`): keyboard navigation, visible focus rings, 44px minimum tap targets.
- Deadline: none. Budget: none stated.
- **Open:** Hosting preference and domain name.

## Out of scope (for now)

- Languages other than Turkish and English.
- Guest accounts or log-in.
- Native mobile apps.
- Spa, evening and full restaurant pages (the design system mentions them; no designs exist yet).
