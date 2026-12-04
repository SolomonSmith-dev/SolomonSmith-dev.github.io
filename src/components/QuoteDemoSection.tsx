// The server-rendered frame of the quote verifier demo: the anchor target
// (#frcp-demo), what the demo is, and the source excerpt. It reads without
// JavaScript. The form arrives as `children`, an island.

import type {ReactNode} from 'react';
import * as stylex from '@stylexjs/stylex';
import {Heading} from '@astryxdesign/core/Heading';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {SOURCE_ID, SOURCE_TEXT, SOURCE_URL} from '../lib/verifyQuote';

const styles = stylex.create({
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-4)',
    maxInlineSize: 'var(--a3-measure)',
  },
  // The source is set apart by a hairline above and below, as a quoted text.
  source: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-2)',
    paddingBlock: 'var(--spacing-4)',
    borderBlockWidth: '1px',
    borderBlockStyle: 'solid',
    borderBlockColor: 'var(--color-border)',
  },
  quote: {
    margin: 0,
  },
  code: {
    fontFamily: 'var(--font-family-code)',
  },
  // Room for the island before it mounts, so a visitor who arrives on the
  // anchor stays on the demo while the form appears.
  form: {
    minBlockSize: '28rem',
  },
});

export function QuoteDemoSection({children}: {children: ReactNode}) {
  return (
    <section id="frcp-demo" aria-labelledby="frcp-demo-title" {...stylex.props(styles.section)}>
      <Heading level={2} id="frcp-demo-title">
        Interactive verifier demo: FRCP 6(a) fail-closed quote check
      </Heading>
      <Text as="p" display="block">
        Try the citation gate with a public rule excerpt. This standalone illustration runs entirely in your browser,
        with no model, API, or production CourtRules code. It verifies quoted text only, not legal applicability or a
        calculated deadline.
      </Text>
      <div {...stylex.props(styles.source)}>
        <Text type="supporting" color="secondary" as="p" display="block">
          Source <code {...stylex.props(styles.code)}>{SOURCE_ID}</code> &middot;{' '}
          <Link href={SOURCE_URL} type="supporting">
            FRCP 6(a)(1)(B)
          </Link>
        </Text>
        <blockquote {...stylex.props(styles.quote)}>
          <Text type="large" weight="normal" as="p" display="block">
            {SOURCE_TEXT}
          </Text>
        </blockquote>
        <Text type="supporting" color="secondary" as="p" display="block">
          Excerpt for periods stated in days or a longer unit. This excerpt does not establish a motion's filing
          deadline.
        </Text>
      </div>
      <div {...stylex.props(styles.form)}>{children}</div>
      <noscript>Enable JavaScript to run this local demo. No quote has been verified.</noscript>
    </section>
  );
}
