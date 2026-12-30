// The site shell: skip link, top navigation, main column and footer.
// Rendered on the server only; it ships no JavaScript. The theme toggle
// arrives as the `toggle` slot, which Astro hydrates as its own island.
//
// Layout code here is custom on purpose: Astryx has no portfolio shell, and
// this site allows raw layout elements and StyleX for page structure.

import type {ReactNode} from 'react';
import * as stylex from '@stylexjs/stylex';
import {Theme} from '@astryxdesign/core/theme';
import {TopNav, TopNavHeading, TopNavItem} from '@astryxdesign/core/TopNav';
import {Button} from '@astryxdesign/core/Button';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {a3stheticTheme} from '../themes/a3sthetic/a3sthetic';
import {contactHref, nav, site} from '../site';
import {BogolanRule} from './BogolanRule';

const PHONE = '@media (max-width: 40rem)';
const WIDE = '@media (min-width: 64rem)';

const styles = stylex.create({
  page: {
    display: 'flex',
    flexDirection: 'column',
    minBlockSize: '100vh',
    backgroundColor: 'var(--color-background-body)',
    color: 'var(--color-text-primary)',
  },
  skip: {
    position: 'absolute',
    insetInlineStart: 'var(--spacing-4)',
    insetBlockStart: {default: '-100px', ':focus-visible': 'var(--spacing-2)'},
    zIndex: 10,
    paddingBlock: 'var(--spacing-2)',
    paddingInline: 'var(--spacing-4)',
    borderRadius: 'var(--radius-element)',
    backgroundColor: 'var(--color-accent)',
    color: 'var(--color-on-accent)',
    fontFamily: 'var(--font-family-body)',
    fontWeight: 600,
    textDecoration: 'none',
  },
  header: {
    // Sticky only from 64rem up, where the bar fits on one row under the
    // 5rem scroll padding (global.css). Below that the nav can wrap, and a
    // taller sticky bar would cover anchor targets and focused links.
    position: {default: 'static', [WIDE]: 'sticky'},
    insetBlockStart: 0,
    zIndex: 5,
    backgroundColor: 'var(--color-background-body)',
    borderBlockEndWidth: '1px',
    borderBlockEndStyle: 'solid',
    borderBlockEndColor: 'var(--color-border)',
  },
  frame: {
    inlineSize: '100%',
    maxInlineSize: 'var(--a3-container)',
    marginInline: 'auto',
    paddingInline: {default: 'var(--spacing-8)', [PHONE]: 'var(--spacing-4)'},
  },
  main: {
    flexGrow: 1,
    paddingBlock: {default: 'var(--a3-space-8)', [PHONE]: 'var(--spacing-8)'},
  },
  navLinks: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 'var(--spacing-1)',
  },
  navEnd: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-2)',
  },
  footer: {
    paddingBlock: 'var(--spacing-8)',
  },
  footerInner: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: 'var(--spacing-4)',
    paddingBlockStart: 'var(--spacing-6)',
  },
  footerLinks: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 'var(--spacing-2) var(--spacing-6)',
    listStyle: 'none',
    margin: 0,
    padding: 0,
  },
  footerLink: {
    display: 'inline-flex',
    alignItems: 'center',
    minBlockSize: 'var(--size-element-md)',
  },
});

type Props = {
  /** The page's path. A nav item is the current page only on an exact match. */
  currentPath: string;
  toggle?: ReactNode;
  children: ReactNode;
};

export function SiteShell({currentPath, toggle, children}: Props) {
  const year = new Date().getFullYear();
  return (
    <Theme theme={a3stheticTheme}>
      <div {...stylex.props(styles.page)}>
        <a href="#main" {...stylex.props(styles.skip)}>
          Skip to content
        </a>
        <header {...stylex.props(styles.header)}>
          <div {...stylex.props(styles.frame)}>
            <TopNav
              label="Primary"
              heading={<TopNavHeading heading={site.title} headingHref="/" />}
              startContent={
                <div {...stylex.props(styles.navLinks)}>
                  {nav.map((item) => (
                    <TopNavItem
                      key={item.href}
                      label={item.label}
                      href={item.href}
                      isSelected={item.href === currentPath}
                    />
                  ))}
                </div>
              }
              endContent={
                <div {...stylex.props(styles.navEnd)}>
                  {toggle}
                  <Button variant="primary" size="sm" label="Contact" href={contactHref} />
                </div>
              }
            />
          </div>
        </header>
        <main id="main" tabIndex={-1} {...stylex.props(styles.frame, styles.main)}>
          {children}
        </main>
        <footer {...stylex.props(styles.frame, styles.footer)}>
          <BogolanRule />
          <div {...stylex.props(styles.footerInner)}>
            <Text type="supporting" color="secondary">
              &copy; {year} Solomon Smith. {site.role}, {site.location}.
            </Text>
            <ul {...stylex.props(styles.footerLinks)} aria-label="Contact and profiles">
              {[
                {label: 'Email', href: `mailto:${site.email}`},
                {label: 'GitHub', href: site.github},
                {label: 'LinkedIn', href: site.linkedin},
                {label: 'Resume (PDF)', href: site.resumePdf},
                {label: 'Writing', href: '/blog/'},
                {label: 'RSS', href: site.feed},
              ].map((l) => (
                <li key={l.label} {...stylex.props(styles.footerLink)}>
                  <Link href={l.href} type="supporting">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </footer>
      </div>
    </Theme>
  );
}
