// The weekly GitHub activity that /log/ shows.
//
// The data is written by scripts/activity.py and the notes by hand. Both are
// read from where they are today (_data/); change the two imports here if they
// move. A change of shape fails the build instead of showing a wrong page.

import {z} from 'astro/zod';
import {parse} from 'yaml';
import activityLog from '../../_data/activity_log.json';
import notesYaml from '../../_data/log_notes.yml?raw';

const count = z.number().int().nonnegative();

const week = z.object({
  week_start: z.iso.date(),
  week_end: z.iso.date(),
  repos: z.array(
    z.object({
      name: z.string(),
      url: z.url().nullable(),
      new: z.boolean(),
      commits: count,
      commit_messages: z.array(z.string()),
      prs: z.array(z.object({number: count, title: z.string(), url: z.url()})),
      releases: z.array(z.object({name: z.string(), url: z.url()})),
    }),
  ),
  private: z.object({repos: count, commits: count, prs: count, releases: count, new_repos: count}).nullable(),
  totals: z.object({repos: count, commits: count, prs: count, releases: count, new_repos: count}),
});

export type Week = z.infer<typeof week> & {notes: string[]};

// A YAML date such as 2026-10-19 arrives as a string here (YAML 1.2).
const notes = z
  .array(z.object({week: z.iso.date(), note: z.string().min(1)}))
  .nullable()
  .transform((n) => n ?? []);

/** Weeks in the order of the data file (newest first), each with its notes. */
export function weeks(log: unknown = activityLog, yaml: string = notesYaml): Week[] {
  const all = notes.parse(parse(yaml));
  return z
    .array(week)
    .parse(log)
    .map((w) => ({...w, notes: all.filter((n) => n.week === w.week_start).map((n) => n.note)}));
}

/** "Nov 23 to Nov 29, 2026". The data holds calendar dates, so read them as UTC. */
export function weekRange(w: Pick<Week, 'week_start' | 'week_end'>): string {
  const format = (iso: string, withYear: boolean) =>
    new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      ...(withYear ? {year: 'numeric' as const} : {}),
      timeZone: 'UTC',
    }).format(new Date(`${iso}T00:00:00Z`));
  return `${format(w.week_start, false)} to ${format(w.week_end, true)}`;
}

/** "1 commit", "2 commits". */
export function plural(n: number, noun: string): string {
  return `${n} ${noun}${n === 1 ? '' : 's'}`;
}
