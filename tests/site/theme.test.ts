// The A3sthetic theme: contrast limits and full token coverage.

import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {contrast, over} from '../../src/lib/color';
import {THEME_COLOR} from '../../src/lib/themeMode';
import {
  categorical,
  colorTokens,
  effectTokens,
  hueFill,
  hueText,
  palette,
  status,
  type Pair,
} from '../../src/themes/a3sthetic/tokens';

it('the toolbar colours match the page background', () => {
  expect(THEME_COLOR).toEqual({light: palette.light.bg, dark: palette.dark.bg});
});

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

    it(`${mode}: categorical hue text is at least 4.5:1 on bg, surface and its own pale fill`, () => {
      for (const [hue, pg] of Object.entries(categorical)) {
        const text = hueText(pg)[i];
        for (const bg of [p.bg, p.surface]) {
          expect(contrast(text, bg), `${hue} on ${bg}`).toBeGreaterThanOrEqual(4.5);
          expect(contrast(text, over(hueFill(pg)[i], bg)), `${hue} on its fill over ${bg}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    });

    it(`${mode}: status text is at least 4.5:1 on its pale (muted) fill`, () => {
      for (const s of ['success', 'warning', 'error', 'info'] as const) {
        const fill = colorTokens[`--color-${s}-muted`] as Pair;
        const text = colorTokens[`--color-on-${s}-muted`] as Pair;
        for (const bg of [p.bg, p.surface]) {
          expect(contrast(text[i], over(fill[i], bg)), `${s} on ${bg}`).toBeGreaterThanOrEqual(4.5);
        }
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
const norm = (v: string) => v.replace(/\s+/g, '').toLowerCase();

/** Rewrite every hex or rgb()/rgba() colour in a value as rgba(r,g,b,a), so equal colours compare equal. */
function canon(v: string): string {
  const rgba = (r: number, g: number, b: number, a: number) => `rgba(${r},${g},${b},${Math.round(a * 100) / 100})`;
  return norm(v)
    .replace(/#([0-9a-f]{3,8})\b/g, (_, h: string) => {
      const x = h.length <= 4 ? [...h].map((c) => c + c).join('') : h;
      const n = (i: number) => parseInt(x.slice(i, i + 2), 16);
      return rgba(n(0), n(2), n(4), x.length === 8 ? n(6) / 255 : 1);
    })
    .replace(/rgba?\((\d+),(\d+),(\d+)(?:,([\d.]+))?\)/g, (_, r, g, b, a) =>
      rgba(Number(r), Number(g), Number(b), a === undefined ? 1 : Number(a)),
    );
}

it('canon treats the same colour in different notations as equal', () => {
  expect(canon('rgb(1, 113, 227)')).toBe(canon('#0171E3'));
  expect(canon('#0536590C')).toBe(canon('rgba(5, 54, 89, 0.05)'));
  expect(canon('#F7F6F2')).not.toBe(canon('#0171E3'));
});

/** True when the colour leans blue (blue channel clearly above red), like Core's greys and accents. */
function isCool(v: string): boolean {
  const hex = /#([0-9a-f]{6})/i.exec(v);
  const rgb = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(v);
  let r: number, b: number;
  if (hex) {
    r = parseInt(hex[1].slice(0, 2), 16);
    b = parseInt(hex[1].slice(4, 6), 16);
  } else if (rgb) {
    r = Number(rgb[1]);
    b = Number(rgb[3]);
  } else {
    return false;
  }
  return b - r > 8;
}

it('isCool flags Core blues and greys, not white or warm paper', () => {
  expect(isCool('#0064E0')).toBe(true);
  expect(isCool('rgba(5, 54, 89, 0.1)')).toBe(true);
  expect(isCool('#FFFFFF')).toBe(false);
  expect(isCool('#F7F6F2')).toBe(false);
});

/** The value `astryx theme build` writes for a token: a pair becomes light-dark(). */
function cssValue(v: Pair | string): string {
  return typeof v === 'string' ? v : `light-dark(${v[0]}, ${v[1]})`;
}

/** Every `--name: value;` declaration in the built theme CSS. */
function builtDeclarations(): Map<string, string> {
  const css = readFileSync(new URL('../../src/themes/a3sthetic/a3sthetic.css', import.meta.url), 'utf8');
  const out = new Map<string, string>();
  for (const m of css.matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)) {
    if (!out.has(m[1])) out.set(m[1], m[2].trim());
  }
  return out;
}

describe('no Core colour default is left', () => {
  const ours: Record<string, Pair | string> = {...colorTokens, ...effectTokens};
  const built = builtDeclarations();

  for (const topic of ['tokens/tokens-color', 'tokens/tokens-data', 'tokens/tokens-shadow']) {
    it(`sets every literal colour in ${topic} to the A3sthetic value, not Core's`, () => {
      const rows = astryxTokenRows(topic);
      expect(rows.length).toBeGreaterThan(5);
      const literal = rows.filter((r) => isLiteral(r.light) || isLiteral(r.dark));
      const problems: string[] = [];
      for (const r of literal) {
        const mine = ours[r.name];
        if (mine === undefined) {
          problems.push(`${r.name}: not set in tokens.ts`);
          continue;
        }
        const [light, dark] = typeof mine === 'string' ? [mine, mine] : mine;
        if ((canon(light) === canon(r.light) && isCool(r.light)) || (canon(dark) === canon(r.dark) && isCool(r.dark))) {
          problems.push(`${r.name}: keeps a cool Core default`);
        }
        if (norm(built.get(r.name) ?? '') !== norm(cssValue(mine))) {
          problems.push(`${r.name}: built CSS has ${built.get(r.name)}, source has ${cssValue(mine)}`);
        }
      }
      expect(problems).toEqual([]);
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
