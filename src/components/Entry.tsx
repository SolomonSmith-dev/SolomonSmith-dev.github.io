// One resume row: title and organisation, dates on the right, then the detail.
// Rows are separated by a hairline, not boxed in cards.

import * as stylex from '@stylexjs/stylex';
import {Link} from '@astryxdesign/core/Link';
import {List, ListItem} from '@astryxdesign/core/List';
import {Text} from '@astryxdesign/core/Text';
import type {ResumeEntry} from '../content/resumeSchema';

const styles = stylex.create({
  entry: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-2)',
    paddingBlock: 'var(--spacing-4)',
    borderBlockEndWidth: '1px',
    borderBlockEndStyle: 'solid',
    borderBlockEndColor: 'var(--color-border)',
  },
  head: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: 'var(--spacing-1) var(--spacing-4)',
  },
  meta: {
    fontFamily: 'var(--font-family-code)',
    fontSize: 'var(--font-size-sm)',
    fontVariantNumeric: 'tabular-nums',
    color: 'var(--color-text-secondary)',
  },
});

export function Entry({title, url, org, meta, notes = [], bullets = []}: Partial<ResumeEntry> & {title: string}) {
  return (
    <div {...stylex.props(styles.entry)}>
      <div {...stylex.props(styles.head)}>
        <Text as="h3" weight="semibold">
          {url ? (
            <Link href={url} weight="semibold" hasUnderline>
              {title}
            </Link>
          ) : (
            title
          )}
          {org ? (
            <Text weight="normal" color="secondary">
              {' · '}
              {org}
            </Text>
          ) : null}
        </Text>
        {meta ? <span {...stylex.props(styles.meta)}>{meta}</span> : null}
      </div>
      {notes.map((note) => (
        <Text key={note} type="supporting" color="secondary" as="p" display="block">
          {note}
        </Text>
      ))}
      {bullets.length ? (
        <List density="compact" listStyle="disc">
          {bullets.map((bullet) => (
            <ListItem key={bullet} label={<Text color="secondary">{bullet}</Text>} />
          ))}
        </List>
      ) : null}
    </div>
  );
}
