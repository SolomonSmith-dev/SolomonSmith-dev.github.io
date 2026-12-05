// @sentry/astro puts one script on every page: Astro's bundle for injected
// scripts, page.<hash>.js. The "no other page JavaScript" tests take that one
// tag out and nothing else, so a second script still fails them.

export const SENTRY_SCRIPT = /<script type="module" src="\/_astro\/(page\.[\w-]+\.js)"><\/script>/;

export const withoutSentry = (html: string) => html.replace(SENTRY_SCRIPT, '');
