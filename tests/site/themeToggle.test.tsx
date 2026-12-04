// @vitest-environment jsdom
// The theme toggle island, mounted the way Astro mounts it (its own React
// root), clicked like a visitor clicks it.

import {act} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import ThemeToggle from '../../src/components/ThemeToggle';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLElement;
let root: Root;
let systemDark = false;

function setup(stored: string | null, dark = false) {
  systemDark = dark;
  window.matchMedia = ((query: string) => ({
    matches: query.includes('dark') ? systemDark : !systemDark,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
  localStorage.clear();
  if (stored) localStorage.setItem('theme', stored);
  document.head.innerHTML =
    '<meta name="theme-color" content="#F7F6F2" media="(prefers-color-scheme: light)">' +
    '<meta name="theme-color" content="#111210" media="(prefers-color-scheme: dark)">';
  document.documentElement.removeAttribute('data-theme');
  if (stored === 'light' || stored === 'dark') document.documentElement.setAttribute('data-theme', stored);
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  act(() => root.render(<ThemeToggle />));
}

const button = () => container.querySelector('button') as HTMLButtonElement;
const metas = () => [...document.querySelectorAll('meta[name="theme-color"]')].map((m) => m.getAttribute('content'));

beforeEach(() => {
  document.body.innerHTML = '';
});
afterEach(() => {
  act(() => root.unmount());
});

describe('ThemeToggle', () => {
  it('keeps a stored dark choice when it mounts and offers light', () => {
    setup('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(button().getAttribute('aria-label')).toBe('Switch to light theme');
  });

  it('with no stored choice, leaves data-theme unset and offers the other mode', () => {
    setup(null, true);
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
    expect(button().getAttribute('aria-label')).toBe('Switch to light theme');
  });

  it('click switches the mode, stores it and updates the toolbar colour', () => {
    setup(null, false);
    act(() => button().click());
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(metas()).toEqual(['#111210', '#111210']);
    expect(button().getAttribute('aria-label')).toBe('Switch to light theme');

    act(() => button().click());
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem('theme')).toBe('light');
    expect(metas()).toEqual(['#F7F6F2', '#F7F6F2']);
  });

  it('is a real button with an accessible name', () => {
    setup(null);
    expect(button().type).toBe('button');
    expect(button().getAttribute('aria-label')).toMatch(/^Switch to (light|dark) theme$/);
  });
});
