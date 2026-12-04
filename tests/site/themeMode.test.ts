// The pre-paint script: a stored choice applies before first paint.

import {runInNewContext} from 'node:vm';
import {describe, expect, it} from 'vitest';
import {PRE_PAINT_SCRIPT, parseStoredMode} from '../../src/lib/themeMode';

function run(stored: string | null, opts: {storageThrows?: boolean} = {}) {
  const attrs: Record<string, string> = {};
  const context = {
    localStorage: {
      getItem: () => {
        if (opts.storageThrows) throw new Error('blocked');
        return stored;
      },
    },
    document: {
      documentElement: {
        setAttribute: (k: string, v: string) => {
          attrs[k] = v;
        },
      },
    },
  };
  runInNewContext(PRE_PAINT_SCRIPT, context);
  return attrs;
}

describe('pre-paint theme script', () => {
  it('applies a stored dark choice', () => {
    expect(run('dark')).toEqual({'data-theme': 'dark'});
  });
  it('applies a stored light choice', () => {
    expect(run('light')).toEqual({'data-theme': 'light'});
  });
  it('sets nothing without a stored choice, so the system setting wins', () => {
    expect(run(null)).toEqual({});
  });
  it('ignores an unknown stored value', () => {
    expect(run('sepia')).toEqual({});
  });
  it('does not throw when storage is blocked', () => {
    expect(run(null, {storageThrows: true})).toEqual({});
  });
});

describe('parseStoredMode', () => {
  it('accepts only light and dark', () => {
    expect(parseStoredMode('light')).toBe('light');
    expect(parseStoredMode('dark')).toBe('dark');
    expect(parseStoredMode('system')).toBeNull();
    expect(parseStoredMode(null)).toBeNull();
  });
});
