// Small colour helpers for the theme and its tests. sRGB hex only.

export function hexToRgb(hex: string): [number, number, number] {
  const n = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(n)) {
    throw new Error(`Expected #RRGGBB, got ${hex}`);
  }
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16)) as [number, number, number];
}

function channel(v: number): number {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** WCAG 2.x relative luminance. */
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(channel);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2.x contrast ratio between two opaque colours. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Mix two hex colours in sRGB. `t` = 0 gives `a`, 1 gives `b`. */
export function mix(a: string, b: string, t: number): string {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return (
    '#' +
    x
      .map((v, i) => Math.round(v + (y[i] - v) * t))
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

/** An 8-digit hex colour laid over an opaque background, as 6-digit hex. */
export function over(fg: string, bg: string): string {
  const n = fg.replace('#', '');
  if (n.length === 6) return `#${n.toUpperCase()}`;
  const a = parseInt(n.slice(6, 8), 16) / 255;
  return mix(bg, `#${n.slice(0, 6)}`, a);
}

/** Hex plus an alpha from 0 to 1, as #RRGGBBAA. */
export function alpha(hex: string, a: number): string {
  const aa = Math.round(a * 255)
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();
  return `${hex.toUpperCase()}${aa}`;
}
