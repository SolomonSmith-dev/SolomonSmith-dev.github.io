// Files that live at a fixed address (domain, robots, resume PDF, social image,
// icons). They stay where they are, so there is one copy of each, and the build
// copies them to the same address. Jekyll serves the same files until #33.

import {cpSync, existsSync, readFileSync, statSync} from 'node:fs';
import {basename, extname, join, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';

export const STATIC_FILES = ['CNAME', 'robots.txt', 'llms.txt', 'site.webmanifest'];
export const STATIC_FOLDERS = ['assets/images', 'assets/img', 'assets/resume'];

const TYPES = {
  '.jpg': 'image/jpeg',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

// .DS_Store and friends stay on this machine.
const notHidden = (source) => !basename(source).startsWith('.');

export function staticFiles() {
  let root;
  return {
    name: 'site-static-files',
    hooks: {
      'astro:config:done': ({config}) => {
        root = fileURLToPath(config.root);
      },
      // `astro dev` has no copy step, so serve the same files from the repo.
      'astro:server:setup': ({server}) => {
        server.middlewares.use((request, response, next) => {
          const path = normalize(decodeURIComponent(request.url.split('?')[0])).replace(/^\/+/, '');
          const allowed =
            STATIC_FILES.includes(path) || STATIC_FOLDERS.some((f) => path.startsWith(`${f}/`));
          const file = join(root, path);
          if (!allowed || !existsSync(file) || !statSync(file).isFile()) return next();
          response.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream');
          response.end(readFileSync(file));
        });
      },
      'astro:build:done': ({dir}) => {
        const dist = fileURLToPath(dir);
        for (const file of STATIC_FILES) cpSync(join(root, file), join(dist, file));
        for (const folder of STATIC_FOLDERS) {
          cpSync(join(root, folder), join(dist, folder), {recursive: true, filter: notHidden});
        }
      },
    },
  };
}
