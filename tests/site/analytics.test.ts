// The analytics slot: off with no token, on every page with one. Builds the
// site twice into throwaway folders, so it does not depend on `dist/`.

import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, readdirSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {afterAll, beforeAll, describe, expect, it} from 'vitest';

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

describe('with no token', () => {
  let files: Map<string, string>;
  beforeAll(() => {
    files = build('');
  }, 180_000);

  it('has pages', () => {
    expect(pagesOf(files).length).toBeGreaterThan(0);
  });

  it('has no analytics script anywhere in the build', () => {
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
