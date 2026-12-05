// @ts-check
import {defineConfig} from 'astro/config';
import react from '@astrojs/react';
import {stylexForSiteCode} from './stylex.plugin.mjs';
import {sitemap} from './src/integrations/sitemap.mjs';
import {staticFiles} from './src/integrations/static-files.mjs';

export default defineConfig({
  site: 'https://solomonsmith.dev',
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
  },
  integrations: [react(), staticFiles(), sitemap()],
  vite: {
    plugins: [stylexForSiteCode()],
  },
});
