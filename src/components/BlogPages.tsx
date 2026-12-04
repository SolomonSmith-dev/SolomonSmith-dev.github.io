// The writing index and one post. Dates arrive formatted from src/lib/posts.ts.

import * as stylex from '@stylexjs/stylex';
import {Heading} from '@astryxdesign/core/Heading';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {BogolanRule} from './BogolanRule';
import {Page, Prose} from './Page';

type Dated = {iso: string; label: string};

const styles = stylex.create({
  list: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    maxInlineSize: '52rem',
  },
  item: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-2)',
    paddingBlock: 'var(--spacing-6)',
    borderBlockEndWidth: '1px',
    borderBlockEndStyle: 'solid',
    borderBlockEndColor: 'var(--color-border)',
  },
  date: {
    fontFamily: 'var(--font-family-code)',
    fontSize: 'var(--font-size-sm)',
    fontVariantNumeric: 'tabular-nums',
    color: 'var(--color-text-secondary)',
  },
  excerpt: {
    maxInlineSize: 'var(--a3-measure)',
  },
});

function DateLine({date}: {date: Dated}) {
  return (
    <time dateTime={date.iso} {...stylex.props(styles.date)}>
      {date.label}
    </time>
  );
}

export function BlogIndex({
  posts,
}: {
  posts: Array<{href: string; title: string; date: Dated; excerpt: string}>;
}) {
  return (
    <Page heading="Writing" lede="Project updates, build logs, and technical notes from the work in progress.">
      <ul {...stylex.props(styles.list)}>
        {posts.map((post) => (
          <li key={post.href} {...stylex.props(styles.item)}>
            <DateLine date={post.date} />
            <Heading level={2} textWrap="balance">
              <Link href={post.href} color="inherit" type="inherit">
                {post.title}
              </Link>
            </Heading>
            <div {...stylex.props(styles.excerpt)}>
              <Text color="secondary" as="p" display="block">
                {post.excerpt}
              </Text>
            </div>
          </li>
        ))}
      </ul>
    </Page>
  );
}

export function PostPage({
  title,
  description,
  date,
  body,
}: {
  title: string;
  description: string;
  date: Dated;
  body: string;
}) {
  return (
    <Page label={<DateLine date={date} />} heading={title} lede={description}>
      <BogolanRule />
      <Prose>{body}</Prose>
      <Link href="/blog/" isStandalone>
        &larr; All writing
      </Link>
    </Page>
  );
}
