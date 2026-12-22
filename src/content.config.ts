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

export const collections = { privacy };
