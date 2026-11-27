# Designs

The designs for Gaia by the Sea are made in Claude Design. Keep this list current so anyone (and Claude) can find the right screen.

| Screen / flow | Claude Design link | Status | Notes |
|---|---|---|---|
| Home (1440 × 6300) | Export: `export-2026-11-27/Main.dc.html` (link: **Open**) | draft | Exported 2026-11-27. Contains placeholders: [PHOTO], [RATE], [MAP], [PHONE], [EMAIL], [LEGAL ENTITY], [PRIVACY LINK]. English only. |
| Design tokens | `export-2026-11-27/ds/gaia/tokens.json` | draft | Colours, type (Cormorant Garamond + Jost), spacing, radius, each with usage rules. |
| Gallery | — | missing | Required by the spec; not designed yet. |
| Booking flow | — | missing | Depends on the booking-engine decision. |
| Contact form | — | missing | |

To view the export: `cd docs/design/export-2026-11-27 && python3 -m http.server`, then open `Main.dc.html`.

Rules:
- Build from the approved version only; note the date it was approved.
- Exported assets (images, icons, fonts) go in this folder or the app's asset folder, not elsewhere.
- When the build differs from the design on purpose, write why in the Notes column.
