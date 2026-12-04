// The parts of the build that are not pages, and the head data of every page.
// Needs `npm run build` first.

import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
import {describe, expect, it} from 'vitest';
import {canonicalPath} from '../../src/lib/seo';

const root = fileURLToPath(new URL('../../', import.meta.url));
const dist = join(root, 'dist');
const ORIGIN = 'https://solomonsmith.dev';
const read = (path: string) => readFileSync(join(dist, path), 'utf8');

const htmlFiles = readdirSync(dist, {recursive: true, encoding: 'utf8'})
  .filter((path) => path.endsWith('.html'))
  .sort();
const isRedirect = (path: string) => /<meta http-equiv="refresh"/.test(read(path));
const pages = htmlFiles.filter((path) => !isRedirect(path));

describe('files at fixed addresses', () => {
  it.each([
    'CNAME',
    'robots.txt',
    'llms.txt',
    'site.webmanifest',
    'assets/resume/SolomonSmithResume.pdf',
    'assets/images/og-default.png',
    'assets/images/headshot.jpg',
    'assets/images/favicon.svg',
    'assets/images/favicon-32.png',
    'assets/images/apple-touch-icon.png',
  ])('%s is the file in the repository, byte for byte', (path) => {
    expect(readFileSync(join(dist, path)).equals(readFileSync(join(root, path)))).toBe(true);
  });

  it('serves the latest activity week at /activity.json', () => {
    expect(JSON.parse(read('activity.json'))).toEqual(
      JSON.parse(readFileSync(join(root, 'src/data/activity.json'), 'utf8')),
    );
  });

  it('names only icons that exist in the web manifest', () => {
    const {icons} = JSON.parse(read('site.webmanifest')) as {icons: {src: string}[]};
    for (const {src} of icons) expect(existsSync(join(dist, src)), src).toBe(true);
  });
});

describe('head data', () => {
  it('has pages to check', () => {
    expect(pages.length).toBeGreaterThan(0);
  });

  it.each(pages)('%s has a title, description, canonical address and social tags', (path) => {
    const {document} = new JSDOM(read(path)).window;
    const one = (selector: string, attribute = 'content') => {
      const found = document.querySelectorAll(selector);
      expect(found, selector).toHaveLength(1);
      const value = found[0]!.getAttribute(attribute);
      expect(value?.trim(), selector).toBeTruthy();
      return value!;
    };
    const address = `/${path}`.replace(/\/index\.html$/, '/');
    const canonical = one('link[rel="canonical"]', 'href');
    expect(canonical).toBe(ORIGIN + address);
    expect(document.querySelectorAll('head > title')).toHaveLength(1);
    expect(document.title.trim()).toBeTruthy();
    const description = one('meta[name="description"]');

    expect(one('meta[property="og:url"]')).toBe(canonical);
    expect(one('meta[property="og:title"]')).toBe(document.title);
    expect(one('meta[property="og:description"]')).toBe(description);
    one('meta[property="og:type"]');
    one('meta[property="og:site_name"]');
    expect(one('meta[name="twitter:card"]')).toBe('summary_large_image');
    one('meta[name="twitter:title"]');
    one('meta[name="twitter:description"]');
    for (const selector of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
      const image = new URL(one(selector));
      expect(image.origin).toBe(ORIGIN);
      expect(existsSync(join(dist, image.pathname)), image.pathname).toBe(true);
    }
    one('meta[property="og:image:alt"]');
    expect(one('link[type="application/atom+xml"]', 'href')).toBe(`${ORIGIN}/feed.xml`);
    expect(one('link[rel="manifest"]', 'href')).toBe('/site.webmanifest');
  });

  it.each(pages)('%s carries the WebSite and Person structured data', (path) => {
    const {document} = new JSDOM(read(path)).window;
    const blocks = [...document.querySelectorAll('script[type="application/ld+json"]')].map(
      (s) => JSON.parse(s.textContent!) as {'@context': string; '@graph': Record<string, any>[]},
    );
    expect(blocks).toHaveLength(1);
    expect(blocks[0]!['@context']).toBe('https://schema.org');
    const [website, person] = blocks[0]!['@graph'];
    expect(website).toMatchObject({
      '@type': 'WebSite',
      '@id': `${ORIGIN}/#website`,
      url: `${ORIGIN}/`,
      name: 'Solomon Smith',
      publisher: {'@id': `${ORIGIN}/#person`},
    });
    expect(person).toMatchObject({
      '@type': 'Person',
      '@id': `${ORIGIN}/#person`,
      jobTitle: 'Forward Deployed Engineer',
      image: `${ORIGIN}/assets/images/headshot.jpg`,
      sameAs: ['https://github.com/SolomonSmith-dev', 'https://linkedin.com/in/solomonsmithdev'],
    });
  });

  it('uses the default social image when a page names none', () => {
    expect(read('projects/phishguard/index.html')).toContain(
      `property="og:image" content="${ORIGIN}/assets/images/og-default.png"`,
    );
  });

  it('writes the published form of each address', () => {
    expect(canonicalPath('/about')).toBe('/about/');
    expect(canonicalPath('/about/')).toBe('/about/');
    expect(canonicalPath('/404/')).toBe('/404.html');
    expect(canonicalPath('/404')).toBe('/404.html');
    expect(canonicalPath('/')).toBe('/');
  });
});

describe('old post addresses', () => {
  it.each([
    'projects/ai/security/2026/04/30/building-soc-triage-copilot.html',
    '2026/04/30/building-soc-triage-copilot.html',
  ])('/%s goes to the post', (path) => {
    const html = read(path);
    expect(html).toContain(
      'http-equiv="refresh" content="0; url=/blog/building-soc-triage-copilot/"',
    );
    expect(html).toContain(`rel="canonical" href="${ORIGIN}/blog/building-soc-triage-copilot/"`);
    expect(html).toContain('<meta name="robots" content="noindex">');
  });
});

describe('sitemap', () => {
  const locations = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!);

  it('lists every indexable page, and the resume PDF as the live one does', () => {
    const indexable = pages
      .filter((path) => path !== '404.html' && path !== 'card/index.html')
      .filter((path) => !read(path).includes('<meta name="robots" content="noindex"'))
      .map((path) => ORIGIN + `/${path}`.replace(/\/index\.html$/, '/'));
    expect([...locations].sort()).toEqual(
      [...indexable, `${ORIGIN}/assets/resume/SolomonSmithResume.pdf`].sort(),
    );
  });

  it('is named by robots.txt', () => {
    expect(read('robots.txt')).toContain(`Sitemap: ${ORIGIN}/sitemap.xml`);
  });
});
