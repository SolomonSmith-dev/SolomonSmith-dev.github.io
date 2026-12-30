// Retired weekly log address: redirect inbound links to /projects/.

import type {APIRoute} from 'astro';
import {redirectPage} from '../../lib/redirects';
import {site} from '../../site';

export const GET: APIRoute = () =>
  new Response(redirectPage('/projects/', site.url), {
    headers: {'Content-Type': 'text/html; charset=utf-8'},
  });
