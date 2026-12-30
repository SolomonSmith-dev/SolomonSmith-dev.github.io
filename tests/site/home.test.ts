// The home page (#27): its lead projects come from the collection, and the
// built page shows what a recruiter needs without a search.
// Build tests need `npm run build` first; CI runs the build before the tests.

import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
import {parse} from 'yaml';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {describe, expect, it} from 'vitest';
import {Markdown} from '@astryxdesign/core/Markdown';
import {projectSchema, type Project} from '../../src/content/schema';
import {Home} from '../../src/components/home/Home';
import {LEAD_ORDER, leadProjects} from '../../src/components/home/homeContent';
import {withoutSentry} from './sentryScript';

const root = fileURLToPath(new URL('../../', import.meta.url));
const dist = join(root, 'dist');
const projectsDir = join(root, 'src/content/projects');

const entries: {id: string; data: Project}[] = readdirSync(projectsDir)
  .filter((f) => f.endsWith('.md'))
  .map((f) => {
    const [, front] = readFileSync(join(projectsDir, f), 'utf8').split(/^---$/m);
    return {id: f.slice(0, -3), data: projectSchema.parse(parse(front))};
  });

const leads = leadProjects(entries);
// The text a label shows: rendered by the same Markdown part the page uses.
const plain = (label: string) =>
  read(new JSDOM(renderToStaticMarkup(createElement(Markdown, {display: 'inline', children: label}))).window.document.body);
const read = (el: Element | null) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

describe('lead projects', () => {
  it('are CourtRules, ARDA, PhishGuard and SOC Triage AI, in that order', () => {
    expect(LEAD_ORDER).toEqual(['courtrules', 'arda', 'phishguard', 'soc-triage-ai']);
    expect(leads.map((p) => p.data.title)).toEqual([
      'CourtRules judge assistant',
      'ARDA',
      'PhishGuard',
      'SOC Triage AI',
    ]);
  });

  it('fail the build when one is missing from the collection', () => {
    expect(() => leadProjects(entries.filter((e) => e.id !== 'arda'))).toThrow(/"arda" is missing/);
  });

  it('are not typed a second time in the home page source', () => {
    const files = [
      ...readdirSync(join(root, 'src/components/home')).map((f) => join(root, 'src/components/home', f)),
      join(root, 'src/pages/index.astro'),
    ];
    const source = files.map((f) => readFileSync(f, 'utf8')).join('\n');
    for (const {data} of leads) {
      expect(source, data.result.value).not.toContain(data.result.value);
      expect(source, data.heading).not.toContain(data.heading);
    }
  });

  it('render a result label as inline Markdown', () => {
    const [first, ...rest] = leads;
    const marked = {...first, data: {...first.data, result: {...first.data.result, label: 'from `report.txt`'}}};
    const html = renderToStaticMarkup(createElement(Home, {projects: [marked, ...rest]}));
    expect(html).toMatch(/<code[^>]*>report\.txt<\/code>/);
    expect(html).not.toContain('`report.txt`');
  });
});

