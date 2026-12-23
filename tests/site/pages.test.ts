// The plain pages in the built output, as a visitor's browser receives them.
// Run `npm run build` first; CI runs the build before the tests.

import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {runInNewContext} from 'node:vm';
import {JSDOM} from 'jsdom';
import {describe, expect, it} from 'vitest';
import {withoutSentry} from './sentryScript';

const root = fileURLToPath(new URL('../../', import.meta.url));
const dist = join(root, 'dist');

/** Address -> the built file GitHub Pages serves for it. */
const PAGES: Record<string, string> = {
  '/about/': 'about/index.html',
  '/blog/': 'blog/index.html',
  '/blog/building-soc-triage-copilot/': 'blog/building-soc-triage-copilot/index.html',
  '/blog/solomon-loop/': 'blog/solomon-loop/index.html',
  '/resume/': 'resume/index.html',
  '/log/': 'log/index.html',
  // GitHub Pages serves 404.html for any unknown address.
  '/404.html': '404.html',
};

function read(file: string): string {
  const path = join(dist, file);
  if (!existsSync(path)) throw new Error(`dist/${file} is missing. Run \`npm run build\` first.`);
  return readFileSync(path, 'utf8');
}

function documentOf(address: string): Document {
  return new JSDOM(read(PAGES[address])).window.document;
}

const INLINE = new Set(['A', 'SPAN', 'STRONG', 'EM', 'CODE', 'TIME', 'B', 'I']);

