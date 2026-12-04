// jsdom ships no types. This covers the part the tests use, so the project
// needs no extra dependency.
declare module 'jsdom' {
  export class JSDOM {
    constructor(html?: string, options?: {runScripts?: 'dangerously' | 'outside-only'});
    readonly window: Window & typeof globalThis;
  }
}
