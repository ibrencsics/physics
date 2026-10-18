import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * A note's `area` is derived from its top-level folder (see `src/lib/areas.ts`),
 * so it is deliberately absent from frontmatter — the filesystem is the source of truth.
 */
const notes = defineCollection({
  loader: glob({ base: './src/content/notes', pattern: '**/*.{md,mdx}' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    tags: z.array(z.string()).default([]),
    status: z.enum(['seed', 'draft', 'stable']).default('seed'),
    related: z.array(reference('notes')).default([]),
    updated: z.coerce.date(),
    draft: z.boolean().default(false),
    /** Lower sorts first within an area; untitled ties fall back to alphabetical. */
    order: z.number().default(100),
  }),
});

export const collections = { notes };
