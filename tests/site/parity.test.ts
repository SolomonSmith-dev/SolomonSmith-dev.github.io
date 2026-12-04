// scripts/parity.mjs against throwaway build folders: what it accepts and what
// makes it exit non-zero. No real build needed.

import {spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {afterEach, describe, expect, it} from 'vitest';

const script = fileURLToPath(new URL('../../scripts/parity.mjs', import.meta.url));

const ORIGIN = 'https://solomonsmith.dev';
const manifest = {
  origin: ORIGIN,
  addresses: ['/', '/blog/a-post/', '/404.html'],
  files: ['/CNAME', '/robots.txt', '/feed.xml', '/sitemap.xml', '/assets/images/og.png'],
  redirects: {'/2026/old.html': '/blog/a-post/'},
  notInSitemap: ['/404.html'],
  pending: [] as string[],
};

const stub = `<meta http-equiv="refresh" content="0; url=/blog/a-post/"><link rel="canonical" href="${ORIGIN}/blog/a-post/"><meta name="robots" content="noindex">`;

const complete: Record<string, string> = {
  'index.html': '<h1>Home</h1>',
  'blog/a-post/index.html': '<h1>Post</h1>',
  '404.html': '<h1>Off the menu</h1>',
  CNAME: 'solomonsmith.dev\n',
  'robots.txt': 'User-agent: *\n',
  'feed.xml': `<feed><entry><link href="${ORIGIN}/blog/a-post/" rel="alternate"/></entry></feed>`,
  'sitemap.xml': `<urlset><url><loc>${ORIGIN}/</loc></url><url><loc>${ORIGIN}/blog/a-post/</loc></url></urlset>`,
  '2026/old.html': stub,
  '_astro/client.abc123.js': 'export {}',
  'assets/images/og.png': 'png',
};

const folders: string[] = [];
afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, {recursive: true, force: true});
});

function run(
  files: Record<string, string | null>,
  overrides: Partial<typeof manifest> = {},
  args: string[] = [],
  publicFiles: Record<string, string> = {},
) {
  const root = mkdtempSync(join(tmpdir(), 'parity-'));
  folders.push(root);
  const dist = join(root, 'dist');
  for (const [path, body] of Object.entries({...complete, ...files})) {
    if (body === null) continue;
    mkdirSync(dirname(join(dist, path)), {recursive: true});
    writeFileSync(join(dist, path), body);
  }
  for (const [path, body] of Object.entries(publicFiles)) {
    mkdirSync(dirname(join(root, 'public', path)), {recursive: true});
    writeFileSync(join(root, 'public', path), body);
  }
  const manifestPath = join(root, 'manifest.json');
  writeFileSync(manifestPath, JSON.stringify({...manifest, ...overrides}));
  const out = spawnSync(
    process.execPath,
    [script, '--dist', dist, '--manifest', manifestPath, '--public', join(root, 'public'), ...args],
    {encoding: 'utf8'},
  );
  return {code: out.status, text: out.stdout + out.stderr};
}

