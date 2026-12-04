// /sitemap.xml, the address the live site uses. (@astrojs/sitemap can only
// write sitemap-index.xml.) Every built page is listed unless it is the 404
// page, the card redirect, or says noindex.

import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const LEFT_OUT = new Set(['/404/', '/card/']);
// Published documents that are not pages. The live sitemap lists the resume PDF.
const DOCUMENTS = ['/assets/resume/SolomonSmithResume.pdf'];

export function sitemap() {
  let site;
  return {
    name: 'site-sitemap',
    hooks: {
      'astro:config:done': ({config}) => {
        site = config.site;
      },
      'astro:build:done': ({dir, pages}) => {
        const dist = fileURLToPath(dir);
        const addresses = pages
          .map(({pathname}) => `/${pathname}`.replace(/\/?$/, '/'))
          .filter((address) => !LEFT_OUT.has(address))
          .filter((address) => {
            const html = readFileSync(join(dist, address, 'index.html'), 'utf8');
            return !/<meta name="robots" content="noindex|<meta http-equiv="refresh"/i.test(html);
          });
        const urls = [...addresses.sort(), ...DOCUMENTS]
          .map((address) => `<url><loc>${new URL(address, site).href}</loc></url>`)
          .join('\n');
        writeFileSync(
          join(dist, 'sitemap.xml'),
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
        );
      },
    },
  };
}