describe('/', () => {
  const file = join(dist, 'index.html');
  const doc = () => {
    if (!existsSync(file)) throw new Error(`${file} is missing. Run \`npm run build\` first.`);
    return new JSDOM(readFileSync(file, 'utf8')).window.document;
  };

  it('opens on the name and the role line', () => {
    expect(read(doc().querySelector('main h1'))).toBe('Solomon Smith AI & Backend Engineer');
  });

  it('shows the proof points', () => {
    const text = read(doc().querySelector('main section'));
    expect(text).toContain(
      'Founding Engineer at Recursa AI / CourtRules, building legal AI that refuses rather than hallucinates.',
    );
    expect(text).toContain('10+ years leading high-pressure kitchens, from dishwasher to Head Chef.');
  });

  it('lists the four lead projects with their sentence and one measured result from the collection', () => {
    const items = [...doc().querySelectorAll('#work ul > li')];
    expect(items).toHaveLength(4);
    items.forEach((li, i) => {
      const {slug, data} = leads[i];
      const title = li.querySelector('h3 a');
      expect(read(title)).toBe(data.title);
      expect(title?.getAttribute('href')).toBe(`/projects/${slug}/`);
      expect(read(li)).toContain(data.heading);
      // Exactly two paragraphs: the sentence, then the one result line.
      const paragraphs = [...li.querySelectorAll('p')].map(read);
      expect(paragraphs).toEqual([data.heading, `${data.result.value} ${plain(data.result.label)}.`]);
    });
  });

  it('links CourtRules in the proof points to the product URL in its collection entry', () => {
    const courtrules = leads.find((p) => p.slug === 'courtrules')!;
    // By label, not position: a Source link put first must not take its place.
    const product = courtrules.data.links.find((l) => l.label === 'Product');
    expect(product).toBeDefined();
    const link = [...doc().querySelectorAll('main section p a')].find((a) => read(a) === 'CourtRules');
    expect(link?.getAttribute('href')).toBe(product!.url);
  });

  it('reads a result label with any inline Markdown as the visitor sees it', () => {
    expect(plain('from **bold** and `code`')).toBe('from bold and code');
  });

  it('keeps list semantics on both lists (Safari drops them when list-style is none)', () => {
    const lists = [...doc().querySelectorAll('main ul')];
    expect(lists.length).toBeGreaterThanOrEqual(2);
    for (const ul of lists) expect(ul.getAttribute('role')).toBe('list');
  });

  it('has a contact route, copy email button and the resume link in the page body', () => {
    const main = doc().querySelector('main')!;
    const hrefs = [...main.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs.some((h) => h?.startsWith('mailto:solomonsmithdev@gmail.com'))).toBe(true);
    expect(hrefs).toContain('/assets/resume/SolomonSmithResume.pdf');
    expect(main.querySelector('button[data-copy-email="solomonsmithdev@gmail.com"]')).not.toBeNull();
    expect(main.textContent).toContain('solomonsmithdev@gmail.com');
  });

  it('copies the email and handles clipboard rejection via the inline script', async () => {
    const html = readFileSync(file, 'utf8');
    const scripts = [...new JSDOM(html).window.document.querySelectorAll('body script')]
      .map((s) => s.textContent ?? '')
      .filter((code) => code.includes('data-copy-email'));
    expect(scripts).toHaveLength(1);
    const {window} = new JSDOM(
      '<div><button type="button" data-copy-email="solomonsmithdev@gmail.com">Copy email</button><span data-copy-status=""></span></div>',
      {runScripts: 'outside-only'},
    );
    const copied: string[] = [];
    const captured: string[] = [];
    Object.defineProperty(window.navigator, 'clipboard', {
      configurable: true,
      value: {writeText: (text: string) => { copied.push(text); return Promise.resolve(); }},
    });
    (window as unknown as {posthog: {capture: (event: string) => void}}).posthog = {
      capture: (event: string) => captured.push(event),
    };
    window.eval(scripts[0]!);
    const btn = window.document.querySelector('button')!;
    const status = window.document.querySelector('[data-copy-status]')!;
    btn.dispatchEvent(new window.MouseEvent('click', {bubbles: true}));
    await Promise.resolve();
    expect(copied).toEqual(['solomonsmithdev@gmail.com']);
    expect(status.textContent).toBe('Copied');
    expect(captured).toEqual(['copy-email']);

    Object.defineProperty(window.navigator, 'clipboard', {
      configurable: true,
      value: {writeText: () => Promise.reject(new Error('denied'))},
    });
    btn.dispatchEvent(new window.MouseEvent('click', {bubbles: true}));
    await new Promise((r) => setTimeout(r, 0));
    expect(status.textContent).toBe('Copy unavailable');
    expect(captured).toEqual(['copy-email']);
  });

  it('ships one island (the theme toggle) and no other page JavaScript', () => {
    const html = readFileSync(file, 'utf8');
    expect(html.match(/<astro-island\b/g) ?? []).toHaveLength(1);
    expect(html).toMatch(/component-url="\/_astro\/ThemeToggle\.[^"]+\.js"/);
    expect(withoutSentry(html).match(/<script[^>]+src=/g) ?? []).toHaveLength(0);
  });

  it('turns the opening motion off under reduced motion', () => {
    // Only the stylesheets `/` links to, so CSS the page never loads cannot pass.
    const hrefs = [...doc().querySelectorAll('link[rel="stylesheet"]')]
      .map((l) => l.getAttribute('href') ?? '')
      .filter((h) => h.startsWith('/_astro/'));
    expect(hrefs.length).toBeGreaterThan(0);
    const css = hrefs.map((h) => readFileSync(join(dist, h), 'utf8')).join('\n');
    // The opening section itself must carry both rules: an animation by
    // default, and `animation-name: none` under reduced motion.
    const classes = (doc().querySelector('section[aria-labelledby="home-title"]')?.className ?? '').split(/\s+/);
    const animationName = (cls: string, reduced: boolean) => {
      const media = reduced ? String.raw`@media \(prefers-reduced-motion: ?reduce\)\s*\{\s*` : String.raw`(?:^|[}\s])`;
      const rule = new RegExp(String.raw`${media}\.${cls}[^{}]*\{\s*animation-name:\s*([^;}]+)`, 'm');
      return rule.exec(css)?.[1].trim();
    };
    expect(classes.some((c) => animationName(c, true) === 'none')).toBe(true);
    expect(classes.some((c) => (animationName(c, false) ?? 'none') !== 'none')).toBe(true);
  });
});
