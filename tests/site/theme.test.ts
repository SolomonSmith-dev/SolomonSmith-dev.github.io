// The A3sthetic theme: contrast limits and full token coverage.

import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {contrast} from '../../src/lib/color';
import {colorTokens, effectTokens, hueText, palette, pigments, status} from '../../src/themes/a3sthetic/tokens';

const modes = ['light', 'dark'] as const;

describe('contrast (WCAG AA)', () => {
  for (const mode of modes) {
    const p = palette[mode];
    const i = mode === 'light' ? 0 : 1;

    it(`${mode}: strong border is at least 3:1 on bg, surface and surface-2`, () => {
      for (const bg of [p.bg, p.surface, p.surface2]) {
        expect(contrast(p.borderStrong, bg)).toBeGreaterThanOrEqual(3);
      }
    });

    it(`${mode}: tertiary text is at least 4.5:1 on bg, surface and surface-2`, () => {
      for (const bg of [p.bg, p.surface, p.surface2]) {
        expect(contrast(p.text3, bg)).toBeGreaterThanOrEqual(4.5);
      }
    });

    it(`${mode}: text, secondary text and accent are at least 4.5:1 on every surface`, () => {
      for (const fg of [p.text, p.text2, p.accent]) {
        for (const bg of [p.bg, p.surface, p.surface2]) {
          expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
        }
      }
    });

    it(`${mode}: text on the accent fill and on its soft tint is at least 4.5:1`, () => {
      expect(contrast(p.onAccent, p.accent)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(p.accent, p.accentSoft)).toBeGreaterThanOrEqual(4.5);
    });

    it(`${mode}: status fills, their text and status text on bg are at least 4.5:1`, () => {
      for (const s of Object.values(status)) {
        expect(contrast(s.on[i], s.fill[i])).toBeGreaterThanOrEqual(4.5);
        expect(contrast(s.text[i], p.bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(s.text[i], p.surface)).toBeGreaterThanOrEqual(4.5);
      }
    });

    it(`${mode}: categorical hue text is at least 4.5:1 on bg`, () => {
      for (const pg of Object.values(pigments)) {
        expect(contrast(hueText(pg)[i], p.bg)).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});

type DocTable = {type: string; headers?: string[]; rows?: string[][]};

/** Every token row from an Astryx token doc, read from the installed CLI. */
function astryxTokenRows(topic: string): Array<{name: string; light: string; dark: string}> {
  const out = execFileSync('npx', ['astryx', 'docs', topic, '--json'], {encoding: 'utf8'});
  const doc = JSON.parse(out) as {data: {sections: Array<{content: DocTable[]}>}};
  const rows: Array<{name: string; light: string; dark: string}> = [];
  for (const section of doc.data.sections) {
    for (const block of section.content) {
      if (block.type !== 'table' || !block.rows) continue;
      for (const row of block.rows) {
        if (/^--[a-z0-9-]+$/.test(row[0] ?? '')) {
          rows.push({name: row[0], light: row[1] ?? '', dark: row[2] ?? row[1] ?? ''});
        }
      }
    }
  }
  return rows;
}

const isLiteral = (v: string) => /#[0-9a-f]{3,8}\b|rgba?\(/i.test(v);

describe('no Core colour default is left', () => {
  const set = new Set([...Object.keys(colorTokens), ...Object.keys(effectTokens)]);
  const builtCss = readFileSync(new URL('../../src/themes/a3sthetic/a3sthetic.css', import.meta.url), 'utf8');

  for (const topic of ['tokens/tokens-color', 'tokens/tokens-data', 'tokens/tokens-shadow']) {
    it(`sets every literal colour in ${topic}`, () => {
      const rows = astryxTokenRows(topic);
      expect(rows.length).toBeGreaterThan(5);
      const literal = rows.filter((r) => isLiteral(r.light) || isLiteral(r.dark));
      const missing = literal.filter((r) => !set.has(r.name)).map((r) => r.name);
      expect(missing).toEqual([]);
      const notBuilt = literal.filter((r) => !builtCss.includes(`${r.name}:`)).map((r) => r.name);
      expect(notBuilt).toEqual([]);
    });
  }
});

describe('built theme is current', () => {
  it('a3sthetic.css carries the source values', () => {
    const css = readFileSync(new URL('../../src/themes/a3sthetic/a3sthetic.css', import.meta.url), 'utf8');
    expect(css).toContain(`--color-border-emphasized: light-dark(${palette.light.borderStrong}, ${palette.dark.borderStrong})`);
    expect(css).toContain(`--a3-text-3: light-dark(${palette.light.text3}, ${palette.dark.text3})`);
  });
});