/** The words a reader sees in an element. Commas and middle dots only separate fields. */
function words(node: Node): string[] {
  let out = '';
  const walk = (n: Node) => {
    if (n.nodeType === 3) {
      out += n.textContent;
      return;
    }
    if (n.nodeType !== 1) return;
    const el = n as Element;
    if (['SCRIPT', 'STYLE', 'TEMPLATE'].includes(el.tagName)) return;
    // Two links that touch are two buttons in a row, with a gap on screen.
    const block = !INLINE.has(el.tagName) || (el.tagName === 'A' && el.previousSibling?.nodeName === 'A');
    if (block) out += ' ';
    el.childNodes.forEach(walk);
    if (block) out += ' ';
  };
  walk(node);
  return out
    .replace(/[·,]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

describe('every plain page', () => {
  for (const address of Object.keys(PAGES)) {
    it(`${address} is built in the site shell with one h1`, () => {
      const doc = documentOf(address);
      expect(doc.querySelectorAll('h1')).toHaveLength(1);
      expect(doc.querySelector('main#main h1')).not.toBeNull();
      expect(doc.querySelector('a[href="#main"]')).not.toBeNull();
      expect(doc.title).toContain('Solomon Smith');
      expect(doc.querySelector('meta[name="description"]')?.getAttribute('content')).toBeTruthy();
    });

    it(`${address} ships no JavaScript beyond the shell`, () => {
      const html = read(PAGES[address]);
      const islands = html.match(/<astro-island\b/g) ?? [];
      expect(islands).toHaveLength(1);
      expect(html).toMatch(/component-url="\/_astro\/ThemeToggle\.[^"]+\.js"/);
      expect(withoutSentry(html).match(/<script[^>]+src=/g) ?? []).toHaveLength(0);
      // Inline scripts: only the ones the shell itself carries.
      const scripts = (h: string) =>
        [...new JSDOM(h).window.document.querySelectorAll('script:not([type="application/ld+json"])')]
          .map((s) => s.textContent)
          .sort();
      expect(scripts(html)).toEqual(scripts(read('projects/phishguard/index.html')));
    });
  }

  it('marks the nav item for its own page as current', () => {
    for (const [address, label] of [['/about/', 'About'], ['/resume/', 'Resume'], ['/blog/', 'Writing']]) {
      const current = documentOf(address).querySelectorAll('[aria-current="page"]');
      expect(current.length, address).toBeGreaterThan(0);
      for (const el of current) expect(el.textContent).toContain(label);
    }
  });
});

describe('about page', () => {
  it('names Forward Deployed Engineer as the target role', () => {
    const text = documentOf('/about/').querySelector('main')!.textContent!;
    expect(text).toContain('Full-time Forward Deployed Engineer and AI/ML engineering roles starting January 2027');
    expect(text).not.toContain('AI/ML and backend engineering roles');
  });

  it('opens on the core line as its one heading', () => {
    expect(documentOf('/about/').querySelector('main h1')!.textContent).toBe(
      "In a kitchen, nothing leaves the pass until it's right. I build AI the same way: it quotes its source or it refuses.",
    );
  });

  it('says the core line once', () => {
    const main = documentOf('/about/').querySelector('main')!.textContent!;
    expect(main.split("In a kitchen, nothing leaves the pass until it's right. I build AI the same way: it quotes its source or it refuses.")).toHaveLength(2);
  });

  it('still says who he is in the title, the description and the link preview', () => {
    const doc = documentOf('/about/');
    const content = (selector: string) => doc.querySelector(selector)!.getAttribute('content');
    expect(doc.title).toBe('About: Solomon Smith');
    expect(content('meta[property="og:title"]')).toBe(doc.title);
    for (const selector of ['meta[name="description"]', 'meta[property="og:description"]']) {
      expect(content(selector)).toContain('Solomon Smith, Forward Deployed Engineer');
    }
  });

  it('puts the kitchen before how he works', () => {
    const headings = [...documentOf('/about/').querySelectorAll('main h2')].map((h) => h.textContent);
    expect(headings).toEqual(['Before engineering', 'How I work', "What I'm looking for", 'Education']);
  });

  it('keeps engineering work out of the kitchen section', () => {
    const main = documentOf('/about/').querySelector('main')!;
    const [before, how] = [...main.querySelectorAll('h2')];
    // The Markdown blocks are siblings: the kitchen paragraph is the only one
    // between the two headings, with no divider.
    expect(before.nextElementSibling!.textContent).toContain('professional kitchens');
    expect(before.nextElementSibling!.nextElementSibling).toBe(how);
    // The two introductory paragraphs open "How I work", above its points.
    const text = main.textContent!;
    const order = ['How I work', 'I build LLM-backed features', "I'm a founding engineer", 'Measure first.'];
    const positions = order.map((part) => text.indexOf(part));
    expect(positions).not.toContain(-1);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it('ends How I work with the values line, said once', () => {
    const main = documentOf('/about/').querySelector('main')!;
    const line = "I don't build weapons or mass surveillance.";
    const text = main.textContent!;
    expect(text.split(line)).toHaveLength(2);
    // The last thing in "How I work": right before the next heading.
    const next = [...main.querySelectorAll('h2')].find((h) => h.textContent === "What I'm looking for")!;
    expect(next.previousElementSibling!.textContent).toBe(line);
  });

  it('still says the degree is expected', () => {
    expect(documentOf('/about/').querySelector('main')!.textContent).toContain('Expected December 2026');
  });

  it('shows the portrait with its alt text', () => {
    const img = documentOf('/about/').querySelector('main img')!;
    expect(img.getAttribute('alt')).toBe('Portrait of Solomon Smith');
    expect(existsSync(join(dist, img.getAttribute('src')!))).toBe(true);
  });
});

describe('blog', () => {
  it('lists every post, with the two migrated ones newest first and dated', () => {
    const rows = [...documentOf('/blog/').querySelectorAll('main li')].map((li) => [
      li.querySelector('h2 a')!.getAttribute('href'),
      li.querySelector('time')!.textContent,
    ]);
    const files = readdirSync(join(root, 'src/content/posts'));
    expect(rows.map(([href]) => href).sort()).toEqual(
      files.map((file) => `/blog/${file.replace(/\.md$/, '')}/`).sort(),
    );
    const migrated = ['/blog/solomon-loop/', '/blog/building-soc-triage-copilot/'];
    expect(rows.filter(([href]) => migrated.includes(href!))).toEqual([
      [migrated[0], 'Nov 3, 2026'],
      [migrated[1], 'Apr 30, 2026'],
    ]);
  });

  it('shows each post with its title, date, headings and a way back', () => {
    const doc = documentOf('/blog/building-soc-triage-copilot/');
    expect(doc.querySelector('h1')!.textContent).toBe('Building a SOC Triage Copilot: AI-Assisted Security Alert Triage');
    expect(doc.querySelector('main time')!.textContent).toBe('April 30, 2026');
    expect([...doc.querySelectorAll('main h2')].map((h) => h.textContent)).toEqual([
      'The core problem',
      'Architecture overview',
      'Decisions worth explaining',
      'Test structure',
      "What's next",
    ]);
    expect(doc.querySelector('main a[href="/blog/"]')!.textContent).toContain('All writing');
    expect(documentOf('/blog/solomon-loop/').querySelector('main time')!.textContent).toBe('November 3, 2026');
  });

  it('renders code blocks as text, with no button that needs script', () => {
    const doc = documentOf('/blog/solomon-loop/');
    const code = [...doc.querySelectorAll('main pre')].map((p) => p.textContent).join('\n');
    expect(code).toContain('/solomon-loop:run docs/plans/your-plan.md');
    expect(doc.querySelectorAll('main button')).toHaveLength(0);
  });
});

describe('resume page', () => {
  it('has no Liquid tags', () => {
    const html = read(PAGES['/resume/']);
    expect(html).not.toContain('{%');
    expect(html).not.toContain('{{');
  });

  // That the generator says what the old one said is tested in
  // tests/test_resume_md.py. This follows the content, so a resume sync passes.
  it('shows the Jekyll header, then every word of the generated content, in order', () => {
    type Entry = {title: string; org?: string; meta?: string; notes: string[]; bullets: string[]};
    type Section = {title: string; entries?: Entry[]; groups?: Array<{category: string; items: string[]}>};
    const resume: {tagline: string[]; contact: Array<{text: string}>; sections: Section[]} = JSON.parse(
      readFileSync(join(root, 'src/content/resume/resume.json'), 'utf8'),
    );
    const front = readFileSync(join(root, 'tests/fixtures/resume/before-page.md'), 'utf8').split('\n---\n')[0];
    const field = (name: string) => new RegExp(`^${name}: "(.*)"$`, 'm').exec(front)![1];
    const buttons = ['Download PDF', 'Email me'];
    const expected = [
      field('eyebrow'),
      field('heading'),
      field('lede'),
      ...buttons,
      ...resume.tagline,
      ...resume.contact.map((c) => c.text),
      ...resume.sections.flatMap((s) => [
        s.title,
        ...(s.entries ?? []).flatMap((e) => [e.title, e.org ?? '', e.meta ?? '', ...e.notes, ...e.bullets]),
        ...(s.groups ?? []).flatMap((g) => [g.category, ...g.items]),
      ]),
      ...buttons,
    ];
    const shown = words(documentOf('/resume/').querySelector('main')!);
    expect(shown).toEqual(expected.join(' ').replace(/[·,]/g, ' ').split(/\s+/).filter(Boolean));
  });

  it('links the PDF and every address in the generated content', () => {
    const resume: {
      contact: Array<{url?: string}>;
      sections: Array<{entries?: Array<{url?: string}>}>;
    } = JSON.parse(readFileSync(join(root, 'src/content/resume/resume.json'), 'utf8'));
    const urls = [...resume.contact, ...resume.sections.flatMap((s) => s.entries ?? [])]
      .map((item) => item.url)
      .filter(Boolean);
    expect(urls.length).toBeGreaterThan(0);
    const hrefs = [...documentOf('/resume/').querySelectorAll('main a')].map((a) => a.getAttribute('href'));
    for (const href of ['/assets/resume/SolomonSmithResume.pdf', ...urls]) {
      expect(hrefs).toContain(href);
    }
  });
});

describe('log page', () => {
  type Week = {
    week_start: string;
    totals: {commits: number; repos: number};
    repos: Array<{name: string}>;
  };
  const weeks: Week[] = JSON.parse(readFileSync(join(root, 'src/data/activity_log.json'), 'utf8'));

  it('shows every week in the activity data, newest first, with its repos', () => {
    const doc = documentOf('/log/');
    const sections = [...doc.querySelectorAll('main section[aria-labelledby^="week-"]')];
    expect(sections.map((s) => s.getAttribute('aria-labelledby'))).toEqual(
      weeks.map((w) => `week-${w.week_start}`),
    );
    weeks.forEach((week, i) => {
      const text = sections[i].textContent!;
      if (week.totals.repos === 0) {
        expect(text).toContain('No GitHub activity this week.');
        return;
      }
      expect(text).toContain(`${week.totals.commits} commit`);
      for (const repo of week.repos) expect(text).toContain(repo.name);
    });
  });

  it('says where the counts come from', () => {
    expect(documentOf('/log/').querySelector('main')!.textContent).toContain(
      "Commits are counted on each repo's default branch. Private repos are shown as totals only.",
    );
  });
});

describe('not-found page', () => {
  it('says so and offers the way home and to the work', () => {
    const doc = documentOf('/404.html');
    expect(doc.querySelector('h1')!.textContent).toBe('Off the menu.');
    const hrefs = [...doc.querySelectorAll('main a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['/', '/projects/']);
  });
});

describe('card address', () => {
  const html = () => read('card/index.html');

  function redirectFor(search: string, hash: string): string {
    const doc = new JSDOM(withoutSentry(html())).window.document;
    const scripts = [...doc.querySelectorAll('script')];
    expect(scripts).toHaveLength(1);
    let target = '';
    runInNewContext(scripts[0].textContent!, {
      location: {search, hash, replace: (url: string) => (target = url)},
    });
    return target;
  }

  it('redirects to the card site and keeps the query and the hash', () => {
    expect(redirectFor('?ref=qr&x=1', '#save')).toBe('https://card.solomonsmith.dev/?ref=qr&x=1#save');
    expect(redirectFor('', '')).toBe('https://card.solomonsmith.dev/');
  });

  it('still redirects without script and is not indexed', () => {
    const doc = new JSDOM(html()).window.document;
    expect(doc.querySelector('meta[http-equiv="refresh"]')!.getAttribute('content')).toBe(
      '0; url=https://card.solomonsmith.dev/',
    );
    expect(doc.querySelector('meta[name="robots"]')!.getAttribute('content')).toBe('noindex');
    expect(doc.querySelector('link[rel="canonical"]')!.getAttribute('href')).toBe('https://card.solomonsmith.dev/');
    expect(doc.querySelector('a')!.getAttribute('href')).toBe('https://card.solomonsmith.dev/');
    expect(html()).not.toContain('astro-island');
  });
});
