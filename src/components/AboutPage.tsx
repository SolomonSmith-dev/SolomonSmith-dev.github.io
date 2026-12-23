// About: the portrait, Solomon's text (src/content/about.md), education and
// the ways to get in touch.

import * as stylex from '@stylexjs/stylex';
import {Button} from '@astryxdesign/core/Button';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {contactHref, site} from '../site';
import {BogolanRule} from './BogolanRule';
import {Entry} from './Entry';
import {hero} from './home/homeContent';
import {Actions, Page, Prose} from './Page';

const styles = stylex.create({
  portrait: {
    display: 'block',
    inlineSize: '100%',
    maxInlineSize: '16rem',
    blockSize: 'auto',
    borderRadius: 'var(--radius-container)',
  },
  education: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-2)',
    maxInlineSize: '52rem',
  },
});

export function AboutPage({body, portrait}: {body: string; portrait: string}) {
  return (
    <Page
      label="About"
      heading={hero.line}
      isLongHeading
      lede="Forward Deployed Engineer and Computer Science senior at Cal State San Bernardino, graduating December 2026."
    >
      <img
        src={portrait}
        alt="Portrait of Solomon Smith"
        width={410}
        height={600}
        decoding="async"
        {...stylex.props(styles.portrait)}
      />
      <Prose>{body}</Prose>
      <BogolanRule />
      <section aria-labelledby="education" {...stylex.props(styles.education)}>
        <Heading level={2} id="education">
          Education
        </Heading>
        <Entry
          title="B.S. Computer Science"
          org="California State University, San Bernardino"
          meta="Expected December 2026"
          bullets={[
            'Coursework: Machine Learning, Artificial Intelligence, Algorithms, Operating Systems, Computer Architecture, Statistics',
          ]}
        />
      </section>
      <Actions>
        <Button variant="primary" label="Email me" href={contactHref} />
        <Button label="Read the resume" href="/resume/" />
        <Button label="LinkedIn" href={site.linkedin} rel="noopener" />
      </Actions>
      <Text type="supporting" color="secondary" as="p" display="block">
        Privacy: this site uses PostHog to count page visits, with an ID stored in your browser. It records no
        sessions or form input, and it respects Do Not Track.
      </Text>
    </Page>
  );
}
