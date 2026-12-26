// /feed.xml is valid Atom (RFC 4287): the schema through xmllint, then the
// rules a schema cannot say. Needs `npm run build` first.

import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
import {describe, expect, it} from 'vitest';
import {atomFeed, type FeedPost} from '../../src/lib/atom';

const schema = fileURLToPath(new URL('./atom.rng', import.meta.url));
const built = fileURLToPath(new URL('../../dist/feed.xml', import.meta.url));
const ATOM = 'http://www.w3.org/2005/Atom';

function validate(xml: string) {
  const folder = mkdtempSync(join(tmpdir(), 'atom-'));
  const file = join(folder, 'feed.xml');
  writeFileSync(file, xml);
  const out = spawnSync('xmllint', ['--noout', '--relaxng', schema, file], {encoding: 'utf8'});
  rmSync(folder, {recursive: true, force: true});
  if (out.error) throw out.error;
  return {code: out.status, text: out.stderr};
}

const parse = (xml: string) =>
  new new JSDOM('').window.DOMParser().parseFromString(xml, 'application/xml');

const children = (parent: Element, name: string) =>
  [...parent.children].filter((c) => c.namespaceURI === ATOM && c.localName === name);
const textOf = (parent: Element, name: string) => children(parent, name)[0]?.textContent;

describe('the built feed', () => {
  const xml = readFileSync(built, 'utf8');
  const feed = parse(xml).documentElement;
  const entries = children(feed, 'entry');

  it('passes the RFC 4287 schema', () => {
    const {code, text} = validate(xml);
    expect(text).toContain('validates');
    expect(code).toBe(0);
  });

  it('has an author, a self link and unique entry ids', () => {
    expect(children(feed, 'author')).toHaveLength(1);
    const self = children(feed, 'link').find((l) => l.getAttribute('rel') === 'self');
    expect(self?.getAttribute('href')).toBe('https://solomonsmith.dev/feed.xml');
    expect(textOf(feed, 'id')).toBe('https://solomonsmith.dev/feed.xml');
    const ids = entries.map((e) => textOf(e, 'id'));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('keeps the entry ids of the Jekyll feed, so readers see no duplicates', () => {
    const jekyll = [
      'https://solomonsmith.dev/blog/solomon-loop',
      'https://solomonsmith.dev/blog/building-soc-triage-copilot',
    ];
    const ids = entries.map((e) => textOf(e, 'id')!);
    expect(ids.filter((id) => jekyll.includes(id))).toEqual(jekyll);
  });

  it('gives every entry its page, its date and its full body', () => {
    const entry = (slug: string) =>
      entries.find((e) => textOf(e, 'id') === `https://solomonsmith.dev/blog/${slug}`);
    const newer = entry('solomon-loop');
    const older = entry('building-soc-triage-copilot');
    expect(children(newer!, 'link')[0]?.getAttribute('href')).toBe(
      'https://solomonsmith.dev/blog/solomon-loop/',
    );
    // 2026-11-03 00:30 -0800 and 2026-04-30 10:00 -0700 in the post files.
    expect(textOf(newer!, 'published')).toBe('2026-11-03T08:30:00.000Z');
    expect(textOf(older!, 'published')).toBe('2026-04-30T17:00:00.000Z');
    const published = entries.map((e) => textOf(e, 'published')!);
    expect(textOf(feed, 'updated')).toBe([...published].sort().at(-1));
    expect(textOf(older!, 'content')).toContain('<h2');
    expect(textOf(older!, 'content')).toContain('Security operations centers drown in alerts.');
  });
});

describe('atomFeed', () => {
  const site = {
    origin: 'https://example.test',
    title: 'A & B',
    subtitle: '<sub>',
    email: 'a@example.test',
  };
  const post: FeedPost = {
    slug: 'a-post',
    title: 'Quotes " and <tags> & more',
    description: 'd',
    date: new Date('2026-01-02T03:04:05Z'),
    categories: ['a"b'],
    html: '<p>x ]]> y &amp; z\u0007</p>',
  };

  it('escapes what it is given and stays valid', () => {
    const xml = atomFeed(site, [post]);
    expect(validate(xml).code).toBe(0);
    const entry = children(parse(xml).documentElement, 'entry')[0]!;
    expect(textOf(entry, 'title')).toBe('Quotes " and <tags> & more');
    expect(textOf(entry, 'content')).toBe('<p>x ]]> y &amp; z</p>');
  });

  it('refuses to write a feed with no posts', () => {
    expect(() => atomFeed(site, [])).toThrow(/no posts/);
  });

  it('is checked by a schema that can fail', () => {
    const xml = atomFeed(site, [post]);
    expect(validate(xml.replace(/<updated>[^<]*<\/updated>/, '')).code).not.toBe(0);
    expect(validate(xml.replace('2026-01-02T03:04:05.000Z', 'yesterday')).code).not.toBe(0);
  });
});
