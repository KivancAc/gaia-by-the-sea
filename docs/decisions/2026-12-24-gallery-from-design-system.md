# Gallery built from the design system, as a CMS-shaped content collection
Date: 2026-12-24
Context: Spec feature 5 wants a gallery viewable full-screen with swipe and keyboard; the hotel (2026-12-23) wants a short home-page section plus a full page; the photos arrived 2026-12-24 (80 portrait frames from a 2024 shoot). No Claude Design canvas exists for it, and the staff CMS (docs/decisions/2026-12-24-cms-sveltia-git-based.md) is decided but not built.
Decision: The owner chose (2026-12-24) to build it simply from the existing tokens and patterns rather than wait for a design. Architect review the same day, approved with changes:
- Data is a content collection `gallery`, one JSON per photo in `src/content/gallery/`, photos in `src/assets/gallery/` (≤ 2000px, EXIF stripped), schema with `image()`, alt per language required, caption optional, `order`, `showOnHome`. Staff text rejects `{ } <`. Rules a legitimate staff edit could break (unique order, exactly six home photos) are not tests: `sortGallery()` tolerates duplicates and `homeSelection()` caps at six with a fallback.
- One transform set shared by both pages, WebP only, widths 400/800/1200, `src` fallback 800×1200: no AVIF, because Workers Builds has no image cache and every future CMS save rebuilds.
- Home section after Finding us, six photos cropped 4:5, each a link to the page; no viewer on the home page. Gallery joins the main navigation.
- The page's viewer is one native `<dialog>` with one `<img>`, previous/next/close buttons, arrow keys, pointer swipe, Escape, focus returned to the thumbnail. Thumbnails are real links to the 1200px image, so without JavaScript a photo still opens. Pure logic (`wrap`, `swipeDirection`, `sortGallery`, `homeSelection`) is unit-tested in `src/lib/`.
- First selection: 24 frames without people, so publication does not wait on model releases; lifestyle frames can be added as JSON entries later.
Alternatives rejected: a Claude Design pass first (owner's call: not worth the wait for a grid); a TypeScript module instead of a collection (would need a second migration for the CMS); `<Picture>` with AVIF (doubles build work on every CMS save); grid-only without a viewer (spec requires full-screen viewing); a carousel library (no framework rule, no need).
Consequences:
- `CLAUDE.md` copy and image rules amended (per-photo text in the entry; eager loading for above-the-fold images; originals never beside content files); architecture tree updated.
- The old site's `/galeri/` should redirect to `/tr/galeri/` at cut-over (status Known issue #17).
- The photographer's web licence and, before any people frames are added, model releases are a publication gate (Task 1.6).
- The JSON shape is the first CMS-shaped collection; Sveltia's `media_folder`/`public_folder` form for it is verified in the CMS spike (2.1a).
