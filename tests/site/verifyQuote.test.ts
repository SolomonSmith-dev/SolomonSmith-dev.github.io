// The quote verifier's checking logic, and the proof that it answers exactly
// as the inline script on the Jekyll CourtRules page does.

import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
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

// Run the Jekyll page's own markup and script in a DOM and compare answers.
// Delete this block with the Jekyll files (#33); the tests above stay.
describe('same answers as the Jekyll demo', () => {
  const jekyll = readFileSync(fileURLToPath(new URL('../../_projects/courtrules.md', import.meta.url)), 'utf8');
  const start = jekyll.indexOf('<div class="frcp-demo"');
  const html = jekyll.slice(start, jekyll.indexOf('</script>', start) + '</script>'.length);

  function jekyllDemo() {
    const {window} = new JSDOM(`<!doctype html><body>${html}</body>`, {runScripts: 'dangerously'});
    const get = <T extends Element>(selector: string) => window.document.querySelector<T>(selector) as T;
    return {
      window,
      id: get<HTMLInputElement>('#frcp-source-id'),
      quote: get<HTMLTextAreaElement>('#frcp-quote-input'),
      button: get<HTMLButtonElement>('#frcp-verify-btn'),
      result: get<HTMLElement>('#frcp-result'),
      preset: (key: string) => get<HTMLButtonElement>(`[data-case="${key}"]`),
      get,
    };
  }

  it('starts from the same source, inputs, presets and message', () => {
    const demo = jekyllDemo();
    expect(demo.get('#frcp-source-text').textContent).toBe(SOURCE_TEXT);
    expect(demo.get('.frcp-demo__label a').getAttribute('href')).toBe(SOURCE_URL);
    expect(demo.id.value).toBe(SOURCE_ID);
    expect(demo.quote.value).toBe(SOURCE_TEXT);
    expect(demo.result.textContent).toBe(NOT_CHECKED);
    for (const preset of PRESETS) {
      expect(demo.preset(preset.key).textContent).toBe(preset.label);
    }
  });

  it('answers each preset button the same way', () => {
    for (const preset of PRESETS) {
      const demo = jekyllDemo();
      demo.preset(preset.key).click();
      expect(demo.id.value).toBe(SOURCE_ID);
      expect(demo.quote.value).toBe(preset.quote);
      const ours = verifyQuote(SOURCE_ID, preset.quote);
      expect(demo.result.textContent).toBe(ours.message);
      expect(demo.result.dataset.state).toBe(ours.state);
    }
  });

  it('answers typed input the same way', () => {
    const ids = [SOURCE_ID, '', 'nope', ` ${SOURCE_ID}`, 'FRCP-6A-1B', 'constructor'];
    const quotes = [
      ...PRESETS.map((p) => p.quote),
      '',
      ' ',
      '\n',
      'c',
      ';',
      'every day',
      'Every day',
      'every  day',
      ' every day',
      'holidays; ',
      `${SOURCE_TEXT}x`,
      `${unsupported.quote} `,
      unsupported.quote.toLowerCase(),
      'Saturdays,\nSundays',
    ];
    for (const id of ids) {
      for (const quote of quotes) {
        const demo = jekyllDemo();
        demo.id.value = id;
        demo.quote.value = quote;
        demo.button.click();
        // Compare on the values the fields actually hold.
        const ours = verifyQuote(demo.id.value, demo.quote.value);
        const label = JSON.stringify([id, quote]);
        expect(demo.result.textContent, label).toBe(ours.message);
        expect(demo.result.dataset.state, label).toBe(ours.state);
      }
    }
  });

  it('says the same when an input changes after a check', () => {
    const demo = jekyllDemo();
    demo.button.click();
    demo.quote.dispatchEvent(new demo.window.Event('input'));
    expect(demo.result.textContent).toBe(INPUT_CHANGED);
  });
});
