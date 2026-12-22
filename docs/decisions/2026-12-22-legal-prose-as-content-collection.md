# Long-form legal prose lives in Markdown (Astro content collection), not in i18n strings
Date: 2026-12-22
Context: The privacy notice (KVKK aydınlatma metni / GDPR notice) is ~40 paragraphs per language with inline links (contact page, e-mail, the engine's own notice). `src/i18n/en.ts` / `tr.ts` hold UI strings typed as one `Strings` shape; a `sections[]` array there cannot carry links or emphasis and forces TR and EN into identical paragraph counts, although a KVKK text and a GDPR text are legitimately different. The hotel's counsel also needs one readable file per language.
Decision: `src/content/privacy/tr.md` and `en.md`, loaded by a content collection (`src/content.config.ts`, glob loader, frontmatter `title`, `description`, `lead`). `PrivacyPage.astro` renders the Markdown and shows the business facts (legal entity, controller address, e-mail, phone, "last updated") from `data/hotel.ts` itself. Rules kept in a new form: parity is checked on the `##` heading outline and frontmatter keys; a test fails if a hotel fact is retyped into the Markdown; `[UPPER-CASE]` placeholders are allowed only while `hotel.privacyNoticeDate` is null.
Alternatives:
- Paragraph arrays in `en.ts`/`tr.ts`: no links without inventing a mini-markup; forced key parity. Rejected.
- A headless CMS: still Open in the spec; one legal page does not justify it.
Consequences:
- CLAUDE.md Code style "Copy" and the Architecture tree amended (UI strings in i18n, prose in `src/content/`).
- Future long-form pages (spa, evening, articles) follow the same pattern; the "move to content collections when pages multiply" note in CLAUDE.md now has a first collection to extend.
