import {defineCollection} from 'astro:content';
import {glob} from 'astro/loaders';
import {projectSchema} from './content/schema';

// One file per project in src/content/projects/<slug>.md. The slug is the
// file name and becomes /projects/<slug>/.
const projects = defineCollection({
  loader: glob({base: './src/content/projects', pattern: '*.md'}),
  schema: projectSchema,
});

export const collections = {projects};
