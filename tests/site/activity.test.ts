// What /log/ reads: the weekly activity data and Solomon's notes.

import {describe, expect, it} from 'vitest';
import {plural, weekRange, weeks} from '../../src/lib/activity';

const totals = {repos: 0, commits: 0, prs: 0, releases: 0, new_repos: 0};
const week = (week_start: string, week_end: string) => ({week_start, week_end, repos: [], private: null, totals});
const log = [week('2026-10-26', '2026-11-01'), week('2026-10-19', '2026-10-25')];

describe('weekly activity', () => {
  it('reads the data on this branch', () => {
    expect(weeks().length).toBeGreaterThan(0);
  });

  it('puts each note on the week that starts on its Monday', () => {
    const yaml = '# a comment\n- week: 2026-10-19\n  note: "Built Sentinel."\n';
    expect(weeks(log, yaml).map((w) => w.notes)).toEqual([[], ['Built Sentinel.']]);
  });

  it('accepts a notes file that holds only comments', () => {
    expect(weeks(log, '# nothing yet\n').flatMap((w) => w.notes)).toEqual([]);
  });

  it('fails on data of the wrong shape instead of showing a wrong page', () => {
    const {totals: _drop, ...broken} = log[0];
    expect(() => weeks([broken], '')).toThrow();
    expect(() => weeks(log, '- week: 2026-10-19\n')).toThrow();
  });

  it('writes the range and the counts as the Jekyll page did', () => {
    expect(weekRange(log[0])).toBe('Oct 26 to Nov 1, 2026');
    expect([plural(1, 'commit'), plural(0, 'release'), plural(2, 'repo')]).toEqual(['1 commit', '0 releases', '2 repos']);
  });
});