describe('parity check', () => {
  it('passes a complete build', () => {
    const {code, text} = run({});
    expect(text).toContain('parity: ok');
    expect(code).toBe(0);
  });

  it.each([
    ['a page', 'blog/a-post/index.html', '/blog/a-post/'],
    ['the 404 page', '404.html', '/404.html'],
    ['a required file', 'robots.txt', '/robots.txt'],
    ['a redirect', '2026/old.html', '/2026/old.html'],
  ])('fails when %s is missing', (_, path, address) => {
    const {code, text} = run({[path]: null});
    expect(code).toBe(1);
    expect(text).toContain(address);
  });

  it.each([
    'CONTEXT.md',
    'CONTEXT.html',
    'CLAUDE.html',
    'README.md',
    'tests/test_activity.py',
    'tests/index.html',
    'scripts/parity.mjs',
    'docs/spec/index.html',
    'src/content/projects/phishguard.html',
    'package.json',
    'astro.config.mjs',
    'vitest.config.ts',
    'Gemfile',
    '_astro/notes.md',
    'assets/main.scss',
    // Under assets/ only the files named in the manifest are published.
    'assets/images/docs/hire-hero-ctas.webp',
    'assets/images/notes.png',
    'assets/resume/draft.pdf',
    '_astro/tests/capture.png',
    '_sass/minima/base.css',
  ])('fails when the repo file %s is in the build', (path) => {
    const {code, text} = run({[path]: 'x'});
    expect(code).toBe(1);
    expect(text).toContain(path);
  });

  // A copied HTML file is not a page just because of its name.
  it.each(['assets/images/docs/card/index.html', 'assets/images/page.html', '_astro/page.html'])(
    'fails on HTML at %s, redirect tag or not',
    (path) => {
      for (const body of [stub, '<h1>x</h1>']) {
        const {code, text} = run({[path]: body});
        expect(code).toBe(1);
        expect(text).toContain(`repo file in the build: ${path}`);
      }
    },
  );

  it('fails on a redirect page at an address nobody listed', () => {
    const {code, text} = run({'elsewhere/index.html': stub});
    expect(code).toBe(1);
    expect(text).toContain('/elsewhere/');
  });

  it('allows a post about agents (the doc-name rule is for files, not slugs)', () => {
    const {text} = run({'blog/agents/index.html': '<h1>Agents</h1>'});
    expect(text).not.toContain('repo file');
  });

  it('fails on a redirect that points somewhere else', () => {
    const {code} = run({'2026/old.html': stub.replaceAll('/blog/a-post/', '/blog/other/')});
    expect(code).toBe(1);
  });

  it('fails on a wrong domain in CNAME', () => {
    const {code, text} = run({CNAME: 'example.com\n'});
    expect(code).toBe(1);
    expect(text).toContain('CNAME');
  });

  it('fails when the sitemap misses a built page', () => {
    const {code, text} = run({'about/index.html': '<h1>About</h1>'});
    expect(code).toBe(1);
    expect(text).toContain('/about/');
  });

  it('fails when the sitemap lists an address that is not built', () => {
    const {code, text} = run({
      'sitemap.xml': complete['sitemap.xml']!.replace(
        '</urlset>',
        `<url><loc>${ORIGIN}/CONTEXT.html</loc></url></urlset>`,
      ),
    });
    expect(code).toBe(1);
    expect(text).toContain('/CONTEXT.html');
  });

  it('leaves a noindex page out of the sitemap rule', () => {
    const {code} = run({'draft/index.html': '<meta name="robots" content="noindex">'});
    expect(code).toBe(0);
  });

  it('fails when a built post is not in the feed', () => {
    const {code, text} = run({'feed.xml': '<feed></feed>'});
    expect(code).toBe(1);
    expect(text).toContain('feed');
  });

  it('accepts a missing page that is listed as pending, and says so', () => {
    const {code, text} = run(
      {
        'blog/a-post/index.html': null,
        'sitemap.xml': `<urlset><url><loc>${ORIGIN}/</loc></url></urlset>`,
      },
      {pending: ['/blog/a-post/']},
    );
    expect(text).toContain('pending');
    expect(code).toBe(0);
  });

  it('is strict with --strict: pending pages must be there', () => {
    const {code, text} = run(
      {
        'blog/a-post/index.html': null,
        'sitemap.xml': `<urlset><url><loc>${ORIGIN}/</loc></url></urlset>`,
      },
      {pending: ['/blog/a-post/']},
      ['--strict'],
    );
    expect(code).toBe(1);
    expect(text).toContain('/blog/a-post/');
  });

  it('rejects a pending entry that is not an expected address', () => {
    const {code, text} = run({}, {pending: ['/typo/']});
    expect(code).toBe(2);
    expect(text).toContain('/typo/');
  });

  // Astro copies public/ into the build as it is, so a repo file in
  // public/_astro/ would pass as build output. No such folder may exist.
  it('fails when a public/_astro folder exists', () => {
    const {code, text} = run({'_astro/notes.css': 'x'}, {}, [], {'_astro/notes.css': 'x'});
    expect(code).toBe(1);
    expect(text).toContain('public/_astro');
  });

  it('passes with other files in public/', () => {
    const {code} = run({}, {}, [], {'favicon.ico': 'x'});
    expect(code).toBe(0);
  });

  it('exits 2 when there is no build', () => {
    const out = spawnSync(process.execPath, [script, '--dist', '/nonexistent-parity-dist'], {
      encoding: 'utf8',
    });
    expect(out.status).toBe(2);
  });
});
