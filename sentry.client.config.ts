// @sentry/astro finds this file by its name and runs it on every page. The
// options and the scrubbing are in src/lib/sentry.ts.
import {consoleLoggingIntegration, init} from '@sentry/astro';
import {startSentry} from './src/lib/sentry';

// Named imports: the whole SDK namespace would put every part in the bundle.
startSentry(
  {init, consoleLoggingIntegration},
  {PROD: import.meta.env.PROD, dsn: import.meta.env.PUBLIC_SENTRY_DSN},
  window.location.hostname,
);
