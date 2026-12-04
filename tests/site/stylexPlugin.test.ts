// The StyleX compiler may touch the site's own source only, never Astryx.

import {fileURLToPath} from 'node:url';
import {describe, expect, it} from 'vitest';
import {isSiteSource} from '../../stylex.plugin.mjs';

const repo = fileURLToPath(new URL('../../', import.meta.url));

describe('isSiteSource', () => {
  it('accepts a site component', () => {
    expect(isSiteSource(`${repo}src/components/SiteShell.tsx`)).toBe(true);
    expect(isSiteSource(`${repo}src/components/SiteShell.tsx?astro&type=script`)).toBe(true);
  });

  it('refuses Astryx in node_modules', () => {
    expect(isSiteSource(`${repo}node_modules/@astryxdesign/core/dist/Button/Button.js`)).toBe(false);
  });

  it('refuses files outside src, such as a linked package or the config', () => {
    expect(isSiteSource(`${repo}astro.config.mjs`)).toBe(false);
    expect(isSiteSource('/tmp/linked-astryx/dist/Button.js')).toBe(false);
  });
});
