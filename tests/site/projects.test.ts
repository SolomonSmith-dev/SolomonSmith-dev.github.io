// The projects list and the seven project pages in the built output.
// Run `npm run build` first; CI runs the build before the tests.

import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
import {parse} from 'yaml';
import {describe, expect, it} from 'vitest';
import {projectSchema, type Project} from '../../src/content/schema';
import {withoutSentry} from './sentryScript';

const root = fileURLToPath(new URL('../../', import.meta.url));
const dist = join(root, 'dist');
const projectsDir = join(root, 'src/content/projects');

const projects: {slug: string; data: Project; body: string}[] = readdirSync(projectsDir)
  .filter((f) => f.endsWith('.md'))
  .map((f) => {
    const [, front, ...body] = readFileSync(join(projectsDir, f), 'utf8').split(/^---$/m);
    return {slug: f.slice(0, -3), data: projectSchema.parse(parse(front)), body: body.join('---')};
  })
  .sort((a, b) => a.data.order - b.data.order);

function page(path: string): Document {
  const file = join(dist, path, 'index.html');
  if (!existsSync(file)) {
    throw new Error(`${file} is missing. Run \`npm run build\` first.`);
  }
  return new JSDOM(withoutSentry(readFileSync(file, 'utf8'))).window.document;
}

/** Inline Markdown as the visitor reads it: no code ticks, single spaces. */
const plain = (s: string) => s.replaceAll('`', '').replace(/\s+/g, ' ').trim();
const read = (el: Element | null) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

describe('/projects/', () => {
  const doc = () => page('projects');

  it('lists all seven projects from the collection, flagship first then archive', () => {
    const rows = [...doc().querySelectorAll('main ol > li')];
    const ordered = [
      ...projects.filter((p) => p.data.tier === 'flagship'),
      ...projects.filter((p) => p.data.tier === 'archive'),
    ];
    expect(projects).toHaveLength(7);
    expect(projects.filter((p) => p.data.tier === 'flagship')).toHaveLength(5);
    expect(projects.filter((p) => p.data.tier === 'archive')).toHaveLength(2);
    expect(rows).toHaveLength(7);
    rows.forEach((row, i) => {
      const {slug, data} = ordered[i];
      const heading = row.querySelector('h2, h3');
      expect(read(heading)).toBe(data.title);
      expect(heading?.querySelector('a')?.getAttribute('href')).toBe(`/projects/${slug}/`);
      expect(read(row)).toContain(data.result.value);
      expect(read(row)).toContain(plain(data.result.label));
      expect(read(row)).toContain(data.heading);
      if (data.links[0]) {
        expect(row.querySelector(`a[href="${data.links[0].url}"]`), slug).not.toBeNull();
      }
    });
  });

  it('marks Work as the current page and ships only the theme toggle', () => {
    const d = doc();
    expect(d.querySelector('a[aria-current="page"]')?.getAttribute('href')).toBe('/projects/');
    expect(d.querySelectorAll('astro-island')).toHaveLength(1);
    expect(d.querySelectorAll('script[src]')).toHaveLength(0);
  });

  // The collection is the one source: the list code names no project and no number.
  it('has no project fact of its own', () => {
    const source = ['src/components/ProjectList.tsx', 'src/pages/projects/index.astro']
      .map((f) => readFileSync(join(root, f), 'utf8'))
      .join('\n');
    for (const {data} of projects) {
      expect(source).not.toContain(data.title);
      expect(source).not.toContain(data.result.value);
    }
  });
});

for (const {slug, data, body} of projects) {
  describe(`/projects/${slug}/`, () => {
    const doc = () => page(`projects/${slug}`);

    it('renders the heading, the stack and every link', () => {
      const d = doc();
      expect(read(d.querySelector('h1'))).toBe(data.heading);
      expect(read(d.querySelector('main'))).toContain(data.stack.join(', '));
      for (const l of data.links) {
        expect(d.querySelector(`main a[href="${l.url}"]`), l.url).not.toBeNull();
      }
    });

    it('shows every evidence row in the one evidence component', () => {
      const d = doc();
      const sections = d.querySelectorAll('section[aria-labelledby="evidence"]');
      expect(sections).toHaveLength(1);
      const section = read(sections[0]);
      expect(section).toContain(data.evidenceSourceHeading);
      for (const row of data.evidence) {
        expect(section).toContain(plain(row.result));
        expect(section).toContain(plain(row.reproduce));
      }
      // No table or evidence heading hides in the Markdown body.
      expect(body).not.toMatch(/^\s*\|/m);
      expect(body).not.toMatch(/^#+\s*Evidence/m);
      expect(body).not.toContain('{: .');
    });

    it(data.demo ? 'has the demo at its anchor, the only extra JavaScript' : 'ships only the theme toggle', () => {
      const d = doc();
      const islands = [...d.querySelectorAll('astro-island')].map((i) => i.getAttribute('component-url') ?? '');
      expect(d.querySelectorAll('script[src]')).toHaveLength(0);
      expect(islands.filter((u) => /\/ThemeToggle\./.test(u))).toHaveLength(1);
      expect(islands).toHaveLength(data.demo ? 2 : 1);
      if (!data.demo) return;
      const section = d.getElementById(data.demo);
      expect(section?.tagName).toBe('SECTION');
      // Readable without JavaScript: the source, and that nothing was checked.
      expect(read(section)).toContain('count every day, including intermediate Saturdays, Sundays, and legal holidays;');
      expect(read(section?.querySelector('noscript') ?? null)).toContain('No quote has been verified.');
      const island = section?.querySelector('astro-island');
      expect(island?.getAttribute('component-url')).toMatch(/\/QuoteVerifier\./);
      expect(island?.getAttribute('client')).toBe('only');
      expect(d.querySelector(`main a[href="#${data.demo}"]`)).not.toBeNull();
      expect(page('projects').querySelector(`a[href="/projects/${slug}/#${data.demo}"]`)).not.toBeNull();
    });

    if (data.image) {
      const image = data.image;
      it('shows its screenshot with alt text, served from the build', () => {
        const img = doc().querySelector('main figure img');
        expect(img?.getAttribute('alt')).toBe(image.alt);
        expect(img?.getAttribute('width')).toBe(String(image.width));
        const src = img?.getAttribute('src') ?? '';
        expect(existsSync(join(dist, src)), src).toBe(true);
        expect(readFileSync(join(dist, src)).equals(readFileSync(join(root, 'assets/img/projects', image.file)))).toBe(true);
      });
    }
  });
}

it('three projects have a screenshot', () => {
  expect(projects.filter((p) => p.data.image).map((p) => p.slug)).toEqual(['arda', 'soc-triage-ai', 'sentinel']);
});
