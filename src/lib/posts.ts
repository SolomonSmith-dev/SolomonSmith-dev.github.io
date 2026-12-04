// Facts about posts that the blog index, the post page (and a feed) share.

/** The zone the posts are written in. Dates must not depend on the build machine. */
const ZONE = 'America/Los_Angeles';

export function postPath(id: string): string {
  return `/blog/${id}/`;
}

/** "Apr 30, 2026" (short, the index) or "April 30, 2026" (long, the post). */
export function formatDate(date: Date, month: 'short' | 'long'): string {
  return new Intl.DateTimeFormat('en-US', {month, day: 'numeric', year: 'numeric', timeZone: ZONE}).format(date);
}

/** The first paragraph as plain text, at most 200 characters, as the Jekyll index showed it. */
export function excerpt(body: string): string {
  const first = body.trim().split(/\n\s*\n/)[0];
  const plain = first
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|`/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length <= 200 ? plain : `${plain.slice(0, 197)}...`;
}
