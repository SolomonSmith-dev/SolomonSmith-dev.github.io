// The light and dark toggle: the shell's only island.
//
// Mounted with client:only="react". Every Astro island is its own React root,
// so it carries its own <Theme>. A root Theme syncs data-theme onto <html>
// when it mounts, and mode "system" removes the attribute. Server-rendering
// this island would have to start in "system" (the server cannot read
// localStorage), and hydration would then wipe the stored choice that the
// pre-paint script set. Rendering only on the client lets the first render
// start from the stored choice.
//
// The control is a plain <button> styled with theme tokens, not Astryx
// IconButton: IconButton brings its Tooltip code and adds about 67 KB gzip
// of JavaScript to every page (measured 2026-12-04, Astryx 0.7.18).

import {useEffect, useState} from 'react';
import * as stylex from '@stylexjs/stylex';
import {Theme} from '@astryxdesign/core/theme';
import {a3stheticTheme} from '../themes/a3sthetic/a3sthetic';
import {applyThemeColor, readStoredMode, storeMode, systemMode, type StoredMode} from '../lib/themeMode';
import {MoonIcon, SunIcon} from './icons';

type Mode = StoredMode | 'system';

const styles = stylex.create({
  button: {
    display: 'inline-grid',
    placeItems: 'center',
    inlineSize: 'var(--size-element-md)',
    blockSize: 'var(--size-element-md)',
    padding: 0,
    borderStyle: 'none',
    borderRadius: 'var(--radius-full)',
    cursor: 'pointer',
    color: {default: 'var(--color-text-secondary)', ':hover': 'var(--color-text-primary)'},
    backgroundColor: {default: 'transparent', ':hover': 'var(--color-overlay-hover)', ':active': 'var(--color-overlay-pressed)'},
    transitionProperty: 'background-color, color',
    transitionDuration: 'var(--duration-fast)',
    transitionTimingFunction: 'var(--ease-standard)',
    outlineStyle: {default: 'none', ':focus-visible': 'var(--focus-outline-style)'},
    outlineWidth: 'var(--focus-outline-width)',
    outlineColor: 'var(--focus-outline-color)',
    outlineOffset: 'var(--focus-outline-offset)',
  },
  icon: {
    inlineSize: '20px',
    blockSize: '20px',
  },
});

export default function ThemeToggle() {
  const [mode, setMode] = useState<Mode>(() => readStoredMode() ?? 'system');
  const [system, setSystem] = useState<StoredMode>(() => systemMode());

  // Follow a system change while the visitor has made no choice.
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystem(query.matches ? 'dark' : 'light');
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const shown = mode === 'system' ? system : mode;
  const next: StoredMode = shown === 'dark' ? 'light' : 'dark';
  const Glyph = shown === 'dark' ? SunIcon : MoonIcon;

  return (
    <Theme theme={a3stheticTheme} mode={mode}>
      <button
        type="button"
        aria-label={`Switch to ${next} theme`}
        title={`Switch to ${next} theme`}
        onClick={() => {
          storeMode(next);
          document.documentElement.setAttribute('data-theme', next);
          applyThemeColor(next);
          setMode(next);
        }}
        {...stylex.props(styles.button)}
      >
        <Glyph {...stylex.props(styles.icon)} />
      </button>
    </Theme>
  );
}
