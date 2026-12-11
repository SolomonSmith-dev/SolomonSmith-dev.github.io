// Site-wide facts. Values match _config.yml on the Jekyll site.

export const site = {
  title: 'Solomon Smith',
  url: 'https://solomonsmith.dev',
  role: 'Forward Deployed Engineer',
  location: 'Montclair, CA',
  // Sentry browser DSN. Public: it ships in the bundle. Empty means off, and
  // PUBLIC_SENTRY_DSN replaces it for one build (src/lib/sentry.ts).
  sentryDsn: 'https://4ff9e3eca247c5c25bff723013b4cefd@o4511346725355520.ingest.us.sentry.io/4512547394748416' as string, // gitleaks:allow
  email: 'solomonsmithdev@gmail.com',
  github: 'https://github.com/SolomonSmith-dev',
  linkedin: 'https://linkedin.com/in/solomonsmithdev',
  resumePdf: '/assets/resume/SolomonSmithResume.pdf',
  feed: '/feed.xml',
  // Cloudflare Web Analytics site token. Empty means off: no analytics script
  // is built. It is public (every page shows it), so it belongs here.
  analyticsToken: '' as string,
  // PostHog web analytics (src/lib/posthog.ts). The key is a public client
  // key: every page shows it. Empty means off. The secret scan reads it as an
  // API key, so that one line is allowed.
  posthogKey: 'phc_o2qqACMjHX3C32GRBo39vcEgPytXtKyER9zPZVfiGWHG' as string, // gitleaks:allow
  posthogHost: 'https://us.i.posthog.com',
} as const;

export const nav: ReadonlyArray<{label: string; href: string}> = [
  {label: 'Work', href: '/projects/'},
  {label: 'About', href: '/about/'},
  {label: 'Resume', href: '/resume/'},
  {label: 'Writing', href: '/blog/'},
];

export const contactHref = `mailto:${site.email}?subject=Opportunity%20for%20Solomon%20Smith`;
