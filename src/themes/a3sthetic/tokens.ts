// A3sthetic house tokens mapped onto Astryx tokens.
//
// Source of truth for the house palette: this file (it replaced the Jekyll site's assets/main.scss)
// and ~/dotfiles/skills/solomon-a3sthetic/SKILL.md. Two values differ from
// that source on purpose, to close contrast gaps found in the trial theme:
//   borderStrong: #CBC7BB (1.56:1 on bg) -> a darker warm grey, >= 3:1 on
//                 bg, surface and surface-2 (WCAG 1.4.11 non-text contrast).
//   text3 light:  #6E6D66 (4.43:1 on surface-2) -> #67665F, >= 4.5:1.
// tests/theme.test.ts checks every pair named here.
//
// Every literal colour token Astryx defines is set below, so none keeps a
// cool blue Core default. tests/theme.test.ts checks that against the token
// tables the Astryx CLI prints.

import {alpha, mix} from '../../lib/color';

export type Pair = [light: string, dark: string];

export const palette = {
  light: {
    bg: '#F7F6F2',
    surface: '#FFFFFF',
    surface2: '#EFEDE6',
    text: '#161614',
    text2: '#55554F',
    text3: '#67665F',
    border: '#E2DFD6',
    borderStrong: '#858176',
    accent: '#1E5B47',
    accentHover: '#164535',
    accentSoft: '#E3EEE8',
    onAccent: '#FFFFFF',
    live: '#23935F',
  },
  dark: {
    bg: '#111210',
    surface: '#181A17',
    surface2: '#20221F',
    text: '#ECEBE5',
    text2: '#B0AFA7',
    text3: '#93928A',
    border: '#2B2D29',
    borderStrong: '#6B6E66',
    accent: '#8BCFB2',
    accentHover: '#A8DEC6',
    accentSoft: '#1C2C25',
    onAccent: '#0E1A15',
    live: '#4CC38A',
  },
} as const;

// Pigments from the A3sthetic signature table: [light, dark].
export const pigments: Record<
  'indigo' | 'kolaRed' | 'mudcloth' | 'ndebeleBlue' | 'ochre' | 'ndebeleYellow' | 'houseGreen',
  Pair
> = {
  indigo: ['#2B3F7A', '#8EA2E0'],
  kolaRed: ['#A3321F', '#E88A73'],
  mudcloth: ['#6B4527', '#C9A07C'],
  ndebeleBlue: ['#1F5FA8', '#7FB0EA'],
  ochre: ['#A8701A', '#E0AE5A'],
  ndebeleYellow: ['#D9A520', '#F0CB5E'],
  houseGreen: ['#1E5B47', '#8BCFB2'],
};

const L = palette.light;
const D = palette.dark;
const pair = (key: keyof typeof L): Pair => [L[key], D[key]];

// Status fills and the text that sits on them. Pairs checked in tests.
export const status: Record<'success' | 'warning' | 'error' | 'info', {fill: Pair; on: Pair; text: Pair}> = {
  success: {fill: ['#1E7A50', D.live], on: ['#FFFFFF', '#0E1A15'], text: ['#1E6E48', D.live]},
  warning: {fill: ['#C08A2E', pigments.ochre[1]], on: [L.text, L.text], text: ['#7A5212', pigments.ochre[1]]},
  error: {fill: pigments.kolaRed, on: ['#FFFFFF', '#1A0D0A'], text: pigments.kolaRed},
  info: {fill: pair('accent'), on: pair('onAccent'), text: pair('accent')},
};

// Categorical hues, remapped to pigments so nothing keeps Core's blues.
export const categorical: Record<string, Pair> = {
  blue: pigments.ndebeleBlue,
  cyan: [mix(pigments.ndebeleBlue[0], pigments.houseGreen[0], 0.5), mix(pigments.ndebeleBlue[1], pigments.houseGreen[1], 0.5)],
  gray: ['#77756D', '#9C9B93'],
  green: [L.live, D.live],
  orange: pigments.ochre,
  pink: [mix(pigments.kolaRed[0], pigments.indigo[0], 0.35), mix(pigments.kolaRed[1], pigments.indigo[1], 0.35)],
  purple: pigments.indigo,
  red: pigments.kolaRed,
  teal: pigments.houseGreen,
  yellow: pigments.ndebeleYellow,
};

/** Text tone of a hue: pulled toward the ink so it reads on bg and surface. */
export function hueText(p: Pair): Pair {
  return [mix(p[0], L.text, 0.5), mix(p[1], D.text, 0.4)];
}

/** Pale fill of a hue; Astryx sets the hue's text on it (badges, tags). */
export function hueFill(p: Pair): Pair {
  return [alpha(p[0], 0.16), alpha(p[1], 0.2)];
}

function categoricalTokens(): Record<string, Pair> {
  const out: Record<string, Pair> = {};
  for (const [hue, p] of Object.entries(categorical)) {
    out[`--color-background-${hue}`] = hueFill(p);
    out[`--color-border-${hue}`] = p;
    out[`--color-icon-${hue}`] = p;
    out[`--color-text-${hue}`] = hueText(p);
  }
  return out;
}

