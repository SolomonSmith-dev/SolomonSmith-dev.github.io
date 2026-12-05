// Evidence: each number beside the command or file that reproduces it.
// Replaces the Jekyll `{: .evidence}` Markdown table.
//
// Wide screens get an Astryx Table. On a phone, two columns of code paths
// are too narrow to read, so the same rows render as a stacked list instead
// (the pattern Astryx's Table docs recommend for phone-first pages).

import * as stylex from '@stylexjs/stylex';
import {Heading} from '@astryxdesign/core/Heading';
import {Markdown} from '@astryxdesign/core/Markdown';
import {Table} from '@astryxdesign/core/Table';
import {Text} from '@astryxdesign/core/Text';
import type {Project} from '../content/schema';

type Row = Project['evidence'][number] & {id: string};

const PHONE = '@media (max-width: 40rem)';

const styles = stylex.create({
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-4)',
    maxInlineSize: '52rem',
  },
  wide: {
    display: {default: 'block', [PHONE]: 'none'},
  },
  stacked: {
    display: {default: 'none', [PHONE]: 'block'},
    margin: 0,
    padding: 0,
  },
  item: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-1)',
    paddingBlock: 'var(--spacing-4)',
    borderBlockEndWidth: '1px',
    borderBlockEndStyle: 'solid',
    borderBlockEndColor: 'var(--color-border)',
  },
  dd: {
    margin: 0,
  },
  notes: {
    maxInlineSize: 'var(--a3-measure)',
  },
});

function Result({text}: {text: string}) {
  return (
    <Text weight="semibold" hasTabularNumbers>
      <Markdown display="inline">{text}</Markdown>
    </Text>
  );
}

function Reproduce({text}: {text: string}) {
  return (
    <Text type="supporting" color="secondary">
      <Markdown display="inline">{text}</Markdown>
    </Text>
  );
}

type Props = {
  rows: Project['evidence'];
  /** Heading of the second column. */
  sourceHeading: string;
  intro?: string;
  notes?: string;
};

export function Evidence({rows, sourceHeading, intro, notes}: Props) {
  const data: Row[] = rows.map((r, i) => ({...r, id: String(i)}));
  return (
    <section aria-labelledby="evidence" {...stylex.props(styles.section)}>
      <Heading level={2} id="evidence">
        Evidence
      </Heading>
      {intro ? (
        <div {...stylex.props(styles.notes)}>
          <Markdown contentWidth="100%">{intro}</Markdown>
        </div>
      ) : null}
      <div {...stylex.props(styles.wide)}>
        <Table<Row>
          data={data}
          idKey="id"
          verticalAlign="top"
          columns={[
            {key: 'result', header: 'Number', width: {type: 'proportional', value: 9}, renderCell: (r) => <Result text={r.result} />},
            {key: 'reproduce', header: sourceHeading, width: {type: 'proportional', value: 11}, renderCell: (r) => <Reproduce text={r.reproduce} />},
          ]}
        />
      </div>
      <dl {...stylex.props(styles.stacked)}>
        {data.map((r) => (
          <div key={r.id} {...stylex.props(styles.item)}>
            <dt>
              <Result text={r.result} />
            </dt>
            <dd {...stylex.props(styles.dd)}>
              <Reproduce text={r.reproduce} />
            </dd>
          </div>
        ))}
      </dl>
      {notes ? (
        <div {...stylex.props(styles.notes)}>
          <Markdown contentWidth="100%">{notes}</Markdown>
        </div>
      ) : null}
    </section>
  );
}
