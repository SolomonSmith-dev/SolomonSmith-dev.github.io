// The projects list: one column of rows, each led by the project's one
// measured result. Everything shown comes from the content collection.
//
// Rows, not cards. On wide screens the split is asymmetric (a narrow result
// strip beside a wide text strip), and the Bogolan dotted rule separates rows.

import * as stylex from '@stylexjs/stylex';
import {Heading} from '@astryxdesign/core/Heading';
import {Link} from '@astryxdesign/core/Link';
import {Markdown} from '@astryxdesign/core/Markdown';
import {Text} from '@astryxdesign/core/Text';
import type {Project} from '../content/schema';
import {BogolanRule} from './BogolanRule';

export type ListedProject = {slug: string; data: Project};

const WIDE = '@media (min-width: 48rem)';

const styles = stylex.create({
  page: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-8)',
  },
  intro: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-4)',
    maxInlineSize: 'var(--a3-measure)',
  },
  list: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
  },
  row: {
    display: 'grid',
    gridTemplateColumns: {default: 'minmax(0, 1fr)', [WIDE]: 'minmax(0, 15rem) minmax(0, 1fr)'},
    // DOM order is title, result, text. On wide screens the result takes
    // its own column, so a visitor reads the number first.
    gridTemplateAreas: {default: '"title" "result" "text"', [WIDE]: '"result title" "result text"'},
    gridTemplateRows: {default: 'auto auto auto', [WIDE]: 'auto 1fr'},
    columnGap: 'var(--spacing-8)',
    rowGap: 'var(--spacing-3)',
    paddingBlock: 'var(--spacing-8)',
  },
  title: {
    gridArea: 'title',
  },
  result: {
    gridArea: 'result',
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-1)',
    margin: 0,
  },
  value: {
    fontFamily: 'var(--font-family-code)',
    fontSize: 'var(--font-size-2xl)',
    whiteSpace: 'nowrap',
    fontWeight: 500,
    fontVariantNumeric: 'tabular-nums',
    lineHeight: 1.1,
    color: 'var(--color-text-primary)',
  },
  label: {
    maxInlineSize: '24rem',
  },
  text: {
    gridArea: 'text',
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-3)',
    maxInlineSize: 'var(--a3-measure)',
  },
  meta: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 'var(--spacing-6)',
    rowGap: 'var(--spacing-1)',
  },
  metaItem: {
    display: 'inline-flex',
    alignItems: 'center',
    minBlockSize: 'var(--size-element-md)',
  },
  archiveSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-4)',
    paddingBlockStart: 'var(--spacing-6)',
  },
  archiveRow: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-2)',
    paddingBlock: 'var(--spacing-4)',
    maxInlineSize: 'var(--a3-measure)',
  },
  archiveHead: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: 'var(--spacing-3)',
    rowGap: 'var(--spacing-1)',
  },
});

function Row({slug, data}: ListedProject) {
  const href = `/projects/${slug}/`;
  const [primary] = data.links;
  return (
    <div {...stylex.props(styles.row)}>
      <div {...stylex.props(styles.title)}>
        <Heading level={2}>
          <Link href={href} type="inherit" color="inherit">
            {data.title}
          </Link>
        </Heading>
      </div>
      <p {...stylex.props(styles.result)}>
        <span {...stylex.props(styles.value)}>{data.result.value}</span>
        <span {...stylex.props(styles.label)}>
          <Text type="supporting" color="secondary">
            <Markdown display="inline">{data.result.label}</Markdown>
          </Text>
        </span>
      </p>
      <div {...stylex.props(styles.text)}>
        <Text as="p" display="block">
          {data.heading}
        </Text>
        <div {...stylex.props(styles.meta)}>
          <span {...stylex.props(styles.metaItem)}>
            <Text type="supporting" color="secondary">
              {data.status}
            </Text>
          </span>
          <span {...stylex.props(styles.metaItem)}>
            <Link href={href} type="supporting" label={`Case study: ${data.title}`}>
              Case study
            </Link>
          </span>
          {data.demo ? (
            <span {...stylex.props(styles.metaItem)}>
              <Link href={`${href}#${data.demo}`} type="supporting" label={`Try the verifier: ${data.title}`}>
                Try the verifier
              </Link>
            </span>
          ) : null}
          {primary ? (
            <span {...stylex.props(styles.metaItem)}>
              <Link href={primary.url} type="supporting" label={`${primary.label}: ${data.title}`} rel="noopener">
                {primary.label}
              </Link>
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ArchiveRow({slug, data}: ListedProject) {
  const href = `/projects/${slug}/`;
  const [primary] = data.links;
  return (
    <div {...stylex.props(styles.archiveRow)}>
      <div {...stylex.props(styles.archiveHead)}>
        <Heading level={3}>
          <Link href={href} type="inherit" color="inherit">
            {data.title}
          </Link>
        </Heading>
        <Text type="supporting" color="secondary">
          {data.status}
        </Text>
      </div>
      <Text as="p" display="block">
        {data.heading}
      </Text>
      <Text type="supporting" color="secondary" as="p" display="block">
        {data.result.value} <Markdown display="inline">{data.result.label}</Markdown>
      </Text>
      <div {...stylex.props(styles.meta)}>
        <span {...stylex.props(styles.metaItem)}>
          <Link href={href} type="supporting" label={`Case study: ${data.title}`}>
            Case study
          </Link>
        </span>
        {primary ? (
          <span {...stylex.props(styles.metaItem)}>
            <Link href={primary.url} type="supporting" label={`${primary.label}: ${data.title}`} rel="noopener">
              {primary.label}
            </Link>
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function ProjectList({lede, projects}: {lede: string; projects: ListedProject[]}) {
  const flagship = projects.filter((p) => p.data.tier === 'flagship');
  const archive = projects.filter((p) => p.data.tier === 'archive');
  return (
    <div {...stylex.props(styles.page)}>
      <header {...stylex.props(styles.intro)}>
        <Heading level={1}>Work</Heading>
        <Text type="large" weight="normal" color="secondary" as="p" display="block">
          {lede}
        </Text>
      </header>
      {/* Safari VoiceOver drops list semantics when list-style is none. */}
      <ol role="list" {...stylex.props(styles.list)}>
        {flagship.map((p) => (
          <li key={p.slug}>
            <BogolanRule />
            <Row {...p} />
          </li>
        ))}
      </ol>
      {archive.length > 0 ? (
        <section aria-labelledby="archive-title" {...stylex.props(styles.archiveSection)}>
          <Heading level={2} id="archive-title">
            Archive
          </Heading>
          <ol role="list" {...stylex.props(styles.list)}>
            {archive.map((p) => (
              <li key={p.slug}>
                <BogolanRule />
                <ArchiveRow {...p} />
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
}
