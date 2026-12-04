// @vitest-environment jsdom
// The quote verifier island, mounted in its own React root as Astro mounts it,
// used like a visitor uses it, and beside the real theme toggle.

import {act} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import QuoteVerifier from '../../src/components/QuoteVerifier';
import ThemeToggle from '../../src/components/ThemeToggle';
import {INPUT_CHANGED, NOT_CHECKED, PRESETS, SOURCE_ID, SOURCE_TEXT, verifyQuote} from '../../src/lib/verifyQuote';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let roots: Root[] = [];

function mount(node: React.ReactNode) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  roots.push(root);
  act(() => root.render(node));
  return container;
}

function setTheme(stored: 'light' | 'dark' | null) {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  if (stored) {
    localStorage.setItem('theme', stored);
    document.documentElement.setAttribute('data-theme', stored);
  }
}

const theme = () => document.documentElement.getAttribute('data-theme');

beforeEach(() => {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
  document.body.innerHTML = '';
  setTheme(null);
});

afterEach(() => {
  act(() => roots.forEach((r) => r.unmount()));
  roots = [];
});

function demo() {
  const c = mount(<QuoteVerifier />);
  const button = (label: string) =>
    [...c.querySelectorAll('button')].find((b) => b.textContent === label) as HTMLButtonElement;
  return {
    c,
    button,
    id: c.querySelector('input') as HTMLInputElement,
    quote: c.querySelector('textarea') as HTMLTextAreaElement,
    status: () => c.querySelector('[role="status"]') as HTMLElement,
  };
}

/** Type like a browser: set the value, then fire the input event React reads. */
function type(field: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = Object.getPrototypeOf(field) as object;
  const set = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  act(() => {
    set?.call(field, value);
    field.dispatchEvent(new Event('input', {bubbles: true}));
  });
}

describe('QuoteVerifier', () => {
  it('starts unchecked, with the valid source and quote filled in', () => {
    const d = demo();
    expect(d.id.value).toBe(SOURCE_ID);
    expect(d.quote.value).toBe(SOURCE_TEXT);
    expect(d.status().textContent).toBe(NOT_CHECKED);
    expect(d.status().dataset.state).toBe('pending');
  });

  it('each preset fills both fields and shows its verdict', () => {
    const d = demo();
    for (const preset of PRESETS) {
      type(d.id, 'something-else');
      act(() => d.button(preset.label).click());
      expect(d.id.value).toBe(SOURCE_ID);
      expect(d.quote.value).toBe(preset.quote);
      const verdict = verifyQuote(SOURCE_ID, preset.quote);
      expect(d.status().textContent).toBe(verdict.message);
      expect(d.status().dataset.state).toBe(verdict.state);
    }
  });

  it('clears the verdict when an input changes, then checks what was typed', () => {
    const d = demo();
    act(() => d.button('Verify quote').click());
    expect(d.status().dataset.state).toBe('pass');

    type(d.quote, 'Count every day');
    expect(d.status().textContent).toBe(INPUT_CHANGED);
    act(() => d.button('Verify quote').click());
    expect(d.status().dataset.state).toBe('blocked');

    type(d.id, 'frcp-unknown');
    expect(d.status().textContent).toBe(INPUT_CHANGED);
    act(() => d.button('Verify quote').click());
    expect(d.status().textContent).toBe('REFUSED: Unknown source ID. No verified quote rendered.');
  });

  it('announces the result and labels every control for keyboard and screen reader', () => {
    const d = demo();
    expect(d.status().getAttribute('aria-live')).toBe('polite');
    expect(d.status().getAttribute('aria-atomic')).toBe('true');
    const labelOf = (field: Element) => d.c.querySelector(`label[for="${field.id}"]`)?.textContent;
    expect(labelOf(d.id)).toContain('Candidate source ID');
    expect(labelOf(d.quote)).toContain('Candidate model quote');
    const described = (d.quote.getAttribute('aria-describedby') ?? '').split(' ');
    expect(described.map((id) => document.getElementById(id)?.textContent).join(' ')).toContain('Exact, case-sensitive');
    // Native buttons: reachable by Tab, pressed with Enter or Space.
    const buttons = [...d.c.querySelectorAll('button')];
    expect(buttons.map((b) => b.textContent)).toEqual([...PRESETS.map((p) => p.label), 'Verify quote']);
    for (const b of buttons) {
      expect(b.type).toBe('button');
      expect(b.tabIndex).toBe(0);
      expect(b.disabled).toBe(false);
    }
  });

  // The old script set textContent on every check, so the same verdict was
  // announced again. An unchanged DOM is silent to a screen reader.
  it('rewrites the live region on every check, even with the same verdict', async () => {
    const d = demo();
    let changes = 0;
    const observer = new MutationObserver((records) => {
      changes += records.length;
    });
    observer.observe(d.status(), {childList: true, characterData: true, subtree: true});
    for (const label of ['Verify quote', 'Verify quote', 'Unsupported deadline', 'Unsupported deadline']) {
      const before = changes;
      await act(async () => {
        d.button(label).click();
      });
      expect(changes, label).toBeGreaterThan(before);
    }
    observer.disconnect();
  });

  it.each(['dark', 'light', null] as const)('keeps the page theme (%s) when it mounts', (stored) => {
    setTheme(stored);
    demo();
    expect(theme()).toBe(stored);
  });

  it('never undoes the header toggle', async () => {
    mount(<ThemeToggle />);
    demo();
    const toggle = document.querySelector('button[aria-label^="Switch to"]') as HTMLButtonElement;
    for (const expected of ['dark', 'light', 'dark']) {
      // Let the MutationObserver deliver before the next click.
      await act(async () => {
        toggle.click();
      });
      expect(theme()).toBe(expected);
      expect(localStorage.getItem('theme')).toBe(expected);
    }
  });
});
