// The frame of a plain page: one left-aligned column with the page name, the
// heading and the lede, then the content. Same spacing as the project page.

import type {ReactNode} from 'react';
import * as stylex from '@stylexjs/stylex';
import {CodeBlock} from '@astryxdesign/core/CodeBlock';
import {Heading} from '@astryxdesign/core/Heading';
import {Markdown} from '@astryxdesign/core/Markdown';
import {Text} from '@astryxdesign/core/Text';

const styles = stylex.create({
  article: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--a3-space-8)',
    overflowWrap: 'anywhere',
  },
  intro: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-4)',
    maxInlineSize: '52rem',
  },
  label: {
    fontFamily: 'var(--font-family-code)',
    fontSize: 'var(--font-size-sm)',
    letterSpacing: '0.02em',
    color: 'var(--color-text-secondary)',
  },
  // A heading that is a whole sentence or two: one step down the type scale.
  longHeading: {
    fontSize: 'var(--font-size-2xl)',
    lineHeight: 'var(--text-heading-2-leading)',
  },
  measure: {
    maxInlineSize: 'var(--a3-measure)',
  },
  actions: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 'var(--spacing-4)',
  },
});

type Props = {
  /** A small mono line above the heading. Only where it adds to the heading. */
  label?: ReactNode;
  heading: string;
  isLongHeading?: boolean;
  lede?: string;
  children?: ReactNode;
};

export function Page({label, heading, isLongHeading, lede, children}: Props) {
  return (
    <article {...stylex.props(styles.article)}>
      <header {...stylex.props(styles.intro)}>
        {label ? <span {...stylex.props(styles.label)}>{label}</span> : null}
        <Heading level={1} textWrap="balance" xstyle={isLongHeading && styles.longHeading}>
          {heading}
        </Heading>
        {lede ? (
          <div {...stylex.props(styles.measure)}>
            <Text type="large" weight="normal" color="secondary" as="p" display="block">
              {lede}
            </Text>
          </div>
        ) : null}
      </header>
      {children}
    </article>
  );
}

// The default code block has a copy button, which would need page JavaScript.
// Long lines wrap, so a phone never has to scroll a block sideways.
function Code({code, language}: {code: string; language?: string}) {
  return <CodeBlock code={code} language={language} hasCopyButton={false} hasLanguageLabel={false} isWrapped width="100%" />;
}

/** Markdown text at the reading measure. */
export function Prose({children}: {children: string}) {
  return (
    <div {...stylex.props(styles.measure)}>
      <Markdown contentWidth="100%" components={{code: Code}}>
        {children}
      </Markdown>
    </div>
  );
}

/** A row of buttons or links. */
export function Actions({children}: {children: ReactNode}) {
  return <div {...stylex.props(styles.actions)}>{children}</div>;
}
