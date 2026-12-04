// Schema for one blog post. Kept apart from content.config.ts so tests can
// import it without the astro:content virtual module.

import {z} from 'astro/zod';

export const postSchema = z.object({
  title: z.string().trim().min(1),
  // Publish time with its UTC offset, as on the Jekyll site. Required: an
  // empty value must fail, not become 1970.
  date: z.preprocess((v) => (typeof v === 'string' || v instanceof Date ? v : undefined), z.coerce.date()),
  description: z.string().trim().min(1),
  categories: z.array(z.string().trim().min(1)).default([]),
});

export type Post = z.infer<typeof postSchema>;
