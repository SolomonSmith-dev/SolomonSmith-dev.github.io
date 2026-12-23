// The home page opening: the name, the role line and the core line, the facts,
// then the contact route and the resume, then the proof points as one paragraph.
// The buttons come before the paragraph so a phone shows them without scrolling.
// Left-aligned on the reading measure; never centred.

import * as stylex from '@stylexjs/stylex';
import {Button} from '@astryxdesign/core/Button';
import {Heading} from '@astryxdesign/core/Heading';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {contactHref, site} from '../../site';
import {hero} from './homeContent';

const REDUCED = '@media (prefers-reduced-motion: reduce)';
const PHONE = '@media (max-width: 40rem)';

// The one motion on the page: the opening settles in once on load
// (state change: loaded). 240 ms, house ease. Off under reduced motion.
const settle = stylex.keyframes({
  from: {opacity: 0, transform: 'translateY(0.25rem)'},
  to: {opacity: 1, transform: 'none'},
});

const styles = stylex.create({
  hero: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-6)',
    maxInlineSize: '46rem',
    animationName: {default: settle, [REDUCED]: 'none'},
    animationDuration: '240ms',
    animationTimingFunction: 'var(--a3-ease)',
    animationFillMode: 'both',
  },
  titleBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-4)',
  },
  name: {
    display: 'block',
    fontFamily: 'var(--font-family-body)',
    fontSize: 'var(--font-size-lg)',
    fontWeight: 600,
    lineHeight: 1.3,
    letterSpacing: 0,
    color: 'var(--color-text-primary)',
    marginBlockEnd: 'var(--spacing-3)',
  },
  role: {
    display: 'block',
    letterSpacing: '-0.015em',
  },
  sub: {
    display: 'flex',
    // Phones stack the three facts, so no separator dot starts a line.
    flexDirection: {default: 'row', [PHONE]: 'column'},
    flexWrap: 'wrap',
    columnGap: 'var(--spacing-3)',
    rowGap: 'var(--spacing-1)',
    margin: 0,
    padding: 0,
    listStyle: 'none',
  },
  subItem: {
    display: 'inline-flex',
    alignItems: 'baseline',
    gap: 'var(--spacing-3)',
  },
  dot: {
    display: {default: 'inline', [PHONE]: 'none'},
    color: 'var(--color-border-emphasized)',
  },
  lede: {
    maxInlineSize: 'var(--a3-measure)',
  },
  actions: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 'var(--spacing-6)',
    rowGap: 'var(--spacing-3)',
  },
  buttons: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 'var(--spacing-3)',
  },
  profiles: {
    display: 'flex',
    gap: 'var(--spacing-6)',
  },
});

/** `courtrulesUrl` is the CourtRules product link from its collection entry. */
export function HomeHero({courtrulesUrl}: {courtrulesUrl?: string}) {
  return (
    <section {...stylex.props(styles.hero)} aria-labelledby="home-title">
      <div {...stylex.props(styles.titleBlock)}>
        <Heading level={1} type="display-1" id="home-title" textWrap="balance">
          <span {...stylex.props(styles.name)}>{hero.name}</span>{' '}
          <span {...stylex.props(styles.role)}>{hero.role}</span>
        </Heading>
        <div {...stylex.props(styles.lede)}>
          <Text type="body" as="p" display="block" textWrap="pretty">
            {hero.line}
          </Text>
        </div>
        <ul role="list" {...stylex.props(styles.sub)} aria-label="At a glance">
          {hero.sub.map((item, i) => (
            <li key={item} {...stylex.props(styles.subItem)}>
              {i > 0 ? (
                <span aria-hidden="true" {...stylex.props(styles.dot)}>
                  &middot;
                </span>
              ) : null}
              <Text type="body" color="secondary">
                {item}
              </Text>
            </li>
          ))}
        </ul>
      </div>

      <div {...stylex.props(styles.actions)}>
        <div {...stylex.props(styles.buttons)}>
          <Button variant="primary" label="Email me" href={contactHref} />
          <Button label="Download resume" href={site.resumePdf} />
        </div>
        <div {...stylex.props(styles.profiles)}>
          <Link href={site.github} rel="noopener">
            GitHub
          </Link>
          <Link href={site.linkedin} rel="noopener">
            LinkedIn
          </Link>
        </div>
      </div>
      <div {...stylex.props(styles.lede)}>
        <Text type="large" weight="normal" as="p" display="block">
          Founding Engineer building grounded, fail-closed legal AI at Recursa AI /{' '}
          {courtrulesUrl ? (
            // Underlined: inside a paragraph, colour alone does not mark a link.
            <Link href={courtrulesUrl} rel="noopener" type="inherit" hasUnderline>
              CourtRules
            </Link>
          ) : (
            'CourtRules'
          )}
          . Before Computer Science, I spent 10+ years leading high-pressure kitchens, from dishwasher to Head Chef.
          Now I ship production AI systems directly with end users, under real-world constraints.
        </Text>
      </div>
      <Text type="supporting" color="secondary" as="p" display="block">
        {hero.availability}
      </Text>
    </section>
  );
}
