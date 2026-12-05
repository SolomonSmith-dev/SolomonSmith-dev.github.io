// Sentry in the browser: errors, tracing and logs. sentry.client.config.ts calls
// startSentry; @sentry/astro puts that file on every page. No SDK value is
// imported here, so the tests can run it with a stand-in.
import type * as SentryAstro from '@sentry/astro';
import {site} from '../site';

type Sdk = Pick<typeof SentryAstro, 'init' | 'consoleLoggingIntegration'>;

export type Env = {
  /** True in a production build, false in `astro dev`. */
  PROD: boolean;
  /** PUBLIC_SENTRY_DSN at build time. Unset: use the configured DSN. */
  dsn?: string;
};

const LOCAL_HOSTS = new Set(['', 'localhost', '127.0.0.1', '[::1]']);
const FILTERED = '[Filtered]';

// A value under one of these names is never sent.
const SECRET_NAME = /authorization|cookie|passw(or)?d|secret|token|api[-_]?key/i;
// url.query, url.fragment, query_string and the like.
const QUERY_NAME = /(^|[._])(query|fragment|query_string)$/i;

const PATTERNS: ReadonlyArray<[RegExp, string]> = [
  // Query strings and fragments of URLs and paths.
  [/((?:https?:\/\/|\/)[^\s?#"'<>]*)[?#][^\s"'<>)]*/g, '$1'],
  [/\bBearer\s+[\w.~+/=-]+/gi, `Bearer ${FILTERED}`],
  [/\beyJ[\w-]+\.[\w-]+\.[\w-]+/g, FILTERED],
  [/\b(?:sk-[\w-]{16,}|gh[pousr]_\w{20,}|github_pat_\w{20,}|xox[abprs]-[\w-]{10,}|AKIA[0-9A-Z]{16})/g, FILTERED],
  [/([\w-]*(?:token|secret|passw(?:or)?d|api[-_]?key)\s*[=:]\s*)[^\s&"',;]+/gi, `$1${FILTERED}`],
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}\b/gi, '[email]'],
];

const scrubText = (text: string) =>
  PATTERNS.reduce((result, [pattern, replacement]) => result.replace(pattern, replacement), text);

const isPlain = (value: object) => {
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

// Anything that is not a plain object (an Error, a class instance in a log
// argument) is turned into what JSON would send, so it can be read too.
function toPlain(value: object): unknown {
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  try {
    return JSON.parse(JSON.stringify(value) ?? 'null');
  } catch {
    return FILTERED;
  }
}

/** A copy of `value` with obvious secrets, emails and URL queries removed. */
export function scrub<T>(value: T, parents: Set<object> = new Set()): T {
  if (typeof value === 'string') return scrubText(value) as T;
  if (value === null || typeof value !== 'object') return value;
  if (!Array.isArray(value) && !isPlain(value)) return scrub(toPlain(value), parents) as T;
  if (parents.has(value)) return '[Circular]' as T;
  parents.add(value);
  const result = Array.isArray(value)
    ? value.map((item) => scrub(item, parents))
    : Object.fromEntries(
        Object.entries(value).map(([name, item]) => {
          // The SDK's own state: live objects, never a part of the payload.
          if (name === 'sdkProcessingMetadata') return [name, item];
          if (QUERY_NAME.test(name) || SECRET_NAME.test(name)) return [name, FILTERED];
          return [name, scrub(item, parents)];
        }),
      );
  parents.delete(value);
  return result as T;
}

/**
 * The options for Sentry.init, or null when Sentry must stay off: no DSN. A
 * production build uses the DSN in src/site.ts unless PUBLIC_SENTRY_DSN
 * replaces it (empty turns it off). `astro dev` and a build served from this
 * machine send nothing unless PUBLIC_SENTRY_DSN is set.
 */
export function sentryOptions(env: Env, hostname: string, configured: string = site.sentryDsn) {
  const production = env.PROD && !LOCAL_HOSTS.has(hostname);
  const dsn = (env.dsn ?? (production ? configured : '')).trim();
  if (!dsn) return null;
  return {
    dsn,
    environment: production ? 'production' : 'development',
    tracesSampleRate: production ? 0.2 : 1.0,
    // No personal data. This is what `sendDefaultPii: false` was before SDK 11.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpBodies: [],
      urlQueryParams: false,
      genAI: {inputs: false, outputs: false},
      stackFrameVariables: false,
    },
    beforeSend: <E>(event: E) => scrub(event),
    beforeSendSpan: <S>(span: S) => scrub(span),
    beforeSendLog: <L extends {message: unknown; attributes?: unknown}>(log: L) => ({
      ...log,
      // A tagged-template message is a String object.
      message: scrub(String(log.message)),
      attributes: scrub(log.attributes),
    }),
    beforeBreadcrumb: <B>(breadcrumb: B) => scrub(breadcrumb),
  };
}

/** Initialises the SDK only when there is a DSN. */
export function startSentry(sdk: Sdk, env: Env, hostname: string, configured?: string): boolean {
  const options = sentryOptions(env, hostname, configured);
  if (!options) return false;
  sdk.init({
    ...options,
    // Browser tracing is a default integration of @sentry/astro. Logs are on
    // by default; this sends console.warn and console.error as logs.
    integrations: [sdk.consoleLoggingIntegration({levels: ['warn', 'error']})],
  });
  return true;
}
