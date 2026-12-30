// The analytics slot. PostHog is on every page of a production build and never
// in `astro dev`; Cloudflare is off with no token, on every page with one.
// Builds the site twice into throwaway folders, so it does not depend on `dist/`.

import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, readdirSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
import {afterAll, beforeAll, describe, expect, it} from 'vitest';
import {site} from '../../src/site';

const root = fileURLToPath(new URL('../../', import.meta.url));
const astro = join(root, 'node_modules/astro/bin/astro.mjs');
const BEACON = 'static.cloudflareinsights.com/beacon.min.js';

const folders: string[] = [];
afterAll(() => {
  for (const folder of folders) rmSync(folder, {recursive: true, force: true});
});

/** Every file of one build, as text, by path. */
function build(token: string): Map<string, string> {
  const out = mkdtempSync(join(tmpdir(), 'analytics-'));
  folders.push(out);
  const run = spawnSync(process.execPath, [astro, 'build', '--outDir', out], {
    cwd: root,
    encoding: 'utf8',
    // Not process.env: Vitest puts DEV, PROD and MODE there, and the build
    // would take them as its own.
    env: {
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      NODE_ENV: 'production',
      SITE_ANALYTICS_TOKEN: token,
    },
  });
  if (run.status !== 0) throw new Error(run.stdout + run.stderr);
  const files = readdirSync(out, {recursive: true, withFileTypes: true})
    .filter((entry) => entry.isFile() && /\.(html|js)$/.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name));
  return new Map(files.map((file) => [file.slice(out.length + 1), readFileSync(file, 'utf8')]));
}

const pagesOf = (files: Map<string, string>) =>
  [...files].filter(
    ([path, text]) => path.endsWith('.html') && !text.includes('http-equiv="refresh"'),
  );

/** One page as `astro dev` serves it. Uses the API, so no dev server stays up. */
function devPage(): string {
  const script = `
    import {dev} from 'astro';
    const server = await dev({root: process.cwd(), logLevel: 'silent'});
    const response = await fetch(new URL('http://localhost:' + server.address.port));
    const text = await response.text();
    await server.stop();
    process.stdout.write(response.status + ' ' + text, () => process.exit(0));
  `;
  const run = spawnSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: root,
    encoding: 'utf8',
    timeout: 120_000,
    env: {PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: 'development'},
  });
  if (run.status !== 0 || !run.stdout.startsWith('200 ')) throw new Error(run.stdout + run.stderr);
  return run.stdout;
}

/** Runs a page's PostHog script. Nothing is loaded from the network. */
function runPostHog(page: string, doNotTrack: string | null = null) {
  const scripts = [...new JSDOM(page).window.document.querySelectorAll('head script')]
    .map((script) => script.textContent ?? '')
    .filter((code) => code.includes('posthog.init('));
  expect(scripts).toHaveLength(1);
  const {window} = new JSDOM('<head><script></script></head>', {runScripts: 'outside-only'});
  Object.defineProperty(window.navigator, 'doNotTrack', {value: doNotTrack});
  window.eval(scripts[0]!);
  return {
    queued: (window as unknown as {posthog?: {_i: [string, object][]}}).posthog?._i,
    library: window.document.querySelector<HTMLScriptElement>('script[src]')?.src,
  };
}

describe('PostHog in `astro dev`', () => {
  it('is not on the page', () => {
    const page = devPage();
    expect(page).toContain('<h1');
    expect(page).not.toContain('posthog.init');
    expect(page).not.toContain('i.posthog.com');
    expect(page).not.toContain(site.posthogKey);
  }, 150_000);
});

describe('with no token', () => {
  let files: Map<string, string>;
  beforeAll(() => {
    files = build('');
  }, 180_000);

  it('has pages', () => {
    expect(pagesOf(files).length).toBeGreaterThan(0);
  });

  it('starts PostHog once on every page, for pageviews and pageleaves only', () => {
    for (const [path, text] of pagesOf(files)) {
      expect(text.split('posthog.init('), path).toHaveLength(2);
    }
    const {queued, library} = runPostHog(files.get('index.html')!);
    const [key, options] = queued![0]!;
    expect(key).toBe(site.posthogKey);
    expect(library).toBe('https://us-assets.i.posthog.com/static/array.js');
    expect(options).toMatchObject({
      api_host: 'https://us.i.posthog.com',
      capture_pageview: true,
      capture_pageleave: true,
      autocapture: false,
      disable_session_recording: true,
      respect_dnt: true,
      persistence: 'localStorage+cookie',
    });
  });

  it('loads nothing for a Do Not Track browser', () => {
    expect(runPostHog(files.get('index.html')!, '1')).toEqual({queued: undefined, library: undefined});
  });

  it('captures resume PDF and mailto clicks via the delegated listener', () => {
    const scripts = [...new JSDOM(files.get('index.html')!).window.document.querySelectorAll('head script')]
      .map((script) => script.textContent ?? '')
      .filter((code) => code.includes('posthog.init('));
    expect(scripts).toHaveLength(1);
    const {window} = new JSDOM(
      '<head><script></script></head><body>' +
        '<a id="pdf" href="/assets/resume/SolomonSmithResume.pdf">Resume</a>' +
        '<a id="mail" href="mailto:solomonsmithdev@gmail.com">Email</a>' +
        '<a id="nav" href="/projects/">Work</a>' +
        '</body>',
      {runScripts: 'outside-only'},
    );
    Object.defineProperty(window.navigator, 'doNotTrack', {value: null});
    window.eval(scripts[0]!);
    const captured: string[] = [];
    (window as unknown as {posthog: {capture: (event: string) => void}}).posthog.capture = (event: string) =>
      captured.push(event);
    window.document.getElementById('pdf')!.dispatchEvent(new window.MouseEvent('click', {bubbles: true}));
    window.document.getElementById('mail')!.dispatchEvent(new window.MouseEvent('click', {bubbles: true}));
    window.document.getElementById('nav')!.dispatchEvent(new window.MouseEvent('click', {bubbles: true}));
    expect(captured).toEqual(['resume-download', 'email-click']);
  });

  it('has no Cloudflare script anywhere in the build', () => {
    for (const [path, text] of files) {
      expect(text, path).not.toContain('cloudflareinsights');
      expect(text, path).not.toContain('data-cf-beacon');
      // The disabled Plausible tag of the Jekyll layout did not come across.
      // (The word "plausible" is in the page copy, so match the service.)
      expect(text, path).not.toContain('plausible.io');
    }
  });
});

describe('with a token', () => {
  let files: Map<string, string>;
  beforeAll(() => {
    files = build('dummy-token-123');
  }, 180_000);

  it('puts one Cloudflare script, with the token, in the head of every page', () => {
    const pages = pagesOf(files);
    expect(pages.length).toBeGreaterThan(0);
    for (const [path, text] of pages) {
      expect(text.split(BEACON), path).toHaveLength(2);
      const head = text.slice(0, text.indexOf('</head>'));
      expect(head, path).toContain(
        `<script type="module" src="https://${BEACON}" data-cf-beacon="{&quot;token&quot;:&quot;dummy-token-123&quot;}"></script>`,
      );
    }
  });
});
