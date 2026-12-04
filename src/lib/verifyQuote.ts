// The checking logic of the CourtRules quote verifier demo. Pure: no DOM, no
// React. It is a standalone illustration of the fail-closed rule, not
// CourtRules code. Behaviour and messages follow the inline script it
// replaces (_projects/courtrules.md until #33).

export const SOURCE_ID = 'frcp-6a-1b';
export const SOURCE_URL = 'https://www.law.cornell.edu/rules/frcp/rule_6';
export const SOURCE_TEXT = 'count every day, including intermediate Saturdays, Sundays, and legal holidays;';

export const PRESETS = [
  {key: 'valid', label: 'Verbatim quote', quote: SOURCE_TEXT},
  {key: 'bypass', label: 'Paraphrase + valid ID', quote: 'Count all days, including weekends and legal holidays.'},
  {key: 'unsupported', label: 'Unsupported deadline', quote: 'Opposition briefs are due fourteen days after service.'},
] as const;

const UNSUPPORTED_QUOTE: string = PRESETS[2].quote;

const SOURCES = new Map<string, string>([[SOURCE_ID, SOURCE_TEXT]]);

export type Verdict = {
  state: 'pass' | 'blocked' | 'refused';
  message: string;
};

export const NOT_CHECKED = 'Not checked. Choose a test case or verify the quote.';
export const INPUT_CHANGED = 'Not checked. Input changed; verify the quote again.';

/**
 * Pass only when `quote` is verbatim (exact, case-sensitive) text of the
 * source named by `sourceId`. Everything else fails closed.
 */
export function verifyQuote(sourceId: string, quote: string): Verdict {
  const source = SOURCES.get(sourceId);
  if (source === undefined) {
    return {state: 'refused', message: 'REFUSED: Unknown source ID. No verified quote rendered.'};
  }
  if (!quote.trim()) {
    return {state: 'refused', message: 'REFUSED: Empty quote. No verified quote rendered.'};
  }
  const offset = source.indexOf(quote);
  if (offset !== -1) {
    return {
      state: 'pass',
      message: `PASS: Exact quote found at offset ${offset}. Verified quote: “${quote}” Text match only; no deadline validated.`,
    };
  }
  if (quote === UNSUPPORTED_QUOTE) {
    return {
      state: 'refused',
      message: 'REFUSED: The deadline guess is absent from this source. No verified quote rendered.',
    };
  }
  return {
    state: 'blocked',
    message: 'BLOCKED: Valid source ID, but the quote is not verbatim. No verified quote rendered.',
  };
}
