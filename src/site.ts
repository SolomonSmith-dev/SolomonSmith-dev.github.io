// Site-wide facts. Values match _config.yml on the Jekyll site.

export const site = {
  title: 'Solomon Smith',
  url: 'https://solomonsmith.dev',
  role: 'Forward Deployed Engineer',
  location: 'Montclair, CA',
  email: 'solomonsmithdev@gmail.com',
  github: 'https://github.com/SolomonSmith-dev',
  linkedin: 'https://linkedin.com/in/solomonsmithdev',
  resumePdf: '/assets/resume/SolomonSmithResume.pdf',
  feed: '/feed.xml',
} as const;

export const nav: ReadonlyArray<{label: string; href: string}> = [
  {label: 'Work', href: '/projects/'},
  {label: 'About', href: '/about/'},
  {label: 'Resume', href: '/resume/'},
  {label: 'Writing', href: '/blog/'},
];

export const contactHref = `mailto:${site.email}?subject=Opportunity%20for%20Solomon%20Smith`;
