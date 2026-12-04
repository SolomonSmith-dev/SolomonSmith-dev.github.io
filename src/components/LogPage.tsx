// The weekly log: one section per week, one row per repository. Dense data is
// rows with hairlines, not cards.

import * as stylex from '@stylexjs/stylex';
import {Heading} from '@astryxdesign/core/Heading';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {plural, weekRange, type Week} from '../lib/activity';
import {Page} from './Page';

const PHONE = '@media (max-width: 40rem)';
/** Merged pull requests listed per repository before "and N more". */
const SHOWN_PRS = 5;

const styles = stylex.create({
  week: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-3)',
    maxInlineSize: '52rem',
  },
  rows: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
  },
  row: {
    display: 'grid',
    gridTemplateColumns: {default: '14rem 1fr', [PHONE]: '1fr'},
    gap: 'var(--spacing-1) var(--spacing-4)',
    paddingBlock: 'var(--spacing-4)',
    borderBlockStartWidth: '1px',
    borderBlockStartStyle: 'solid',
    borderBlockStartColor: 'var(--color-border)',
  },
  repo: {
    fontFamily: 'var(--font-family-code)',
    fontSize: 'var(--font-size-sm)',
  },
  new: {
    display: 'block',
    fontFamily: 'var(--font-family-body)',
    color: 'var(--color-text-secondary)',
  },
  detail: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-1)',
    minInlineSize: 0,
  },
  items: {
    margin: 0,
    paddingInlineStart: 'var(--spacing-4)',
    fontFamily: 'var(--font-family-body)',
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-secondary)',
  },
});

function counts(parts: Array<[number, string] | null>): string {
  return parts
    .filter((p) => p !== null)
    .map(([n, noun]) => plural(n, noun))
    .join(' · ');
}

function Repo({repo}: {repo: Week['repos'][number]}) {
  const {prs, releases, commit_messages: messages} = repo;
  return (
    <li {...stylex.props(styles.row)}>
      <span {...stylex.props(styles.repo)}>
        {repo.url ? (
          <Link href={repo.url} type="inherit">
            {repo.name}
          </Link>
        ) : (
          repo.name
        )}
        {repo.new ? <span {...stylex.props(styles.new)}> New</span> : null}
      </span>
      <div {...stylex.props(styles.detail)}>
        <Text weight="semibold" hasTabularNumbers>
          {counts([
            [repo.commits, 'commit'],
            prs.length ? [prs.length, 'merged PR'] : null,
            releases.length ? [releases.length, 'release'] : null,
          ])}
        </Text>
        {prs.length || releases.length || messages.length ? (
          <ul {...stylex.props(styles.items)}>
            {releases.map((release) => (
              <li key={release.url}>
                Released{' '}
                <Link href={release.url} type="inherit">
                  {release.name}
                </Link>
              </li>
            ))}
            {prs.slice(0, SHOWN_PRS).map((pr) => (
              <li key={pr.number}>
                Merged{' '}
                {/* A private repo has no public pages to link to. */}
                {repo.url ? (
                  <Link href={pr.url} type="inherit">
                    #{pr.number}
                  </Link>
                ) : (
                  `#${pr.number}`
                )}
                : {pr.title}
              </li>
            ))}
            {prs.length > SHOWN_PRS ? <li>and {prs.length - SHOWN_PRS} more merged PRs</li> : null}
            {messages.map((message, i) => (
              <li key={i}>{message}</li>
            ))}
          </ul>
        ) : null}
      </div>
    </li>
  );
}

function WeekSection({week}: {week: Week}) {
  const {totals, private: hidden} = week;
  const id = `week-${week.week_start}`;
  return (
    <section aria-labelledby={id} {...stylex.props(styles.week)}>
      <Heading level={2} id={id}>
        {weekRange(week)}
      </Heading>
      {week.notes.map((note) => (
        <Text key={note} as="p" display="block">
          {note}
        </Text>
      ))}
      {totals.repos === 0 ? (
        <Text color="secondary" as="p" display="block">
          No GitHub activity this week.
        </Text>
      ) : (
        <>
          <Text type="supporting" color="secondary" as="p" display="block" hasTabularNumbers>
            {counts([
              [totals.commits, 'commit'],
              [totals.prs, 'merged PR'],
              [totals.releases, 'release'],
              [totals.repos, 'repo'],
            ])}
            {totals.new_repos > 0 ? ` (${totals.new_repos} new)` : null}
          </Text>
          <ul {...stylex.props(styles.rows)}>
            {week.repos.map((repo) => (
              <Repo key={repo.name} repo={repo} />
            ))}
            {hidden ? (
              <li {...stylex.props(styles.row)}>
                <span {...stylex.props(styles.repo)}>Private work</span>
                <Text weight="semibold" hasTabularNumbers>
                  {counts([
                    [hidden.repos, 'repo'],
                    [hidden.commits, 'commit'],
                    hidden.prs > 0 ? [hidden.prs, 'merged PR'] : null,
                    hidden.releases > 0 ? [hidden.releases, 'release'] : null,
                  ])}
                  {hidden.new_repos > 0 ? ` · ${hidden.new_repos} new` : null}
                </Text>
              </li>
            ) : null}
          </ul>
        </>
      )}
    </section>
  );
}

export function LogPage({weeks}: {weeks: Week[]}) {
  return (
    <Page
      heading="Log"
      lede="What I worked on, week by week. Activity counts come from the GitHub API through scripts/activity.py. Notes are mine."
    >
      {weeks.map((week) => (
        <WeekSection key={week.week_start} week={week} />
      ))}
      <Text type="supporting" color="secondary" as="p" display="block">
        Commits are counted on each repo&apos;s default branch. Private repos are shown as totals only.
      </Text>
    </Page>
  );
}
