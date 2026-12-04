// The posts collection: schema-checked, and word for word the Jekyll posts.

import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parse} from 'yaml';
import {describe, expect, it} from 'vitest';
import {postSchema} from '../../src/content/postSchema';
import {excerpt, formatDate} from '../../src/lib/posts';

const root = fileURLToPath(new URL('../../', import.meta.url));
const postsDir = join(root, 'src/content/posts');

function split(file: string): {data: Record<string, unknown>; body: string} {
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(readFileSync(file, 'utf8'));
  if (!m) throw new Error(`No front matter in ${file}`);
  return {data: parse(m[1]), body: m[2]};
}

const files = readdirSync(postsDir).filter((f) => f.endsWith('.md'));

describe('post entries', () => {
  it('include the two migrated posts, named by their address', () => {
    expect(files).toEqual(expect.arrayContaining(['building-soc-triage-copilot.md', 'solomon-loop.md']));
  });

  for (const f of files) {
    it(`${f} matches the post schema`, () => {
      const result = postSchema.safeParse(split(join(postsDir, f)).data);
      expect(result.success, JSON.stringify(result.error?.issues)).toBe(true);
    });
  }

  it('the schema rejects a post with no title, date or description', () => {
    const {data} = split(join(postsDir, 'solomon-loop.md'));
    for (const field of ['title', 'date', 'description']) {
      const {[field]: _drop, ...rest} = data;
      expect(postSchema.safeParse(rest).success, field).toBe(false);
    }
  });

  const jekyll: Record<string, string> = {
    'building-soc-triage-copilot.md': '_posts/2026-04-30-building-soc-triage-copilot.md',
    'solomon-loop.md': '_posts/2026-11-03-solomon-loop.md',
  };

  for (const [file, source] of Object.entries(jekyll)) {
    it(`${file} is the Jekyll post word for word`, () => {
      if (!existsSync(join(root, source))) return; // Removed with the Jekyll files (#33).
      const old = split(join(root, source));
      const moved = split(join(postsDir, file));
      // Jekyll shows " -- " as an en dash, so the moved text holds the en dash.
      expect(moved.body).toBe(old.body.replaceAll(' -- ', ' – '));
      expect(moved.data.title).toBe(old.data.title);
      expect(moved.data.description).toBe(old.data.description);
      expect(moved.data.categories).toEqual(String(old.data.categories).split(' '));
    });
  }
});

describe('post helpers', () => {
  it('formats dates in the site time zone, not the build machine zone', () => {
    expect(formatDate(new Date('2026-11-03T00:30:00-08:00'), 'long')).toBe('November 3, 2026');
    expect(formatDate(new Date('2026-04-30T23:30:00-07:00'), 'short')).toBe('Apr 30, 2026');
  });

  it('takes the first paragraph as plain text, cut to 200 characters', () => {
    expect(excerpt('\nA [link](https://example.com), **bold** and `code`\nhere.\n\nSecond.')).toBe(
      'A link, bold and code here.',
    );
    const long = excerpt('word '.repeat(80));
    expect(long).toHaveLength(200);
    expect(long.endsWith('...')).toBe(true);
  });
});
