// The built static output, as a visitor's browser receives it.
// Run `npm run build` first; CI runs the build before the tests.

import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
import {beforeAll, describe, expect, it} from 'vitest';
import {SENTRY_SCRIPT, withoutSentry} from './sentryScript';

const dist = fileURLToPath(new URL('../../dist/', import.meta.url));
const pagePath = join(dist, 'projects/phishguard/index.html');
let html = '';

beforeAll(() => {
  if (!existsSync(pagePath)) {
    throw new Error('dist/projects/phishguard/index.html is missing. Run `npm run build` first.');
  }
  html = readFileSync(pagePath, 'utf8');
});

/** Every script a page can load: its islands' files and all they import. */
function scriptsOf(page: string): Set<string> {
  const found = new Set<string>();
  const queue = [...page.matchAll(/(?:component|renderer|before-hydration)-url="\/_astro\/([^"]+\.js)"/g)].map(
    (m) => m[1],
  );
  while (queue.length) {
    const file = queue.pop() as string;
    if (found.has(file)) continue;
    found.add(file);
    const code = readFileSync(join(dist, '_astro', file), 'utf8');
    // Static and dynamic imports of sibling chunks.
    for (const m of code.matchAll(/(?:from|import)\s*\(?\s*["'`]\.\/([^"'`]+\.js)["'`]/g)) queue.push(m[1]);
  }
  return found;
}

const gzipSize = (files: Iterable<string>) =>
  [...files].reduce((sum, f) => sum + gzipSync(readFileSync(join(dist, '_astro', f))).length, 0);

describe('JavaScript per page', () => {
  const read = (path: string) => readFileSync(join(dist, path, 'index.html'), 'utf8');

  it('leaves no script in the build that no page can load', () => {
    const pages = readdirSync(dist, {recursive: true, encoding: 'utf8'}).filter((f) => f.endsWith('.html'));
    const loaded = new Set(pages.flatMap((f) => [...scriptsOf(readFileSync(join(dist, f), 'utf8'))]));
    const sentry = SENTRY_SCRIPT.exec(html)?.[1];
    expect(sentry).toBeDefined();
    loaded.add(sentry as string);
    const built = readdirSync(join(dist, '_astro')).filter((f) => f.endsWith('.js'));
    expect(built.filter((f) => !loaded.has(f))).toEqual([]);
  });

  // client:only components are left out of the server build, which writes the
  // CSS (src/lib/islandStyles.ts puts them back).
  it('has a CSS rule for every StyleX class an island uses', () => {
    const files = readdirSync(join(dist, '_astro'));
    const css = files
      .filter((f) => f.endsWith('.css'))
      .map((f) => readFileSync(join(dist, '_astro', f), 'utf8'))
      .join('\n');
    const islands = files.filter((f) => /^(ThemeToggle|QuoteVerifier)\..*\.js$/.test(f));
    expect(islands).toHaveLength(2);
    for (const f of islands) {
      const js = readFileSync(join(dist, '_astro', f), 'utf8');
      // String literals made only of StyleX atomic class names.
      const classes = [...js.matchAll(/[`"']((?:x[0-9a-z]{4,})(?: x[0-9a-z]{4,})*)[`"']/g)].flatMap((m) =>
        m[1].split(' '),
      );
      expect(classes.length, f).toBeGreaterThan(10);
      const missing = [...new Set(classes)].filter((c) => !new RegExp(`\\.${c}(?![0-9a-z])`).test(css));
      expect(missing, f).toEqual([]);
    }
  });

  it('loads the verifier only on the CourtRules page, within 115 KB gzip in all', () => {
    const demoPage = scriptsOf(read('projects/courtrules'));
    expect([...demoPage].some((f) => f.startsWith('QuoteVerifier.'))).toBe(true);
    for (const path of ['projects', 'projects/phishguard', 'projects/arda']) {
      expect([...scriptsOf(read(path))].some((f) => f.startsWith('QuoteVerifier.')), path).toBe(false);
    }
    expect(gzipSize(demoPage)).toBeLessThan(115 * 1024);
  });
});

describe('PhishGuard page', () => {
  it('is a static file at the current URL', () => {
    expect(statSync(pagePath).isFile()).toBe(true);
  });

  it('renders the heading, a fact and every evidence row from the content entry', () => {
    expect(html).toMatch(/<h1[^>]*>A phishing URL classifier I had to break before I could trust it\.<\/h1>/);
    expect(html).toContain('Test AUC 0.9943');
    expect(html).toContain('35 test functions, 1 xfail on purpose');
    expect(html).toContain('>Evidence</h2>');
  });

  it('sets the theme on <html> and runs the pre-paint script before the stylesheets', () => {
    expect(html).toMatch(/<html lang="en" data-astryx-theme="a3sthetic">/);
    const script = html.indexOf('localStorage.getItem("theme")');
    const firstStylesheet = html.indexOf('rel="stylesheet"');
    expect(script).toBeGreaterThan(-1);
    expect(script).toBeLessThan(firstStylesheet);
  });

  it('loads its own fonts', () => {
    expect(html).toContain('fonts.googleapis.com/css2?family=IBM+Plex+Mono');
    expect(html).toContain('family=IBM+Plex+Sans');
    expect(html).toContain('family=Newsreader');
  });

  it('claims no nav item as the current page (none links here) and has a skip link', () => {
    expect(html).not.toContain('aria-current="page"');
    expect(html).toContain('href="#main"');
    expect(html).toContain('id="main"');
  });

  it('ships one island (the theme toggle) and no other page JavaScript', () => {
    const islands = html.match(/<astro-island\b/g) ?? [];
    expect(islands).toHaveLength(1);
    expect(html).toMatch(/component-url="\/_astro\/ThemeToggle\.[^"]+\.js"/);
    // The analytics script is there once a token is set (analytics.test.ts).
    const externalScripts = (withoutSentry(html).match(/<script[^>]+src=[^>]*>/g) ?? []).filter(
      (tag) => !tag.includes('static.cloudflareinsights.com'),
    );
    expect(externalScripts).toHaveLength(0);
  });

  it('keeps the shell JavaScript under 110 KB gzip', () => {
    expect(gzipSize(scriptsOf(html))).toBeLessThan(110 * 1024);
  });

  it('keeps the Sentry script under 60 KB gzip', () => {
    expect(gzipSize([SENTRY_SCRIPT.exec(html)![1]!])).toBeLessThan(60 * 1024);
  });

  it('publishes no repo file as a page', () => {
    for (const f of ['CLAUDE.md', 'AGENTS.md', 'README.md', 'package.json', 'tests']) {
      expect(existsSync(join(dist, f)), f).toBe(false);
    }
  });
});
