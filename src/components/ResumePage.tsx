// Resume: everything below the lede comes from the generated resume content
// (src/content/resume/resume.json, written by scripts/sync-resume.sh).

import {Fragment} from 'react';
import * as stylex from '@stylexjs/stylex';
import {Button} from '@astryxdesign/core/Button';
import {Heading} from '@astryxdesign/core/Heading';
import {Link} from '@astryxdesign/core/Link';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {Text} from '@astryxdesign/core/Text';
import type {Resume} from '../content/resumeSchema';
import {contactHref, site} from '../site';
import {BogolanRule} from './BogolanRule';
import {Entry} from './Entry';
import {Actions, Page} from './Page';

const styles = stylex.create({
  header: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-2)',
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-2)',
    maxInlineSize: '52rem',
  },
});

const slug = (title: string) => title.toLowerCase().replace(/\s+/g, '-');

function Downloads() {
  return (
    <Actions>
      <Button variant="primary" label="Download PDF" href={site.resumePdf} />
      <Button label="Email me" href={contactHref} />
    </Actions>
  );
}

export function ResumePage({resume}: {resume: Resume}) {
  return (
    <Page
      label="Resume"
      heading="Solomon Smith"
      lede="AI/Backend Engineer. LLM-backed features for products where a confident wrong answer costs more than no answer, and the tests that prove they refuse correctly."
    >
      <Downloads />
      <div {...stylex.props(styles.header)}>
        <Text weight="medium" as="p" display="block">
          {resume.tagline.join(' · ')}
        </Text>
        <Text type="supporting" color="secondary" as="p" display="block">
          {resume.contact.map((item, i) => (
            <Fragment key={item.text}>
              {i > 0 ? ' · ' : null}
              {item.url ? (
                <Link href={item.url} type="supporting" hasUnderline>
                  {item.text}
                </Link>
              ) : (
                item.text
              )}
            </Fragment>
          ))}
        </Text>
      </div>
      <BogolanRule />
      {resume.sections.map((section) => (
        <section key={section.title} aria-labelledby={slug(section.title)} {...stylex.props(styles.section)}>
          <Heading level={2} id={slug(section.title)}>
            {section.title}
          </Heading>
          {section.kind === 'entries' ? (
            <div>
              {section.entries.map((entry) => (
                <Entry key={entry.title} {...entry} />
              ))}
            </div>
          ) : (
            <MetadataList columns="multi" label={{position: 'top'}}>
              {section.groups.map((group) => (
                <MetadataListItem key={group.category} label={group.category}>
                  {group.items.join(', ')}
                </MetadataListItem>
              ))}
            </MetadataList>
          )}
        </section>
      ))}
      <Downloads />
    </Page>
  );
}
