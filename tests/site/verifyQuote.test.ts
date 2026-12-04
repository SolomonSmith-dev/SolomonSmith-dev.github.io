// The quote verifier's checking logic. Until the switch (#33) a test also ran
// the Jekyll page's own script and compared answers; it passed and was removed
// with the Jekyll files.

import {describe, expect, it} from 'vitest';
import {
  INPUT_CHANGED,
  NOT_CHECKED,
  PRESETS,
  SOURCE_ID,
  SOURCE_TEXT,
  SOURCE_URL,
  verifyQuote,
} from '../../src/lib/verifyQuote';

const [valid, bypass, unsupported] = PRESETS;

describe('verifyQuote: passing quotes', () => {
  it('passes the whole excerpt at offset 0', () => {
    expect(verifyQuote(SOURCE_ID, valid.quote)).toEqual({
      state: 'pass',
      message: `PASS: Exact quote found at offset 0. Verified quote: “${SOURCE_TEXT}” Text match only; no deadline validated.`,
    });
  });

  it('passes a verbatim fragment and reports where it starts', () => {
    const verdict = verifyQuote(SOURCE_ID, 'legal holidays');
    expect(verdict.state).toBe('pass');
    expect(verdict.message).toContain(`offset ${SOURCE_TEXT.indexOf('legal holidays')}.`);
  });
});

describe('verifyQuote: failing quotes', () => {
  it('blocks a paraphrase even with a valid source ID', () => {
    expect(verifyQuote(SOURCE_ID, bypass.quote)).toEqual({
      state: 'blocked',
      message: 'BLOCKED: Valid source ID, but the quote is not verbatim. No verified quote rendered.',
    });
  });

  it('refuses the unsupported deadline guess', () => {
    expect(verifyQuote(SOURCE_ID, unsupported.quote)).toEqual({
      state: 'refused',
      message: 'REFUSED: The deadline guess is absent from this source. No verified quote rendered.',
    });
  });

  it('is case-sensitive and exact about spaces', () => {
    expect(verifyQuote(SOURCE_ID, 'Count every day').state).toBe('blocked');
    expect(verifyQuote(SOURCE_ID, 'count  every day').state).toBe('blocked');
    expect(verifyQuote(SOURCE_ID, `${SOURCE_TEXT} `).state).toBe('blocked');
  });

  it('refuses an empty quote', () => {
    for (const quote of ['', '   ', '\n\t']) {
      expect(verifyQuote(SOURCE_ID, quote).message).toBe('REFUSED: Empty quote. No verified quote rendered.');
    }
  });

  it('refuses an unknown source ID, even for a verbatim quote', () => {
    for (const id of ['', 'frcp-6a-1c', `${SOURCE_ID} `, 'FRCP-6A-1B', '__proto__', 'constructor']) {
      expect(verifyQuote(id, SOURCE_TEXT)).toEqual({
        state: 'refused',
        message: 'REFUSED: Unknown source ID. No verified quote rendered.',
      });
    }
  });
});
