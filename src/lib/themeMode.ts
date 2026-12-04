// Light and dark choice, shared by the pre-paint script and the toggle.
//
// The choice is stored in localStorage under "theme" (the same key the Jekyll
// site uses, so a visitor's choice carries over) and shown as
// <html data-theme="light|dark">. No stored choice means no attribute, and
// the page follows the system setting.

export type StoredMode = 'light' | 'dark';

export const STORAGE_KEY = 'theme';

export function parseStoredMode(value: unknown): StoredMode | null {
  return value === 'light' || value === 'dark' ? value : null;
}

export function readStoredMode(): StoredMode | null {
  try {
    return parseStoredMode(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export function storeMode(mode: StoredMode): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Private mode or storage blocked: the choice lasts for this page only.
  }
}

export function systemMode(): StoredMode {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * Runs inline in <head> before first paint, so a stored choice applies
 * before any pixel is drawn (no flash of the wrong theme). Plain ES5, no
 * imports: it is inlined as a string.
 */
export const PRE_PAINT_SCRIPT = `(function () {
  try {
    var t = localStorage.getItem(${JSON.stringify(STORAGE_KEY)});
    if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t);
  } catch (e) {}
})();`;
