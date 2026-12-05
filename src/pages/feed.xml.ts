// /feed.xml. Reads the posts collection; a post is published at /blog/<id>/.

import type {APIRoute} from 'astro';
import {getCollection} from 'astro:content';
import {atomFeed} from '../lib/atom';
import {siteDescription} from '../lib/seo';
import {site} from '../site';

export const GET: APIRoute = async () => {
  const entries = await getCollection('posts');
  const posts = entries.map((entry) => ({
    slug: entry.id,
    title: entry.data.title,
    description: entry.data.description,
    date: entry.data.date,
    categories: entry.data.categories,
    html: entry.rendered?.html ?? '',
  }));
  const feed = atomFeed(
    {origin: site.url, title: site.title, subtitle: siteDescription, email: site.email},
    posts,
  );
  return new Response(feed, {headers: {'Content-Type': 'application/atom+xml; charset=utf-8'}});
};
