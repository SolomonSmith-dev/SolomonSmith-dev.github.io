// Content entries match the schema, and content follows the site rules.

import {cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parse} from 'yaml';
import {describe, expect, it} from 'vitest';
import {projectSchema, statesValue} from '../../src/content/schema';
import {STATIC_FILES} from '../../src/integrations/static-files.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const projectsDir = join(root, 'src/content/projects');

const SLUGS = [
  'agentic-engineering-os',
  'arda',
  'courtrules',
  'docmind',
  'phishguard',
  'sentinel',
  'soc-triage-ai',
];

function frontmatter(file: string): Record<string, unknown> {
  const text = readFileSync(file, 'utf8');
  const m = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (!m) throw new Error(`No front matter in ${file}`);
  return parse(m[1]) as Record<string, unknown>;
}

const entry = (slug: string) => frontmatter(join(projectsDir, `${slug}.md`));
const files = readdirSync(projectsDir).filter((f) => f.endsWith('.md'));

describe('project entries', () => {
  it('are the seven projects', () => {
    expect(files.sort()).toEqual(SLUGS.map((s) => `${s}.md`));
  });

  for (const f of files) {
    it(`${f} matches the project schema`, () => {
      const result = projectSchema.safeParse(frontmatter(join(projectsDir, f)));
      expect(result.success, JSON.stringify(result.error?.issues)).toBe(true);
    });
  }

  it('have a distinct order, 1 to 7', () => {
    const orders = SLUGS.map((s) => projectSchema.parse(entry(s)).order).sort((a, b) => a - b);
    expect(orders).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  for (const field of ['title', 'heading', 'lede', 'description', 'order', 'status', 'stack', 'result', 'evidence']) {
    it(`the schema rejects an entry with no ${field}`, () => {
      const data = entry('phishguard');
      delete data[field];
      expect(projectSchema.safeParse(data).success).toBe(false);
    });
  }

  for (const field of ['value', 'label']) {
    it(`the schema rejects a result with no ${field}`, () => {
      const data = entry('phishguard');
      const result = {...(data.result as Record<string, string>)};
      delete result[field];
      expect(projectSchema.safeParse({...data, result}).success).toBe(false);
    });
  }

  it('the schema rejects a blank heading', () => {
    const data = entry('phishguard');
    expect(projectSchema.safeParse({...data, heading: ''}).success).toBe(false);
    expect(projectSchema.safeParse({...data, heading: '   '}).success).toBe(false);
  });

  it('the schema rejects a result number that no evidence row states', () => {
    const data = entry('arda');
    const result = data.result as Record<string, string>;
    // 608 is the count in draft PR #22; 57 is only part of "577".
    for (const value of ['608', '57']) {
      expect(projectSchema.safeParse({...data, result: {...result, value}}).success, value).toBe(false);
    }
  });

  it('take the result source from the evidence row that states the number', () => {
    for (const slug of SLUGS) {
      const raw = entry(slug).result as Record<string, string>;
      expect(Object.keys(raw).sort(), slug).toEqual(['label', 'value']);
      const {result, evidence} = projectSchema.parse(entry(slug));
      expect(evidence.filter((row) => row.reproduce === result.source).length, slug).toBeGreaterThan(0);
    }
    expect(projectSchema.parse(entry('arda')).result.source).toContain('uv run pytest tests/ -q');
  });

  it('the schema rejects a second copy of the source, or a number in two rows', () => {
    const data = entry('arda');
    const result = data.result as Record<string, string>;
    expect(projectSchema.safeParse({...data, result: {...result, source: 'x'}}).success).toBe(false);
    const evidence = data.evidence as {result: string; reproduce: string}[];
    expect(projectSchema.safeParse({...data, evidence: [...evidence, evidence[0]]}).success).toBe(false);
  });

  it('matches whole numbers only', () => {
    expect(statesValue('113 passed', '113')).toBe(true);
    expect(statesValue('Test AUC 0.9943', '0.9943')).toBe(true);
    expect(statesValue('1,653 judges', '1,653')).toBe(true);
    expect(statesValue('76 of 100 passing, live', '76 of 100')).toBe(true);
    expect(statesValue('1,653 judges', '653')).toBe(false);
    expect(statesValue('Test AUC 0.9943', '9943')).toBe(false);
    expect(statesValue('1130 passed', '113')).toBe(false);
  });
});

// The build itself must fail on a bad entry, not only the schema in a test.
describe('astro build', () => {
  function buildWith(edit: (arda: string) => string) {
    const dir = mkdtempSync(join(tmpdir(), 'site-build-'));
    try {
      // The build copies the fixed-address files from the repo root.
      for (const f of ['src', 'assets', 'astro.config.mjs', 'stylex.plugin.mjs', 'package.json', 'tsconfig.json', ...STATIC_FILES]) {
        cpSync(join(root, f), join(dir, f), {recursive: true});
      }
      // Link each package, not node_modules itself: Astro and Vite keep their
      // caches in node_modules/.astro and .vite, and a shared cache could skip
      // the schema check or leave the broken entry behind.
      mkdirSync(join(dir, 'node_modules'));
      for (const name of readdirSync(join(root, 'node_modules')).filter((n) => !n.startsWith('.'))) {
        symlinkSync(join(root, 'node_modules', name), join(dir, 'node_modules', name));
      }
      const arda = join(dir, 'src/content/projects/arda.md');
      writeFileSync(arda, edit(readFileSync(arda, 'utf8')));
      const run = spawnSync(process.execPath, [join(root, 'node_modules/astro/bin/astro.mjs'), 'build'], {
        cwd: dir,
        encoding: 'utf8',
        env: {...process.env, ASTRO_TELEMETRY_DISABLED: '1'},
      });
      return {status: run.status, output: `${run.stdout}\n${run.stderr}`};
    } finally {
      rmSync(dir, {recursive: true, force: true});
    }
  }

  it('passes on the entries as they are', () => {
    const run = buildWith((text) => text);
    expect(run.status, run.output).toBe(0);
  });

  it('fails when a project lacks its result', () => {
    const run = buildWith((text) => text.replace(/^result:\n(  .*\n)+/m, ''));
    expect(run.status).not.toBe(0);
    expect(run.output).toMatch(/arda[\s\S]*result/);
  });
});

describe('content rules (CLAUDE.md)', () => {
  it('has no em dashes in site source or content', () => {
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, {withFileTypes: true})) {
        const p = join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.(md|tsx?|astro|css)$/.test(e.name)) {
          const text = readFileSync(p, 'utf8');
          // Files written by `astryx theme build` carry its own header comment.
          if (text.includes('@generated by `astryx theme build`')) continue;
          if (text.includes('—')) hits.push(p);
        }
      }
    };
    walk(join(root, 'src'));
    expect(hits).toEqual([]);
  });

  // The Jekyll pages are the reviewed source for these facts until #33.
  for (const slug of SLUGS) {
    it(`${slug}: evidence rows and prose are the Jekyll page's, word for word`, () => {
      const jekyll = readFileSync(join(root, `_projects/${slug}.md`), 'utf8');
      const data = projectSchema.parse(entry(slug));
      const rows = data.evidence.map((r) => `| ${r.result} | ${r.reproduce} |`).join('\n');
      expect(jekyll).toContain(`| Number | ${data.evidenceSourceHeading} |\n|---|---|\n${rows}\n{: .evidence}\n`);
      for (const block of [data.evidenceIntro, data.evidenceNotes]) {
        if (block) expect(jekyll).toContain(block.trim());
      }
      const body = readFileSync(join(projectsDir, `${slug}.md`), 'utf8').split(/\n---\n/)[1].trim();
      expect(jekyll).toContain(body);
    });
  }
});
