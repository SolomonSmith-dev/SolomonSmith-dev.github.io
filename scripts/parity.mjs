#!/usr/bin/env node
// Is every address the live site serves still in the build, and nothing that
// should not be? Run after `npm run build`.
//
//   node scripts/parity.mjs [--strict] [--dist dir] [--manifest file] [--public dir]
//
// The list is scripts/parity-manifest.json. An address under "pending" belongs
// to a ticket that has not landed yet: missing is reported, not failed.
// --strict ignores "pending". The deploy and the pull request check use it.
//
// Exit codes: 0 ok, 1 something is missing or leaked, 2 cannot run.

import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
import {join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));

function cannotRun(message) {
  console.error(`parity: ${message}`);
  process.exit(2);
}

function setUp() {
  try {
    const {values} = parseArgs({
      options: {
        strict: {type: 'boolean', default: false},
        dist: {type: 'string', default: here('../dist')},
        manifest: {type: 'string', default: here('./parity-manifest.json')},
        // Astro's public folder, copied into the build as it is.
        public: {type: 'string', default: here('../public')},
      },
    });
    return {...values, list: JSON.parse(readFileSync(values.manifest, 'utf8'))};
  } catch (error) {
    cannotRun(error.message);
  }
}

const values = setUp();
const dist = values.dist;
if (!existsSync(dist)) cannotRun(`no build at ${dist}. Run \`npm run build\` first.`);

const {origin, addresses, files, redirects, notInSitemap, pending} = values.list;
for (const address of pending) {
  if (!addresses.includes(address)) cannotRun(`pending entry ${address} is not in "addresses"`);
}
const mayBeMissing = new Set(values.strict ? [] : pending);

const failures = [];
const notes = [];
const fail = (message) => failures.push(message);

