// Head data shared by every page. The words come from _config.yml and the
// JSON-LD in the Jekyll default layout; change them here from #33 on.

import {site} from '../site';

export const siteDescription =
  'Solomon Smith, Forward Deployed Engineer for ML and AI systems. Founding Engineer at Recursa AI / CourtRules, building grounded, fail-closed legal AI. Graduating December 2026, B.S. Computer Science, CSU San Bernardino. Available January 2027. Based in Montclair, CA, open to relocation or remote.';

const personDescription =
  'Forward Deployed Engineer for ML and AI systems. Founding Engineer at Recursa AI / CourtRules, building grounded, fail-closed legal AI. Ten years leading professional kitchens before Computer Science. Available January 2027.';

export const socialImage = {
  path: '/assets/images/og-default.png',
  alt: 'Solomon Smith. Forward Deployed Engineer. Available January 2027.',
};

export const twitterHandle = '@solomonsmithdev';

/** The path a page is published at: /about/ and /404.html, never /about. */
export function canonicalPath(pathname: string): string {
  if (/^\/404(\.html|\/)?$/.test(pathname)) return '/404.html';
  return pathname.endsWith('/') || pathname.endsWith('.html') ? pathname : `${pathname}/`;
}

const home = `${site.url}/`;

export const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${home}#website`,
      url: home,
      name: site.title,
      description: siteDescription,
      publisher: {'@id': `${home}#person`},
    },
    {
      '@type': 'Person',
      '@id': `${home}#person`,
      name: site.title,
      url: home,
      email: site.email,
      image: `${site.url}/assets/images/headshot.jpg`,
      jobTitle: site.role,
      description: personDescription,
      alumniOf: {
        '@type': 'CollegeOrUniversity',
        name: 'California State University, San Bernardino',
      },
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Montclair',
        addressRegion: 'CA',
        addressCountry: 'US',
      },
      knowsAbout: [
        'Artificial Intelligence',
        'Machine Learning',
        'Large Language Models',
        'RAG systems',
        'Multi-agent systems',
        'Python',
        'FastAPI',
        'Backend engineering',
      ],
      sameAs: [site.github, site.linkedin],
    },
  ],
};

/** JSON for a <script> element: "<" cannot end the element early. */
export const jsonForScript = (value: unknown) => JSON.stringify(value).replaceAll('<', '\\u003c');
