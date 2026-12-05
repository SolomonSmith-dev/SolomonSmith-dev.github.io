// An Atom 1.0 feed (RFC 4287). @astrojs/rss writes RSS only, and feed readers
// already follow the Atom feed at /feed.xml.

export interface FeedPost {
  slug: string;
  title: string;
  description: string;
  date: Date;
  categories: string[];
  /** The post body as HTML. */
  html: string;
}

export interface FeedSite {
  origin: string;
  title: string;
  subtitle: string;
  email: string;
}

// Characters XML 1.0 does not allow at all, escaped or not.
const NOT_XML = /[^\t\n\r -퟿-�\u{10000}-\u{10FFFF}]/gu;

const escape = (text: string) =>
  text
    .replace(NOT_XML, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

export function atomFeed(site: FeedSite, posts: FeedPost[]): string {
  if (posts.length === 0) {
    // An empty feed would look like every post was removed.
    throw new Error('The feed has no posts: check where src/pages/feed.xml.ts reads them from.');
  }
  const newestFirst = [...posts].sort((a, b) => b.date.getTime() - a.date.getTime());
  const author = `<author><name>${escape(site.title)}</name><email>${escape(site.email)}</email></author>`;
  const entries = newestFirst.map((post) => {
    const url = `${site.origin}/blog/${post.slug}/`;
    // The id has no trailing slash: it is the id the Jekyll feed used, so
    // readers do not show old posts as new.
    return `<entry>
<title>${escape(post.title)}</title>
<link href="${url}" rel="alternate" type="text/html"/>
<id>${site.origin}/blog/${post.slug}</id>
<published>${post.date.toISOString()}</published>
<updated>${post.date.toISOString()}</updated>
${author}
${post.categories.map((c) => `<category term="${escape(c)}"/>`).join('')}
<summary>${escape(post.description)}</summary>
<content type="html" xml:base="${url}">${escape(post.html)}</content>
</entry>`;
  });
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="en">
<id>${site.origin}/feed.xml</id>
<title>${escape(site.title)}</title>
<subtitle>${escape(site.subtitle)}</subtitle>
<updated>${newestFirst[0]!.date.toISOString()}</updated>
<link href="${site.origin}/feed.xml" rel="self" type="application/atom+xml"/>
<link href="${site.origin}/" rel="alternate" type="text/html"/>
${author}
${entries.join('\n')}
</feed>
`;
}
