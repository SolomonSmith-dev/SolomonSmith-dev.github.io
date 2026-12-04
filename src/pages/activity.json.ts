// /activity.json: the latest week, read by the GitHub profile README workflow.
// scripts/activity.py writes the data file.

import type {APIRoute} from 'astro';
import activity from '../data/activity.json';

export const GET: APIRoute = () =>
  new Response(JSON.stringify(activity), {
    headers: {'Content-Type': 'application/json; charset=utf-8'},
  });
