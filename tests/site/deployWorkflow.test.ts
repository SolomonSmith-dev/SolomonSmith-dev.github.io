// The order that .github/workflows/deploy.yml must keep: Parity, publish, Health check.

import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {parse} from 'yaml';

type Step = {name?: string; run?: string; uses?: string};
type Job = {needs?: string; permissions?: Record<string, string>; steps: Step[]};

const workflow = parse(readFileSync('.github/workflows/deploy.yml', 'utf8')) as {
  permissions: Record<string, string>;
  jobs: Record<string, Job>;
};
const {build, deploy, health} = workflow.jobs;

describe('deploy workflow', () => {
  it('runs strict Parity before it uploads the build', () => {
    const parity = build.steps.findIndex((s) => s.run === 'npm run parity -- --strict');
    const upload = build.steps.findIndex((s) => s.uses?.startsWith('actions/upload-pages-artifact@'));
    expect(parity).toBeGreaterThan(-1);
    expect(upload).toBeGreaterThan(parity);
    expect(deploy.needs).toBe('build');
  });

  it('runs the Health check after the publish, with no write access', () => {
    expect(health.needs).toBe('deploy');
    expect(health.steps.at(-1)?.run).toBe('python3 docs/hire-ready/scripts/link_qa.py --health');
    expect(health.permissions ?? workflow.permissions).toEqual({contents: 'read'});
  });
});
