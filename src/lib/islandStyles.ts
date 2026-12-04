// Import every client:only component here.
//
// The server build writes the stylesheet, and Astro leaves client:only
// components out of that build, so StyleX rules that only they use would be
// missing from the CSS. A side-effect import puts each one back in the server
// graph. It ships no JavaScript. tests/site/build.test.ts fails if a class in
// an island's script has no rule.

import '../components/QuoteVerifier';
import '../components/ThemeToggle';
