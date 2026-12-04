import {defineCollection} from 'astro:content';
import {glob} from 'astro/loaders';
import {z} from 'astro/zod';
import {projectSchema} from './content/schema';

// One file per project in src/content/projects/<slug>.md. The slug is the
// file name and becomes /projects/<slug>/.
const projects = defineCollection({
  loader: glob({base: './src/content/projects', pattern: '*.md'}),
  schema: projectSchema,
});

// For /feed.xml only, until the posts collection (#30) lands.
const feedPosts = defineCollection({
  loader: glob({base: './_posts', pattern: '*.md'}),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    categories: z.string().default(''),
  }),
});

export const collections = {projects, feedPosts};
