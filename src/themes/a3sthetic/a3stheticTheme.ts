// A3sthetic: Solomon Smith's house theme for Astryx.
// Build after every edit: `npm run theme` (astryx theme build). The built
// a3sthetic.css / .js / .d.ts beside this file are what the site imports.

import {defineTheme} from '@astryxdesign/core/theme';
import {
  colorTokens,
  effectTokens,
  localTokens,
  motionTokens,
  sizeTokens,
  typeTokens,
} from './tokens';

export const colorModes = ['light', 'dark'];

export const a3stheticTheme = defineTheme({
  name: 'a3sthetic',
  // Astryx loads no fonts. src/layouts/Base.astro loads these three.
  typography: {
    body: {family: 'IBM Plex Sans', fallbacks: '-apple-system, "Segoe UI", sans-serif'},
    heading: {family: 'Newsreader', fallbacks: 'Georgia, "Times New Roman", serif'},
    code: {family: 'IBM Plex Mono', fallbacks: 'ui-monospace, Menlo, monospace'},
  },
  tokens: {
    ...colorTokens,
    ...effectTokens,
    ...typeTokens,
    ...motionTokens,
    ...sizeTokens,
  },
  localTokens,
  components: {
    // Pill shape on buttons only (A3sthetic shape rule).
    button: {
      base: {borderRadius: 'var(--radius-full)'},
    },
  },
});
