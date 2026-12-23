# Production runbook

Production is https://solomonsmith.dev, served by GitHub Pages from `main` only (`docs/adr/0001-production-is-github-pages-from-main.md`). The fallback address is https://solomonsmith-dev.github.io. There is no second host.

## Deploy

1. Merge a pull request into `main`. Any commit on `main` starts the **Deploy** workflow (`.github/workflows/deploy.yml`).
2. The workflow builds the Site, runs Parity, publishes, and then runs the Health check.
3. Open the run in the Actions tab. The `build`, `deploy` and `health` jobs must all be green.

- If `build` fails, nothing is published. The old Site stays up.
- If `health` fails, the new Site is already published. Read [Monitor](#monitor), then roll back if the Site is broken.
- A hand run (Run workflow) works from `main` only. From any other branch it fails, so another branch cannot be published.
- The weekly activity job does not push to `main` and does not start a deploy. If the data changed, it opens a pull request. Merging that pull request into `main` is a normal push, and that publishes the new Activity week.

## Roll back

Roll back with a new commit on `main`, usually a revert. That commit starts Deploy again.

1. Find the bad commit on `main`.
2. On a new branch, run `git revert <sha>`. For a merge commit, run `git revert -m 1 <sha>`.
3. Open a pull request, wait for the checks, and merge it.
4. Check that the Deploy run is green, then open the page that was broken.

- Do not try to deploy another branch. The workflow refuses it.
- Do not re-run an old Deploy run to roll back. It publishes an old commit while `main` holds a newer one.
- Check that the last Deploy run was for the newest commit on `main`. The deploy queue does not guarantee it. Issue #42 tracks that fix.

## Monitor

| What | When it runs | What a red result means |
| --- | --- | --- |
| Deploy workflow | Each push to `main`, and by hand | The build, Parity, the publish or the Health check failed |
| Health check (`health` job in Deploy) | After each publish | A Site URL did not succeed, or it ended on another host |
| Site check workflow | Each pull request | The build, Parity or a test failed |
| Number check workflow | Each pull request, Mondays, and by hand | A number on the Site does not match its source, or a source repo could not be read |

Run the Health check by hand. It requests the public Site and writes no file:

```bash
python3 docs/hire-ready/scripts/link_qa.py --health
```

It tries a failed URL 3 times. It proves that each URL answers. It does not prove that the page is the newest version.

Browser errors go to Sentry and page views go to PostHog. Both are set in `src/site.ts`. Cloudflare Web Analytics is off while its token is empty.

There is no pager and no uptime vendor. Between publishes, nothing requests the Site on its own.

### Environment variables

Names only. Never write a value here.

| Name | Kind | If it is not set |
| --- | --- | --- |
| `ACTIVITY_TOKEN` | Optional secret for the weekly activity job. It adds private repo totals. | The job uses the Actions token and counts public repos only |
| `SITE_ANALYTICS_TOKEN` | Optional public token for Cloudflare Web Analytics, read by the build. | The build uses `analyticsToken` in `src/site.ts`. While that is empty too, Cloudflare analytics is off |

### HTTPS

The Pages setting `https_enforced` was false when last read. Live response headers were not checked. Only Solomon can turn enforcement on, in Settings > Pages.

## On-call

Solomon is the only on-call. There is no rotation and no promised response time.
