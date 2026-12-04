// Light and dark choice, shared by the pre-paint script and the toggle.
//
// The choice is stored in localStorage under "theme" (the same key the Jekyll
// site uses, so a visitor's choice carries over) and shown as
// <html data-theme="light|dark">. No stored choice means no attribute, and
// the page follows the system setting.

export type StoredMode = 'light' | 'dark';

export const STORAGE_KEY = 'theme';

/**
 * Browser toolbar colour per mode: the page background. Inlined (not imported
 * from tokens.ts) to keep the toggle island small; tests check they match.
 */
export const THEME_COLOR: Record<StoredMode, string> = {
  light: '#F7F6F2',
  dark: '#111210',
};

/**
 * Point every <meta name="theme-color"> at the chosen mode, so the browser
 * toolbar follows a stored choice rather than the system setting.
 */
export function applyThemeColor(mode: StoredMode): void {
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    m.setAttribute('content', THEME_COLOR[mode]);
    m.removeAttribute('media');
  });
}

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
 * before any pixel is drawn (no flash of the wrong theme). It must come after
 * the theme-color meta tags and before the stylesheets. Plain ES5, no
 * imports: it is inlined as a string.
 */
export const PRE_PAINT_SCRIPT = `(function () {
  try {
    var t = localStorage.getItem(${JSON.stringify(STORAGE_KEY)});
    if (t !== "light" && t !== "dark") return;
    document.documentElement.setAttribute("data-theme", t);
    var c = ${JSON.stringify(THEME_COLOR)}[t];
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < metas.length; i++) {
      metas[i].setAttribute("content", c);
      metas[i].removeAttribute("media");
    }
  } catch (e) {}
})();`;
