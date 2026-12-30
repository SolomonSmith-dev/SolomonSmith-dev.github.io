// The CourtRules quote verifier: the form and its result. The only part of the
// CourtRules page that ships its own JavaScript, mounted client:only="react".
//
// The controls are native elements styled with theme tokens, not Astryx
// TextInput, TextArea and Button: those three added about 100 KB gzip of
// JavaScript to this page (measured 2026-12-04, Astryx 0.7.18), the same
// reason ThemeToggle uses a plain button.
//
// Every Astro island is its own React root, and a root <Theme> writes its mode
// to <html data-theme> (mode "system" removes the attribute). So this Theme
// follows whatever <html> says now: the stored choice the pre-paint script set,
// and later clicks on the header toggle. It never changes that choice.

import {useId, useState, useSyncExternalStore} from 'react';
import * as stylex from '@stylexjs/stylex';
import {Theme} from '@astryxdesign/core/theme';
import {a3stheticTheme} from '../themes/a3sthetic/a3sthetic';
import {parseStoredMode} from '../lib/themeMode';
import {INPUT_CHANGED, NOT_CHECKED, PRESETS, SOURCE_ID, SOURCE_TEXT, verifyQuote, type Verdict} from '../lib/verifyQuote';

const focus = {
  outlineStyle: {default: 'none', ':focus-visible': 'var(--focus-outline-style)'},
  outlineWidth: 'var(--focus-outline-width)',
  outlineColor: 'var(--focus-outline-color)',
  outlineOffset: 'var(--focus-outline-offset)',
} as const;

const styles = stylex.create({
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-4)',
    fontFamily: 'var(--font-family-body)',
    color: 'var(--color-text-primary)',
  },
  row: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 'var(--spacing-2)',
  },
  button: {
    ...focus,
    minBlockSize: 'var(--size-element-md)',
    paddingInline: 'var(--spacing-4)',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'var(--color-border-emphasized)',
    borderRadius: 'var(--radius-full)',
    backgroundColor: {default: 'transparent', ':hover': 'var(--color-overlay-hover)', ':active': 'var(--color-overlay-pressed)'},
    color: 'var(--color-text-primary)',
    fontFamily: 'var(--font-family-body)',
    fontSize: 'var(--font-size-sm)',
    fontWeight: 500,
    cursor: 'pointer',
  },
  primary: {
    borderColor: 'var(--color-accent)',
    backgroundColor: 'var(--color-accent)',
    color: 'var(--color-on-accent)',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spacing-1)',
  },
  label: {
    fontSize: 'var(--font-size-sm)',
    fontWeight: 600,
  },
  control: {
    ...focus,
    boxSizing: 'border-box',
    inlineSize: '100%',
    minBlockSize: 'var(--size-element-md)',
    paddingBlock: 'var(--spacing-2)',
    paddingInline: 'var(--spacing-3)',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'var(--color-border-emphasized)',
    borderRadius: 'var(--radius-element)',
    backgroundColor: 'var(--color-background-surface)',
    color: 'var(--color-text-primary)',
    fontFamily: 'var(--font-family-code)',
    fontSize: 'var(--font-size-base)',
    lineHeight: 1.5,
  },
  quote: {
    resize: 'vertical',
  },
  hint: {
    margin: 0,
    fontSize: 'var(--font-size-sm)',
    lineHeight: 1.5,
    color: 'var(--color-text-secondary)',
  },
  result: {
    padding: 'var(--spacing-4)',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'var(--color-border-emphasized)',
    borderRadius: 'var(--radius-container)',
    backgroundColor: 'var(--color-background-muted)',
    fontFamily: 'var(--font-family-code)',
    fontSize: 'var(--font-size-sm)',
    lineHeight: 1.6,
    overflowWrap: 'anywhere',
  },
  // The word that starts each message (PASS, BLOCKED, REFUSED) says the
  // state; the border colour only repeats it.
  pass: {
    borderColor: 'var(--color-accent)',
    backgroundColor: 'var(--color-accent-muted)',
  },
  stopped: {
    borderColor: 'var(--color-error)',
  },
});

function subscribeToDocumentTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
  return () => observer.disconnect();
}

function documentThemeMode() {
  return parseStoredMode(document.documentElement.getAttribute('data-theme')) ?? 'system';
}

// `turn` counts what has been shown. It keys the message element, so the live
// region changes on every check, and a screen reader hears a repeated verdict.
type Shown = (Verdict | {state: 'pending'; message: string}) & {turn: number};

export default function QuoteVerifier() {
  const mode = useSyncExternalStore(subscribeToDocumentTheme, documentThemeMode);
  const [sourceId, setSourceId] = useState(SOURCE_ID);
  const [quote, setQuote] = useState(SOURCE_TEXT);
  const [shown, setShown] = useState<Shown>({state: 'pending', message: NOT_CHECKED, turn: 0});
  const show = (next: Verdict | {state: 'pending'; message: string}) =>
    setShown((last) => ({...next, turn: last.turn + 1}));
  const id = useId();
  const ids = {source: `${id}-source`, quote: `${id}-quote`, policy: `${id}-policy`};

  const changed = () => show({state: 'pending', message: INPUT_CHANGED});
  const check = (candidateSourceId: string, candidateQuote: string) => {
    const verdict = verifyQuote(candidateSourceId, candidateQuote);
    show(verdict);
    window.posthog?.capture?.('demo-verify', {state: verdict.state});
  };

  return (
    <Theme theme={a3stheticTheme} mode={mode}>
      <div {...stylex.props(styles.form)}>
        <div role="group" aria-label="Verifier test cases" {...stylex.props(styles.row)}>
          {PRESETS.map((preset) => (
            <button
              key={preset.key}
              type="button"
              onClick={() => {
                setSourceId(SOURCE_ID);
                setQuote(preset.quote);
                check(SOURCE_ID, preset.quote);
              }}
              {...stylex.props(styles.button)}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div {...stylex.props(styles.field)}>
          <label htmlFor={ids.source} {...stylex.props(styles.label)}>
            Candidate source ID
          </label>
          <input
            id={ids.source}
            value={sourceId}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => {
              setSourceId(e.target.value);
              changed();
            }}
            {...stylex.props(styles.control)}
          />
        </div>
        <div {...stylex.props(styles.field)}>
          <label htmlFor={ids.quote} {...stylex.props(styles.label)}>
            Candidate model quote
          </label>
          <textarea
            id={ids.quote}
            rows={3}
            value={quote}
            aria-describedby={ids.policy}
            onChange={(e) => {
              setQuote(e.target.value);
              changed();
            }}
            {...stylex.props(styles.control, styles.quote)}
          />
          <p id={ids.policy} {...stylex.props(styles.hint)}>
            Exact, case-sensitive text only. Empty quotes and unknown source IDs are refused. A valid ID alone cannot
            pass.
          </p>
        </div>
        <div {...stylex.props(styles.row)}>
          <button
            type="button"
            onClick={() => check(sourceId, quote)}
            {...stylex.props(styles.button, styles.primary)}
          >
            Verify quote
          </button>
        </div>
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          data-state={shown.state}
          {...stylex.props(
            styles.result,
            shown.state === 'pass' && styles.pass,
            (shown.state === 'blocked' || shown.state === 'refused') && styles.stopped,
          )}
        >
          <span key={shown.turn}>{shown.message}</span>
        </div>
      </div>
    </Theme>
  );
}
