// Sentry starts only with a DSN, sends no personal data, and is in the build.

import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {describe, expect, it, vi} from 'vitest';
import {scrub, sentryOptions, startSentry} from '../../src/lib/sentry';
import {site} from '../../src/site';
import {SENTRY_SCRIPT} from './sentryScript';

const DSN = 'https://abc@o1.ingest.us.sentry.io/2';
const LIVE = 'solomonsmith.dev';

const sdk = () => ({init: vi.fn(), consoleLoggingIntegration: vi.fn()});

describe('starting', () => {
  it('does not initialise without a DSN', () => {
    for (const [env, configured] of [
      [{PROD: true}, ''],
      [{PROD: true, dsn: ''}, DSN],
      [{PROD: true, dsn: '  '}, DSN],
      [{PROD: false}, DSN],
    ] as const) {
      const stub = sdk();
      expect(startSentry(stub, env, LIVE, configured)).toBe(false);
      expect(stub.init).not.toHaveBeenCalled();
    }
  });

  it('does not use the configured DSN for a build served from this machine', () => {
    for (const host of ['localhost', '127.0.0.1', '[::1]', '']) {
      expect(sentryOptions({PROD: true}, host, DSN), host).toBeNull();
    }
  });

  it('initialises once with the configured DSN in production', () => {
    const stub = sdk();
    expect(startSentry(stub, {PROD: true}, LIVE, DSN)).toBe(true);
    expect(stub.init).toHaveBeenCalledTimes(1);
    expect(stub.init.mock.calls[0]![0]).toMatchObject({
      dsn: DSN,
      environment: 'production',
      tracesSampleRate: 0.2,
      dataCollection: {userInfo: false, cookies: false, httpBodies: [], urlQueryParams: false},
    });
    expect(stub.consoleLoggingIntegration).toHaveBeenCalledWith({levels: ['warn', 'error']});
  });

  it('traces everything outside production, when PUBLIC_SENTRY_DSN is set', () => {
    for (const [prod, host] of [
      [false, 'localhost'],
      [true, 'localhost'],
    ] as const) {
      expect(sentryOptions({PROD: prod, dsn: DSN}, host, '')).toMatchObject({
        dsn: DSN,
        environment: 'development',
        tracesSampleRate: 1.0,
      });
    }
  });

  it('lets PUBLIC_SENTRY_DSN replace the configured DSN', () => {
    expect(sentryOptions({PROD: true, dsn: DSN}, LIVE, 'https://x@o1/3')?.dsn).toBe(DSN);
  });

  it('has a configured DSN', () => {
    expect(site.sentryDsn).toMatch(/^https:\/\/[0-9a-f]+@o\d+\.ingest\.us\.sentry\.io\/\d+$/);
  });
});

describe('scrubbing', () => {
  // Built from parts so the secret scan does not read them as real.
  const github = `ghp_${'a1B2'.repeat(9)}`;
  const jwt = ['eyJhbGciOi', 'eyJzdWIiOi', 'c2lnbmF0dXJl'].join('.');

  it('removes secrets, emails and URL queries from text', () => {
    expect(scrub(`mail someone@example.com now`)).toBe('mail [email] now');
    expect(scrub(`key ${github}.`)).toBe('key [Filtered].');
    expect(scrub(`got ${jwt}`)).toBe('got [Filtered]');
    expect(scrub('Authorization: Bearer abc.def')).toBe('Authorization: Bearer [Filtered]');
    expect(scrub('password=hunter2&x=1')).toBe('password=[Filtered]&x=1');
    expect(scrub('GET https://solomonsmith.dev/a/?q=1#top failed')).toBe(
      'GET https://solomonsmith.dev/a/ failed',
    );
    expect(scrub('/resume/?from=mail')).toBe('/resume/');
  });

  it('leaves ordinary text and package versions alone', () => {
    const text = 'react@19.3.1 failed at https://solomonsmith.dev/_astro/page.js:1:2';
    expect(scrub(text)).toBe(text);
    expect(scrub('Is it broken? No.')).toBe('Is it broken? No.');
  });

  it('reaches into events, and keeps the SDK state', () => {
    const state = {sdk: new Map()};
    const event = {
      event_id: '0123456789abcdef0123456789abcdef',
      request: {url: 'https://solomonsmith.dev/?token=x', query_string: 'token=x'},
      breadcrumbs: [{data: {Authorization: 'x', 'url.query': '?a=b', note: 'a@b.co'}}],
      sdkProcessingMetadata: state,
    };
    const clean = scrub(event);
    expect(clean).toMatchObject({
      event_id: event.event_id,
      request: {url: 'https://solomonsmith.dev/', query_string: '[Filtered]'},
      breadcrumbs: [{data: {Authorization: '[Filtered]', 'url.query': '[Filtered]', note: '[email]'}}],
    });
    expect(clean.sdkProcessingMetadata).toBe(state);
    expect(event.request.query_string).toBe('token=x');
  });

  it('copes with errors, class instances and cycles in a log argument', () => {
    class Account {
      email = 'a@b.co';
    }
    const loop: Record<string, unknown> = {};
    loop.self = loop;
    expect(scrub([new Error('for a@b.co'), new Account(), loop])).toEqual([
      'Error: for [email]',
      {email: '[email]'},
      {self: '[Circular]'},
    ]);
  });

  it('is applied to errors, spans, logs and breadcrumbs', () => {
    const options = sentryOptions({PROD: true}, LIVE, DSN)!;
    const dirty = {name: 'a@b.co'};
    expect(options.beforeSend(dirty)).toEqual({name: '[email]'});
    expect(options.beforeSendSpan(dirty)).toEqual({name: '[email]'});
    expect(options.beforeBreadcrumb(dirty)).toEqual({name: '[email]'});
    expect(
      options.beforeSendLog({message: new String('hi a@b.co'), attributes: {to: 'a@b.co'}}),
    ).toEqual({message: 'hi [email]', attributes: {to: '[email]'}});
  });
});

// Run `npm run build` first; CI runs the build before the tests.
describe('the build', () => {
  const dist = fileURLToPath(new URL('../../dist/', import.meta.url));
  const built = () => readdirSync(dist, {recursive: true, encoding: 'utf8'});

  it('puts one Sentry script, with the configured DSN, on every page of the shell', () => {
    const pages = built()
      .filter((file) => file.endsWith('.html'))
      .map((file) => [file, readFileSync(join(dist, file), 'utf8')] as const)
      .filter(([, html]) => html.includes('<astro-island'));
    expect(pages.length).toBeGreaterThan(0);
    for (const [file, html] of pages) {
      const script = SENTRY_SCRIPT.exec(html)?.[1];
      expect(script, file).toBeDefined();
      expect(readFileSync(join(dist, '_astro', script!), 'utf8'), file).toContain(site.sentryDsn);
    }
  });

  it('publishes no source maps', () => {
    expect(built().filter((file) => file.endsWith('.map'))).toEqual([]);
  });
});

