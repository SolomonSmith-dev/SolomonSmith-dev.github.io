// @ts-check
import {defineConfig} from 'astro/config';
import react from '@astrojs/react';
import {sentryAstro} from '@sentry/astro/integration';
import {stylexForSiteCode} from './stylex.plugin.mjs';
import {sitemap} from './src/integrations/sitemap.mjs';
import {staticFiles} from './src/integrations/static-files.mjs';

export default defineConfig({
  site: 'https://solomonsmith.dev',
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
  },
  integrations: [
    // Browser only (the site is static); sentry.client.config.ts is the setup.
    // No source map upload: that needs a secret auth token.
    sentryAstro({
      enabled: {client: true, server: false},
      sourcemaps: {disable: true},
      telemetry: false,
    }),
    react(),
    staticFiles(),
    sitemap(),
  ],
  vite: {
    plugins: [stylexForSiteCode()],
    // Leaves the Sentry SDK's debug messages out of the browser bundle.
    define: {__SENTRY_DEBUG__: false},
  },
});
