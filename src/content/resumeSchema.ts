// Schema for src/content/resume/resume.json, written by scripts/resume_md.py
// (run scripts/sync-resume.sh; never edit the JSON by hand).

import {z} from 'astro/zod';

const text = z.string().trim().min(1);

const entry = z.strictObject({
  title: text,
  url: z.url().optional(),
  org: text.optional(),
  meta: text.optional(),
  notes: z.array(text),
  bullets: z.array(text),
});

const section = z.discriminatedUnion('kind', [
  z.strictObject({kind: z.literal('entries'), title: text, entries: z.array(entry).min(1)}),
  z.strictObject({
    kind: z.literal('skills'),
    title: text,
    groups: z.array(z.strictObject({category: text, items: z.array(text).min(1)})).min(1),
  }),
]);

export const resumeSchema = z.strictObject({
  tagline: z.array(text).min(1),
  contact: z.array(z.strictObject({text, url: z.string().regex(/^(https:\/\/|mailto:)/).optional()})).min(1),
  sections: z.array(section).min(1),
});

export type Resume = z.infer<typeof resumeSchema>;
export type ResumeEntry = z.infer<typeof entry>;
