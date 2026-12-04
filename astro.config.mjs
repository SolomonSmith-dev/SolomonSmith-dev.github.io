// @ts-check
import {defineConfig} from 'astro/config';
import react from '@astrojs/react';
import {stylexForSiteCode} from './stylex.plugin.mjs';

export default defineConfig({
  site: 'https://solomonsmith.dev',
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
  },
  integrations: [react()],
  vite: {
    plugins: [stylexForSiteCode()],
  },
});