// Data-visualisation tokens. Series order per A3sthetic: green, indigo,
// ochre, Ndebele blue, mudcloth brown. Kola red stays for failing states.
function ramp(name: string, base: string): Record<string, string> {
  return {
    [`--color-data-${name}-5`]: mix(base, L.text, 0.45),
    [`--color-data-${name}-4`]: mix(base, L.text, 0.15),
    [`--color-data-${name}-3`]: base,
    [`--color-data-${name}-2`]: mix(base, '#FFFFFF', 0.5),
    [`--color-data-${name}-1`]: mix(base, '#FFFFFF', 0.85),
  };
}

function dataTokens(): Record<string, Pair | string> {
  return {
    '--color-data-categorical-green': pigments.houseGreen,
    '--color-data-categorical-indigo': pigments.indigo,
    '--color-data-categorical-orange': pigments.ochre,
    '--color-data-categorical-blue': pigments.ndebeleBlue,
    '--color-data-categorical-brown': pigments.mudcloth,
    '--color-data-categorical-purple': categorical.purple,
    '--color-data-categorical-pink': categorical.pink,
    '--color-data-categorical-cyan': categorical.cyan,
    '--color-data-categorical-red': pigments.kolaRed,
    '--color-data-categorical-teal': [L.live, D.live],
    '--color-data-neutral': pair('text3'),
    ...ramp('blue', pigments.ndebeleBlue[0]),
    ...ramp('shamrock', L.live),
    ...ramp('orange', pigments.ochre[0]),
    ...ramp('pink', categorical.pink[0]),
    ...ramp('purple', pigments.indigo[0]),
    ...ramp('red', pigments.kolaRed[0]),
    ...ramp('teal', pigments.houseGreen[0]),
    ...ramp('yellow', pigments.ndebeleYellow[0]),
    ...ramp('gray', categorical.gray[0]),
  };
}

const ink = (a: number): Pair => [alpha(L.text, a), alpha(D.text, a)];

export const colorTokens: Record<string, Pair | string> = {
  '--color-accent': pair('accent'),
  '--color-accent-muted': pair('accentSoft'),
  '--color-on-accent': pair('onAccent'),
  '--color-neutral': ink(0.08),
  '--color-background-body': pair('bg'),
  '--color-background-surface': pair('surface'),
  '--color-background-card': pair('surface'),
  '--color-background-popover': [L.surface, D.surface2],
  '--color-background-muted': pair('surface2'),
  '--color-background-inverted': [L.text, D.text],
  '--color-background-error-inverted': pigments.kolaRed,
  '--color-overlay': [alpha(L.text, 0.4), alpha(D.bg, 0.6)],
  '--color-overlay-hover': ink(0.05),
  '--color-overlay-pressed': ink(0.1),
  '--color-text-primary': pair('text'),
  '--color-text-secondary': pair('text2'),
  '--color-text-disabled': ['#A8A69D', '#5E5D57'],
  '--color-text-accent': pair('accent'),
  '--color-on-dark': L.bg,
  '--color-on-light': L.text,
  '--color-icon-accent': pair('accent'),
  '--color-icon-primary': pair('text'),
  '--color-icon-secondary': pair('text2'),
  '--color-icon-disabled': ['#A8A69D', '#5E5D57'],
  '--color-info': status.info.fill,
  '--color-info-muted': pair('accentSoft'),
  '--color-on-info': status.info.on,
  '--color-success': status.success.fill,
  '--color-success-muted': [alpha(L.live, 0.16), alpha(D.live, 0.2)],
  '--color-on-success': status.success.on,
  '--color-error': status.error.fill,
  '--color-error-muted': [alpha(pigments.kolaRed[0], 0.14), alpha(pigments.kolaRed[1], 0.2)],
  '--color-on-error': status.error.on,
  '--color-warning': status.warning.fill,
  '--color-warning-muted': [alpha(pigments.ochre[0], 0.16), alpha(pigments.ochre[1], 0.2)],
  '--color-on-warning': status.warning.on,
  '--color-text-info': status.info.text,
  '--color-text-success': status.success.text,
  '--color-text-warning': status.warning.text,
  '--color-text-error': status.error.text,
  '--color-on-info-muted': status.info.text,
  '--color-on-success-muted': status.success.text,
  '--color-on-warning-muted': status.warning.text,
  '--color-on-error-muted': status.error.text,
  '--color-border': pair('border'),
  '--color-border-emphasized': pair('borderStrong'),
  '--color-border-control': pair('borderStrong'),
  '--color-skeleton': pair('border'),
  '--color-track': pair('border'),
  '--color-shadow': [alpha(L.text, 0.1), alpha('#000000', 0.35)],
  '--color-tint-hover': [L.text, D.text],
  ...categoricalTokens(),
  ...dataTokens(),
};

