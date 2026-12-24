# Designs

The designs for Gaia by the Sea are made in Claude Design. Keep this list current so anyone (and Claude) can find the right screen.

| Screen / flow | Claude Design link | Status | Notes |
|---|---|---|---|
| Home (1440 × 6300) | [Claude Design canvas](https://claude.ai/code/artifact/3a134c78-dd61-45ca-abf9-a997a021f815) | **built** (`src/pages/[lang]/index.astro`) | Version read 2026-11-27 (real photos, Şifne address, phone, Instagram). Older export kept in `export-2026-11-27/`. Remaining placeholder: [RATE] ([EMAIL] resolved 2026-12-23). Deliberate differences: (1) TR / EN switch and a skip link added to the header (spec / accessibility); (2) booking bar shows inline errors and, until Elektraweb is configured, the reservations phone; (3) check-in and check-out are two rows ("Check-in · from 3pm", "Check-out · by noon") instead of one; (4) the rate line is aegean, not ember, because ember fails contrast on the thermal background (tokens.json); (5) breakfast amenity reads "served until 11.30am" (time comes from hotel facts); (6) "View garden/sea-view suites" go to the booking bar and "Reserve a table" to the footer contacts until suite pages and table booking exist; (7) "Open in maps" opens Google Maps search for the address in a new tab; (8) a Currency select (TL / EUR / USD) beside Guests in the booking bar, same input style, hotel requirement 2026-12-23 |
| Design tokens | `export-2026-11-27/ds/gaia/tokens.json` | draft | Colours, type (Cormorant Garamond + Jost), spacing, radius, each with usage rules. |
| Gallery (section + page) | — (built from the design system, owner 2026-12-24) | **built** (`src/components/Gallery.astro`, `src/components/pages/GalleryPage.astro`) | No canvas. Home section after Finding us, six photos at 4:5, same head pattern as The sea; page grid 3/2 columns at 2:3; full-screen viewer is a native `<dialog>` with round outline buttons (arch radius) on an ink scrim (`--scrim`); Gallery added to the main nav between The sea and Finding us. Decision: `docs/decisions/2026-12-24-gallery-from-design-system.md`. |
| Booking flow | — | missing | Depends on the booking-engine decision. |
| Contact form | — | built from tokens (`/tr/iletisim/`, `/en/contact/`) | No design existed; composed from the home page's tokens and classes. |
| Privacy notice | — | built from tokens (`/tr/gizlilik/`, `/en/privacy/`) | Long-form text page, no design; `.prose` styles in `PrivacyPage.astro`. |

To view the export: `cd docs/design/export-2026-11-27 && python3 -m http.server`, then open `Main.dc.html`.

Rules:
- Build from the approved version only; note the date it was approved.
- Exported assets (images, icons, fonts) go in this folder or the app's asset folder, not elsewhere.
- When the build differs from the design on purpose, write why in the Notes column.
