// @ts-check
import {defineConfig} from 'astro/config';
import react from '@astrojs/react';
import stylex from '@stylexjs/unplugin';

/**
 * StyleX compiler for the site's own `stylex.create` code only.
 *
 * Astryx ships prebuilt (dist JS plus astryx.css) and must never be compiled.
 * Out of the box the plugin transforms every JS module that imports
 * @stylexjs/stylex, node_modules included, so this wrapper skips anything
 * under node_modules.
 */
function stylexForSiteCode() {
  const plugin = stylex.vite({
    useCSSLayers: true,
  });
  const transform = plugin.transform;
  if (typeof transform !== 'function') {
    throw new Error('Unexpected @stylexjs/unplugin shape: transform is not a function');
  }
  /** @param {string} code @param {string} id @param {any[]} rest */
  plugin.transform = function (code, id, ...rest) {
    if (id.includes('/node_modules/')) {
      return null;
    }
    return transform.call(this, code, id, ...rest);
  };
  return plugin;
}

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