// One soft elevation only (A3sthetic): low, med and high share it.
const elevation = `0 1px 2px light-dark(${alpha(L.text, 0.06)}, ${alpha('#000000', 0.3)}), 0 4px 16px light-dark(${alpha(L.text, 0.08)}, ${alpha('#000000', 0.35)})`;
const ring = (p: Pair, a: number) => `inset 0 0 0 2px light-dark(${alpha(p[0], a)}, ${alpha(p[1], a)})`;

export const effectTokens: Record<string, string> = {
  '--shadow-low': elevation,
  '--shadow-med': elevation,
  '--shadow-high': elevation,
  '--shadow-inset-hover': ring([L.text, D.text], 0.15),
  '--shadow-inset-selected': ring(pair('accent'), 0.5),
  '--shadow-inset-success': ring(status.success.fill, 0.3),
  '--shadow-inset-warning': ring(status.warning.fill, 0.3),
  '--shadow-inset-error': ring(status.error.fill, 0.3),
  '--focus-outline-width': '2px',
  '--focus-outline-style': 'solid',
  '--focus-outline-color': 'var(--color-accent)',
  '--focus-outline-offset': '3px',
};

// House type scale. Astryx's scale is geometric from 14px; the house body is
// 17px with clamp() display sizes, so every step is set by hand.
export const typeTokens: Record<string, string> = {
  '--font-size-4xs': '0.625rem',
  '--font-size-3xs': '0.6875rem',
  '--font-size-2xs': '0.75rem',
  '--font-size-xs': '0.8125rem',
  '--font-size-sm': '0.875rem',
  '--font-size-base': '1.0625rem',
  '--font-size-lg': '1.25rem',
  '--font-size-xl': '1.625rem',
  '--font-size-2xl': 'clamp(1.875rem, 3.2vw, 2.25rem)',
  '--font-size-3xl': 'clamp(2.25rem, 5vw, 3.25rem)',
  '--font-size-4xl': 'clamp(2.5rem, 6vw, 3.75rem)',
  '--font-size-5xl': 'clamp(2.75rem, 7vw, 4.25rem)',
  '--text-display-1-size': 'var(--font-size-5xl)',
  '--text-display-2-size': 'var(--font-size-4xl)',
  '--text-display-3-size': 'var(--font-size-3xl)',
  '--text-heading-1-size': 'var(--font-size-3xl)',
  '--text-heading-1-leading': '1.1',
  '--text-heading-1-weight': '500',
  '--text-heading-2-size': 'var(--font-size-2xl)',
  '--text-heading-2-leading': '1.2',
  '--text-heading-2-weight': '500',
  '--text-heading-3-size': 'var(--font-size-xl)',
  '--text-heading-3-leading': '1.25',
  '--text-heading-3-weight': '500',
  '--text-heading-4-size': 'var(--font-size-lg)',
  '--text-heading-4-leading': '1.3',
  '--text-heading-4-weight': '600',
  '--text-heading-5-size': 'var(--font-size-base)',
  '--text-heading-5-leading': '1.4',
  '--text-heading-5-weight': '600',
  '--text-heading-6-size': 'var(--font-size-sm)',
  '--text-heading-6-leading': '1.4',
  '--text-heading-6-weight': '600',
  '--text-body-size': 'var(--font-size-base)',
  '--text-body-leading': '1.65',
  '--text-large-size': 'var(--font-size-lg)',
  '--text-large-leading': '1.55',
  '--text-label-size': 'var(--font-size-sm)',
  '--text-label-leading': '1.4',
  '--text-supporting-size': 'var(--font-size-sm)',
  '--text-supporting-leading': '1.5',
  '--text-code-size': 'var(--font-size-sm)',
};

// 120 / 200 / 240 ms with the house ease. Every state change stays < 250 ms.
const ease = 'cubic-bezier(0.2, 0.6, 0.2, 1)';
export const motionTokens: Record<string, string> = {
  '--duration-fast-min': '90ms',
  '--duration-fast': '120ms',
  '--duration-fast-max': '160ms',
  '--duration-medium-min': '160ms',
  '--duration-medium': '200ms',
  '--duration-medium-max': '240ms',
  '--duration-slow-min': '200ms',
  '--duration-slow': '240ms',
  '--duration-slow-max': '240ms',
  '--duration-exit': 'var(--duration-fast)',
  '--ease-standard': ease,
  '--ease-entrance': ease,
  '--ease-move': ease,
  '--ease-exit': ease,
};

// 44 px touch targets (A3sthetic). Control heights default to 28/32/36.
export const sizeTokens: Record<string, string> = {
  '--size-element-sm': '36px',
  '--size-element-md': '44px',
  '--size-element-lg': '48px',
  '--radius-inner': '4px',
  '--radius-element': '6px',
  '--radius-container': '10px',
  '--radius-page': '10px',
};

// House values with no Astryx field. Read them as var(--a3-*) in site code.
export const localTokens: Record<string, Pair | string> = {
  '--a3-text-3': pair('text3'),
  '--a3-accent-hover': pair('accentHover'),
  '--a3-container': '68rem',
  '--a3-measure': '40rem',
  '--a3-space-8': '4rem',
  '--a3-space-12': '6rem',
  '--a3-ease': ease,
};
