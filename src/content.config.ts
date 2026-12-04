import {defineCollection} from 'astro:content';
import {glob} from 'astro/loaders';
import {postSchema} from './content/postSchema';
import {resumeSchema} from './content/resumeSchema';
import {projectSchema} from './content/schema';

// One file per project in src/content/projects/<slug>.md. The slug is the
// file name and becomes /projects/<slug>/.
const projects = defineCollection({
  loader: glob({base: './src/content/projects', pattern: '*.md'}),
  schema: projectSchema,
});

// One file per post in src/content/posts/<slug>.md, served at /blog/<slug>/.
const posts = defineCollection({
  loader: glob({base: './src/content/posts', pattern: '*.md'}),
  schema: postSchema,
});

// One generated file: the content of the /resume/ page.
const resume = defineCollection({
  loader: glob({base: './src/content/resume', pattern: 'resume.json'}),
  schema: resumeSchema,
});

export const collections = {projects, posts, resume};