// "/" -> index.html, "/about/" -> about/index.html, "/404.html" -> 404.html
const fileFor = (address) =>
  (address.endsWith('/') ? `${address}index.html` : address).replace(/^\//, '');
const addressFor = (path) => `/${path}`.replace(/\/index\.html$/, '/');
const isFile = (path) => existsSync(join(dist, path)) && statSync(join(dist, path)).isFile();
const read = (path) => readFileSync(join(dist, path), 'utf8');

const built = readdirSync(dist, {recursive: true, withFileTypes: true})
  .filter((entry) => !entry.isDirectory())
  .map((entry) => relative(dist, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
  .sort();

// 1. Every live address and required file is there.
for (const address of addresses) {
  const present = isFile(fileFor(address));
  if (present && pending.includes(address)) {
    notes.push(`${address} is built now: remove it from "pending"`);
  }
  if (present) continue;
  if (mayBeMissing.has(address)) notes.push(`pending ${address}`);
  else fail(`missing page ${address}`);
}
for (const file of files) {
  const path = fileFor(file);
  if (!isFile(path) || statSync(join(dist, path)).size === 0) fail(`missing file ${file}`);
}
if (isFile('CNAME') && read('CNAME').trim() !== new URL(origin).host) {
  fail(`CNAME does not say ${new URL(origin).host}`);
}

// 2. Old addresses redirect.
for (const [from, to] of Object.entries(redirects)) {
  const path = fileFor(from);
  if (!isFile(path)) {
    fail(`missing redirect ${from}`);
    continue;
  }
  const html = read(path);
  if (!html.includes(`url=${to}"`) || !html.includes(`href="${origin}${to}"`)) {
    fail(`redirect ${from} does not point to ${to}`);
  }
}

// 3. Nothing from the repository is published. This is an allow list: the files
// named in the manifest, the build's own output under _astro/, and pages
// (HTML outside assets/ and _astro/). So a new file at a fixed address, which
// is anything under assets/, needs a manifest line.
const BUILD_OUTPUT = new Set('js css woff woff2 png jpg jpeg webp avif gif svg ico'.split(' '));
// Folders of this repository that must never be a part of the site.
const REPO_FOLDERS = new Set(
  'tests scripts src docs node_modules vendor _data _posts _projects _includes _layouts _sass'.split(' '),
);
// Repository notes. Jekyll rendered CONTEXT.md to /CONTEXT.html on the live site.
const REPO_DOCS = new Set(['context', 'claude', 'agents', 'readme']);
const listed = new Set(files.map(fileFor));

function isAllowed(path) {
  const parts = path.split('/');
  const name = parts.at(-1).toLowerCase();
  const dot = name.lastIndexOf('.');
  const stem = dot > 0 ? name.slice(0, dot) : name;
  const extension = dot > 0 ? name.slice(dot + 1) : '';
  if (REPO_DOCS.has(stem) || /\.(test|spec)\.[cm]?[jt]sx?$/.test(name)) return false;
  // A page may have any slug below the top folder; a file may not sit in a
  // repository folder at any depth.
  const folders = extension === 'html' ? parts.slice(0, 1) : parts.slice(0, -1);
  if (folders.some((folder) => REPO_FOLDERS.has(folder.toLowerCase()))) return false;
  if (listed.has(path)) return true;
  if (parts.length > 1 && parts[0] === 'assets') return false;
  if (parts.length > 1 && parts[0] === '_astro') return BUILD_OUTPUT.has(extension);
  return extension === 'html';
}
for (const path of built) {
  if (!isAllowed(path)) fail(`repo file in the build: ${path}`);
}
// The rule above trusts _astro/ as build output. Astro copies public/ into the
// build unchanged, so a file in public/_astro/ would pass as build output.
if (existsSync(join(values.public, '_astro'))) {
  fail('public/_astro exists: only the build may write _astro/');
}

// 4. The sitemap lists every page and only things that are built.
const isStub = (html) => /<meta http-equiv="refresh"/i.test(html);
const isNoindex = (html) => /<meta name="robots" content="noindex/i.test(html);
if (isFile('sitemap.xml')) {
  const locations = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  for (const location of locations) {
    const path = location.startsWith(`${origin}/`) ? location.slice(origin.length) : null;
    if (!path || !isFile(fileFor(path))) fail(`sitemap lists ${location}, which is not built`);
  }
  for (const path of built.filter((p) => p.endsWith('.html'))) {
    const address = addressFor(path);
    if (notInSitemap.includes(address)) {
      if (locations.includes(origin + address)) fail(`sitemap must not list ${address}`);
      continue;
    }
    const html = read(path);
    if (isStub(html) || isNoindex(html)) continue;
    if (!locations.includes(origin + address)) fail(`sitemap does not list ${address}`);
  }
}
// A page that only sends the visitor on is left out of the sitemap, so it must
// be one the manifest knows.
for (const path of built.filter((p) => p.endsWith('.html'))) {
  const address = addressFor(path);
  if (isStub(read(path)) && !Object.hasOwn(redirects, address) && !addresses.includes(address)) {
    fail(`redirect page at an address the manifest does not name: ${address}`);
  }
}

// 5. The feed has an entry for every post, and no entry for a post that is gone.
if (isFile('feed.xml')) {
  const links = [...read('feed.xml').matchAll(/<link href="([^"]+)" rel="alternate"/g)]
    .map((m) => m[1].slice(origin.length))
    .filter((address) => address.startsWith('/blog/') && address !== '/blog/');
  for (const path of built) {
    const post = /^blog\/[^/]+\/index\.html$/.test(path) ? addressFor(path) : null;
    if (post && !links.includes(post) && !isStub(read(path)) && !isNoindex(read(path))) {
      fail(`feed has no entry for ${post}`);
    }
  }
  for (const address of links) {
    if (!isFile(fileFor(address)) && !mayBeMissing.has(address)) {
      fail(`feed links to ${address}, which is not built`);
    }
  }
}

for (const note of notes) console.log(`note: ${note}`);
if (failures.length > 0) {
  for (const failure of failures) console.error(`FAIL: ${failure}`);
  console.error(`parity: ${failures.length} failure(s)`);
  process.exit(1);
}
const waiting = addresses.filter((a) => mayBeMissing.has(a) && !isFile(fileFor(a))).length;
console.log(
  `parity: ok. ${addresses.length - waiting} of ${addresses.length} pages, ${files.length} files, ` +
    `${Object.keys(redirects).length} redirects, ${waiting} pending${values.strict ? ' (strict)' : ''}`,
);
