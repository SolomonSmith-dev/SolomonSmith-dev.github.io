// /feed.xml. Reads the posts through the `feedPosts` collection, which is the
// Jekyll _posts folder until the posts collection (#30) lands: then change
// `getCollection` here and delete `feedPosts`.

import type {APIRoute} from 'astro';
import {getCollection} from 'astro:content';
import {atomFeed} from '../lib/atom';
import {siteDescription} from '../lib/seo';
import {site} from '../site';

export const GET: APIRoute = async () => {
  const entries = await getCollection('feedPosts');
  const posts = entries.map((entry) => ({
    // 2026-04-30-a-post.md is published at /blog/a-post/.
    slug: entry.id.replace(/^\d{4}-\d{2}-\d{2}-/, ''),
    title: entry.data.title,
    description: entry.data.description,
    date: entry.data.date,
    categories: entry.data.categories.split(/\s+/).filter(Boolean),
    html: entry.rendered?.html ?? '',
  }));
  const feed = atomFeed(
    {origin: site.url, title: site.title, subtitle: siteDescription, email: site.email},
    posts,
  );
  return new Response(feed, {headers: {'Content-Type': 'application/atom+xml; charset=utf-8'}});
};
