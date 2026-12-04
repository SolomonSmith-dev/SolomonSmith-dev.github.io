// One project page. Results first: the claim, the facts, then the evidence,
// then how it works. One column, left-aligned, reading measure 40rem.

import type {ReactNode} from 'react';
import * as stylex from '@stylexjs/stylex';
import {Button} from '@astryxdesign/core/Button';
import {Heading} from '@astryxdesign/core/Heading';
import {Link} from '@astryxdesign/core/Link';
import {Markdown} from '@astryxdesign/core/Markdown';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {Text} from '@astryxdesign/core/Text';
import type {Project} from '../content/schema';
import {BogolanRule} from './BogolanRule';
import {Evidence} from './Evidence';

const styles = stylex.create({
  article: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--a3-space-8)',
  },
  intro: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-6)',
    maxInlineSize: '52rem',
  },
  name: {
    fontFamily: 'var(--font-family-code)',
    fontSize: 'var(--font-size-sm)',
    letterSpacing: '0.02em',
    color: 'var(--color-text-secondary)',
  },
  lede: {
    maxInlineSize: 'var(--a3-measure)',
  },
  stack: {
    fontFamily: 'var(--font-family-code)',
    fontSize: 'var(--font-size-sm)',
  },
  body: {
    maxInlineSize: 'var(--a3-measure)',
  },
  figure: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-2)',
    margin: 0,
    maxInlineSize: 'var(--a3-measure)',
  },
  screenshot: {
    display: 'block',
    inlineSize: '100%',
    blockSize: 'auto',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'var(--color-border)',
    borderRadius: 'var(--radius-container)',
  },
  actions: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 'var(--spacing-4)',
  },
});

type Props = {
  project: Project;
  body: string;
  /** Built URL of project.image.file. */
  imageSrc?: string;
  /** The page's interactive demo, from the `demo` slot. */
  demo?: ReactNode;
};

export function ProjectPage({project, body, imageSrc, demo}: Props) {
  const {image} = project;
  const [primary, ...rest] = project.links;
  return (
    <article {...stylex.props(styles.article)}>
      <header {...stylex.props(styles.intro)}>
        <span {...stylex.props(styles.name)}>{project.title}</span>
        <Heading level={1} textWrap="balance">
          {project.heading}
        </Heading>
        <div {...stylex.props(styles.lede)}>
          <Text type="large" weight="normal" color="secondary" as="p" display="block">
            {project.lede}
          </Text>
        </div>
        <MetadataList columns="multi" label={{position: 'top'}}>
          <MetadataListItem label="Status">{project.status}</MetadataListItem>
          <MetadataListItem label="Stack">
            <span {...stylex.props(styles.stack)}>{project.stack.join(', ')}</span>
          </MetadataListItem>
          {primary ? (
            <MetadataListItem label={primary.label}>
              <Link href={primary.url}>{primary.url.replace(/^https:\/\//, '')}</Link>
            </MetadataListItem>
          ) : null}
          {project.demo ? (
            <MetadataListItem label="Demo">
              <Link href={`#${project.demo}`}>Try the verifier</Link>
            </MetadataListItem>
          ) : null}
        </MetadataList>
      </header>

      <BogolanRule />
      <Evidence
        rows={project.evidence}
        sourceHeading={project.evidenceSourceHeading}
        intro={project.evidenceIntro}
        notes={project.evidenceNotes}
      />

      <BogolanRule />
      {image && imageSrc ? (
        <figure {...stylex.props(styles.figure)}>
          <img
            src={imageSrc}
            alt={image.alt}
            width={image.width}
            height={image.height}
            loading="lazy"
            decoding="async"
            {...stylex.props(styles.screenshot)}
          />
          {image.caption ? (
            <figcaption>
              <Text type="supporting" color="secondary">
                {image.caption}
              </Text>
            </figcaption>
          ) : null}
        </figure>
      ) : null}
      <div {...stylex.props(styles.body)}>
        <Markdown contentWidth="100%">{body}</Markdown>
      </div>

      {demo ? (
        <>
          <BogolanRule />
          {demo}
        </>
      ) : null}

      <nav aria-label="Project links" {...stylex.props(styles.actions)}>
        {primary ? <Button variant="primary" label={primary.label} href={primary.url} rel="noopener" /> : null}
        {rest.map((l) => (
          <Button key={l.url} label={l.label} href={l.url} rel="noopener" />
        ))}
        <Link href="/projects/">All projects</Link>
      </nav>
    </article>
  );
}
