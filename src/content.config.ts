import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Long-form legal / editorial prose lives in Markdown, one file per language
 * (docs/decisions/2026-12-22-legal-prose-as-content-collection.md). UI strings stay in src/i18n.
 * Business facts are never retyped in these files: the page renders them from data/hotel.ts
 * (src/content/privacy/privacy.test.ts enforces both).
 */
const privacy = defineCollection({
  loader: glob({ base: './src/content/privacy', pattern: '{tr,en}.md' }),
  schema: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    lead: z.string().min(1),
    /** Editorial status for people editing the file; never rendered. */
    note: z.string().optional(),
  }),
});

/**
 * Plain text that hotel staff may edit (future CMS, docs/decisions/2026-12-24-cms-sveltia-git-based.md):
 * trimmed, capped, and without `{ }` (tokens are a developer concept) or `<` (no markup).
 */
const plain = (min: number, max: number) =>
  z.string().trim().min(min).max(max).refine((v) => !/[{}<]/.test(v), { message: 'no { } or < in staff text' });

/**
 * The photo gallery: one JSON file per photo (docs/decisions/2026-12-24-gallery-from-design-system.md).
 * Photos live in src/assets/gallery/ and are referenced relative to the JSON file.
 * Rules a legitimate edit could break (unique order, exactly six on the home page) are not
 * enforced here: src/lib/gallery.ts sorts and selects forgivingly.
 */
const gallery = defineCollection({
  loader: glob({ base: './src/content/gallery', pattern: '*.json' }),
  schema: ({ image }) =>
    z.object({
      image: image(),
      alt: z.object({ tr: plain(1, 160), en: plain(1, 160) }),
      caption: z.object({ tr: plain(1, 200), en: plain(1, 200) }).optional(),
      order: z.number().int().min(1),
      showOnHome: z.boolean().default(false),
    }),
});

export const collections = { privacy, gallery };
