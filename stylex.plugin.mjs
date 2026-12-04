// @ts-check
import {fileURLToPath} from 'node:url';
import {realpathSync} from 'node:fs';
import {isAbsolute, relative, sep} from 'node:path';
import stylex from '@stylexjs/unplugin';

const SRC = realpathSync(fileURLToPath(new URL('./src/', import.meta.url)));

/**
 * StyleX compiler for the site's own `stylex.create` code only.
 *
 * Astryx ships prebuilt (dist JS plus astryx.css) and must never be compiled.
 * Out of the box the plugin transforms every JS module that imports
 * @stylexjs/stylex, node_modules included, and a linked package resolves to
 * a path outside node_modules. So this wrapper compiles only files whose
 * real path is inside this repo's src/ folder.
 */
export function stylexForSiteCode() {
  const plugin = stylex.vite({useCSSLayers: true});
  const transform = plugin.transform;
  if (typeof transform !== 'function') {
    throw new Error('Unexpected @stylexjs/unplugin shape: transform is not a function');
  }
  /** @param {string} code @param {string} id @param {any[]} rest */
  plugin.transform = function (code, id, ...rest) {
    if (!isSiteSource(id)) {
      return null;
    }
    return transform.call(this, code, id, ...rest);
  };
  return plugin;
}

/** @param {string} id */
export function isSiteSource(id) {
  const file = id.split('?')[0];
  let real;
  try {
    real = realpathSync(file);
  } catch {
    return false;
  }
  const rel = relative(SRC, real);
  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel) && !rel.split(sep).includes('node_modules');
}
