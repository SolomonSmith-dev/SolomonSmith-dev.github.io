// Content schemas. Kept apart from content.config.ts so tests can import them
// without the astro:content virtual module.

import {z} from 'astro/zod';

const text = z.string().trim().min(1);

const link = z.object({
  label: text,
  url: z.url(),
});

// One evidence row: a number and the command or file that reproduces it.
// Every number must appear in the project's README (CLAUDE.md content rules).
const evidenceRow = z.object({
  result: text,
  reproduce: text,
});

// The one measured result that stands for a project, on the projects list and
// the home page. `value` is the number alone and `label` finishes the sentence.
// `result.source` (what reproduces the number) is not written in the entry: it
// is read from the one evidence row that states `value`. `label` and `source`
// are inline Markdown.
const result = z.strictObject({
  value: text,
  label: text,
});

// A screenshot in assets/img/projects/. Width and height are the file's pixels.
const image = z.object({
  file: z.string().regex(/^[\w-]+\.(png|jpe?g|webp)$/),
  alt: text,
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  caption: text.optional(),
});

/** True when `value` stands in `line` as a whole number, not inside a longer one. */
export function statesValue(line: string, value: string): boolean {
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<!\\d|\\d[.,])${escaped}(?!\\d|[.,]\\d)`).test(line);
}

export const projectSchema = z
  .object({
    title: text,
    heading: text,
    lede: text,
    description: text,
    order: z.number().int().positive(),
    tier: z.enum(['flagship', 'archive']).default('archive'),
    status: text,
    live: z.boolean().default(false),
    stack: z.array(text).min(1),
    links: z.array(link).default([]),
    image: image.optional(),
    // An interactive demo on the project page. The value is its anchor id.
    demo: z.literal('frcp-demo').optional(),
    result,
    // Markdown above the evidence table.
    evidenceIntro: z.string().optional(),
    // Second column of the evidence table, when a command cannot reproduce it.
    evidenceSourceHeading: text.default('Reproduce with'),
    evidence: z.array(evidenceRow).min(1),
    // Markdown shown under the evidence table.
    evidenceNotes: z.string().optional(),
  })
  // The headline number is tied to exactly one evidence row, so the two cannot
  // drift, and that row supplies its source.
  .transform((project, ctx) => {
    const rows = project.evidence.filter((row) => statesValue(row.result, project.result.value));
    if (rows.length !== 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['result', 'value'],
        message: `result.value must appear in exactly one evidence row, found ${rows.length}`,
      });
      return z.NEVER;
    }
    return {...project, result: {...project.result, source: rows[0].reproduce}};
  });

export type Project = z.output<typeof projectSchema>;
