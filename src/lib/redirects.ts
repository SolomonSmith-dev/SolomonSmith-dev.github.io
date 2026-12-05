// Old addresses that must keep working (jekyll-redirect-from made these on the
// old site). The card address belongs to the card page.

const socPost = '/blog/building-soc-triage-copilot/';

export const redirects: ReadonlyArray<{from: string; to: string}> = [
  {from: '/projects/ai/security/2026/04/30/building-soc-triage-copilot.html', to: socPost},
  {from: '/2026/04/30/building-soc-triage-copilot.html', to: socPost},
];

/** A static page that sends the browser on: GitHub Pages has no server redirects. */
export function redirectPage(to: string, origin: string): string {
  const canonical = new URL(to, origin).href;
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Redirecting</title>
<link rel="canonical" href="${canonical}">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url=${to}">
<script>location.replace(${JSON.stringify(to)})</script>
<a href="${to}">This page has moved.</a>
</html>
`;
}
