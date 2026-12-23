// Home page copy and the choice of lead projects.
//
// Copy comes from the Jekyll home (index.md, _layouts/home.html). Project
// facts are not written here: each lead project, its sentence and its one
// measured result come from the project content collection.

import type {Project} from '../../content/schema';

export type LeadProject = {slug: string; data: Project};

/** The four lead projects, in the order a recruiter reads them. */
export const LEAD_ORDER = ['courtrules', 'arda', 'phishguard', 'soc-triage-ai'] as const;

/** Picks the lead projects from the collection, in LEAD_ORDER. A missing
 *  entry fails the build, so the home page never drops a project quietly. */
export function leadProjects(entries: ReadonlyArray<{id: string; data: Project}>): LeadProject[] {
  return LEAD_ORDER.map((slug) => {
    const entry = entries.find((e) => e.id === slug);
    if (!entry) throw new Error(`Home page lead project "${slug}" is missing from the projects collection.`);
    return {slug, data: entry.data};
  });
}

export const hero = {
  name: 'Solomon Smith',
  role: 'Forward Deployed Engineer',
  /** The core line: under the role here, and the heading of the About page. */
  line: "In a kitchen, nothing leaves the pass until it's right. I build AI the same way: it quotes its source or it refuses.",
  sub: ['ML and AI systems', 'B.S. Computer Science, CSUSB (Dec 2026)', 'Available January 2027'],
  availability: 'Based in Montclair, CA. Open to relocation or remote.',
} as const;

export const contact = {
  heading: 'Hiring a Forward Deployed Engineer?',
  body: "I'm available full-time from January 2027, based in Montclair, CA, and open to remote work or relocation. Email reaches me fastest.",
} as const;

export const homeMeta = {
  title: 'Solomon Smith: Forward Deployed Engineer',
  description:
    'Solomon Smith, Forward Deployed Engineer for ML and AI systems. Founding Engineer at Recursa AI / CourtRules, building grounded, fail-closed legal AI. B.S. Computer Science, CSU San Bernardino, December 2026. Available January 2027. Based in Montclair, CA, open to relocation or remote.',
} as const;
