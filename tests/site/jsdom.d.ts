// jsdom ships no types and @types/jsdom is not installed. The tests only need
// a window to parse HTML and XML with.
declare module 'jsdom' {
  export class JSDOM {
    constructor(html: string);
    window: Window & typeof globalThis;
  }
}
