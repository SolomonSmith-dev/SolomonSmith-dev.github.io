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

export type Section = 'work' | 'about' | 'resume' | 'writing';

export const nav: ReadonlyArray<{section: Section; label: string; href: string}> = [
  {section: 'work', label: 'Work', href: '/projects/'},
  {section: 'about', label: 'About', href: '/about/'},
  {section: 'resume', label: 'Resume', href: '/resume/'},
  {section: 'writing', label: 'Writing', href: '/blog/'},
];

export const contactHref = `mailto:${site.email}?subject=Opportunity%20for%20Solomon%20Smith`;
