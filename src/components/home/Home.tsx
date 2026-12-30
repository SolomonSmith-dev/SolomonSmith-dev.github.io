// The home page (#27, direction A: text-led, Solomon's pick). One column,
// results first, after andreas.vision: the role line and proof points as
// prose, then the four lead projects as a plain list (a linked title, one
// sentence and its one measured result written into the line), then the
// contact close. Every project fact comes from the content collection.
//
// No metric strip, no card grid, no centred hero, no gradient.

import * as stylex from '@stylexjs/stylex';
import {Button} from '@astryxdesign/core/Button';
import {Heading} from '@astryxdesign/core/Heading';
import {Link} from '@astryxdesign/core/Link';
import {Markdown} from '@astryxdesign/core/Markdown';
import {Text} from '@astryxdesign/core/Text';
import {contactHref, site} from '../../site';
import {BogolanRule} from '../BogolanRule';
import {HomeHero} from './HomeHero';
import {contact, type LeadProject} from './homeContent';

const styles = stylex.create({
  page: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-12)',
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-8)',
  },
  head: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 'var(--spacing-4)',
    maxInlineSize: 'var(--a3-measure)',
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-10)',
    margin: 0,
    padding: 0,
    listStyle: 'none',
    maxInlineSize: 'var(--a3-measure)',
  },
  item: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-2)',
  },
  titleRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: 'var(--spacing-3)',
    rowGap: 'var(--spacing-1)',
  },
  value: {
    fontWeight: 600,
    color: 'var(--color-text-primary)',
    fontVariantNumeric: 'tabular-nums',
  },
  contact: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-6)',
    maxInlineSize: 'var(--a3-measure)',
  },
  contactActions: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 'var(--spacing-4)',
    rowGap: 'var(--spacing-3)',
  },
  copyButton: {
    outlineStyle: {default: 'none', ':focus-visible': 'var(--focus-outline-style)'},
    outlineWidth: 'var(--focus-outline-width)',
    outlineColor: 'var(--focus-outline-color)',
    outlineOffset: 'var(--focus-outline-offset)',
    minBlockSize: 'var(--size-element-md)',
    paddingInline: 'var(--spacing-4)',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'var(--color-border-emphasized)',
    borderRadius: 'var(--radius-full)',
    backgroundColor: {
      default: 'transparent',
      ':hover': 'var(--color-overlay-hover)',
      ':active': 'var(--color-overlay-pressed)',
    },
    color: 'var(--color-text-primary)',
    fontFamily: 'var(--font-family-body)',
    fontSize: 'var(--font-size-sm)',
    fontWeight: 500,
    cursor: 'pointer',
  },
  copyStatus: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-secondary)',
  },
});

export function Home({projects}: {projects: LeadProject[]}) {
  const courtrules = projects.find((p) => p.slug === 'courtrules');
  return (
    <div {...stylex.props(styles.page)}>
      <HomeHero courtrulesUrl={courtrules?.data.links.find((l) => l.label === 'Product')?.url} />
      <BogolanRule />

      <section {...stylex.props(styles.section)} aria-labelledby="work-title" id="work">
        <div {...stylex.props(styles.head)}>
          <Heading level={2} id="work-title">
            Selected work
          </Heading>
          <Link href="/projects/">All projects</Link>
        </div>
        {/* role="list": Safari drops list semantics when list-style is none. */}
        <ul role="list" {...stylex.props(styles.list)}>
          {projects.map(({slug, data}) => (
            <li key={slug} {...stylex.props(styles.item)}>
              <div {...stylex.props(styles.titleRow)}>
                <Heading level={3}>
                  <Link href={`/projects/${slug}/`} type="inherit">
                    {data.title}
                  </Link>
                </Heading>
                <Text type="supporting" color="secondary">
                  {data.status}
                </Text>
              </div>
              <Text type="body" as="p" display="block">
                {data.heading}
              </Text>
              <Text type="body" color="secondary" as="p" display="block">
                <span {...stylex.props(styles.value)}>{data.result.value}</span>{' '}
                <Markdown display="inline">{data.result.label}</Markdown>.
              </Text>
            </li>
          ))}
        </ul>
      </section>

      <BogolanRule />

      <section {...stylex.props(styles.contact)} aria-labelledby="contact-title" id="contact">
        <Heading level={2} id="contact-title" textWrap="balance">
          {contact.heading}
        </Heading>
        <Text type="body" color="secondary" as="p" display="block">
          {contact.body}
        </Text>
        <div {...stylex.props(styles.contactActions)}>
          <Button variant="primary" label="Email me" href={contactHref} />
          <button type="button" data-copy-email={site.email} {...stylex.props(styles.copyButton)}>
            Copy email
          </button>
          <span data-copy-status="" role="status" aria-live="polite" {...stylex.props(styles.copyStatus)} />
          <Text type="supporting" color="secondary">
            {site.email}
          </Text>
          <Link href={site.resumePdf}>Resume (PDF)</Link>
        </div>
      </section>
    </div>
  );
}
