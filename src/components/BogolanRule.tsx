import * as stylex from '@stylexjs/stylex';

// Signature: Bogolan mudcloth (Mali). Bogolan is built from small hand-made
// marks repeated along a line. Used here as the site's section rule: a row of
// dots in the strong border colour in place of a plain hairline. It separates;
// it carries no meaning, so it is hidden from assistive technology.

const styles = stylex.create({
  rule: {
    display: 'block',
    blockSize: '4px',
    inlineSize: '100%',
    borderStyle: 'none',
    margin: 0,
    backgroundImage:
      'radial-gradient(circle at 2px 2px, var(--color-border-emphasized) 1.25px, transparent 1.75px)',
    backgroundSize: '9px 4px',
    backgroundRepeat: 'repeat-x',
  },
});

export function BogolanRule() {
  return <hr aria-hidden="true" {...stylex.props(styles.rule)} />;
}
