// Content schemas. Kept apart from content.config.ts so tests can import them
// without the astro:content virtual module.

import {z} from 'astro/zod';

const link = z.object({
  label: z.string().trim().min(1),
  url: z.url(),
});

// One evidence row: a number and the command or file that reproduces it.
// Every number must appear in the project's README (CLAUDE.md content rules).
const evidenceRow = z.object({
  result: z.string().trim().min(1),
  reproduce: z.string().trim().min(1),
});

export const projectSchema = z.object({
  title: z.string().trim().min(1),
  heading: z.string().trim().min(1),
  lede: z.string().trim().min(1),
  description: z.string().trim().min(1),
  order: z.number().int().positive(),
  status: z.string().trim().min(1),
  live: z.boolean().default(false),
  stack: z.array(z.string().trim().min(1)).min(1),
  links: z.array(link).default([]),
  evidence: z.array(evidenceRow).min(1),
  // Markdown shown under the evidence table.
  evidenceNotes: z.string().optional(),
});

export type Project = z.infer<typeof projectSchema>;
