// The built static output, as a visitor's browser receives it.
// Run `npm run build` first; CI runs the build before the tests.

import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
import {beforeAll, describe, expect, it} from 'vitest';

const dist = fileURLToPath(new URL('../../dist/', import.meta.url));
const pagePath = join(dist, 'projects/phishguard/index.html');
let html = '';

beforeAll(() => {
  if (!existsSync(pagePath)) {
    throw new Error('dist/projects/phishguard/index.html is missing. Run `npm run build` first.');
  }
  html = readFileSync(pagePath, 'utf8');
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
    const externalScripts = (html.match(/<script[^>]+src=[^>]*>/g) ?? []).filter(
      (tag) => !tag.includes('static.cloudflareinsights.com'),
    );
    expect(externalScripts).toHaveLength(0);
  });

  it('keeps the shell JavaScript under 110 KB gzip', () => {
    const js = readdirSync(join(dist, '_astro')).filter((f) => f.endsWith('.js'));
    const gz = js.reduce((sum, f) => sum + gzipSync(readFileSync(join(dist, '_astro', f))).length, 0);
    expect(gz).toBeLessThan(110 * 1024);
  });

  it('publishes no repo file as a page', () => {
    for (const f of ['CLAUDE.md', 'AGENTS.md', 'README.md', 'package.json', 'tests']) {
      expect(existsSync(join(dist, f)), f).toBe(false);
    }
  });
});
