# Security

## How to report

Email solomonsmithdev@gmail.com with "Security" in the subject. Say what you found, where, and how to repeat it. Please do not open a public issue for a security problem.

Solomon reads the reports. There is no bounty and no promised response time.

## In scope

- The static Site at https://solomonsmith.dev, and its fallback address https://solomonsmith-dev.github.io.
- The publish workflow, `.github/workflows/deploy.yml`.
- Secrets that got into this repo.

## Out of scope

- Visitor accounts. There are none.
- A second host. There is none.
- Other repos, including the projects that the Site links to.

## Defences that exist

- **Secret scan**: gitleaks scans the git history on each pull request and on each push to `main`.
- **Parity**: the publish stops if a repo file that must stay unpublished is in the build.
- **No Visitor store**: the Site has no database, no login and no saved session (`docs/adr/0002-the-site-stores-nothing-for-a-visitor.md`).

The Site does load two outside services in the browser: PostHog for page views, which keeps an ID in the browser, and Sentry for errors. Their keys in `src/site.ts` are public client keys, not secrets.
