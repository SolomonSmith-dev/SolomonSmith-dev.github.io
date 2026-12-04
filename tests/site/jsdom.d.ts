// jsdom ships no types, and @types/jsdom is not a dependency. The tests use
// only the constructor and window.document.
declare module 'jsdom' {
  export class JSDOM {
    constructor(html: string);
    readonly window: Window & typeof globalThis;
  }
}
