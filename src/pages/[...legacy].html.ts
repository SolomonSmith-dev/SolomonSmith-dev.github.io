// Writes each old .html address as a redirect page (src/lib/redirects.ts).

import type {APIRoute} from 'astro';
import {redirectPage, redirects} from '../lib/redirects';
import {site} from '../site';

export function getStaticPaths() {
  return redirects.map(({from, to}) => ({
    params: {legacy: from.slice(1).replace(/\.html$/, '')},
    props: {to},
  }));
}

export const GET: APIRoute<{to: string}> = ({props}) =>
  new Response(redirectPage(props.to, site.url), {
    headers: {'Content-Type': 'text/html; charset=utf-8'},
  });
