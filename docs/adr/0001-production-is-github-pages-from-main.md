---
status: proposed
---

# Production is GitHub Pages from main, at solomonsmith.dev

The Site is published by GitHub Pages from the Actions workflow. The Pages setting shows `build_type` workflow and the custom domain `solomonsmith.dev`. Deploy runs on a push to main, and it refuses every other ref, including a hand run from another branch. v1.0.0 keeps this as the only Production host. A Hiring manager opens the public URL without cloning. Rollback is a new commit on main, usually a revert, which starts Deploy again. There is no second host.

HTTPS enforcement is a Pages setting. The API value read for this decision was `https_enforced` false. Live response headers were not checked.

## Considered Options

- **A second host**: rejected. The domain and the workflow already point at GitHub Pages. A second host would give a Hiring manager two URLs.
- **Deploy an old commit from another branch**: rejected. The workflow allows main only, so a branch deploy cannot become Production.

## Sources

- `.github/workflows/deploy.yml` lines 12 to 15 and 33 to 38. Push to main, and the ref check that refuses every other branch.
- `CLAUDE.md` line 7 and lines 28 to 31. The public URL and the Actions deploy.
- `README.md` lines 1 to 5. The same URL and host.
- Pages API, already read this session: `build_type` workflow, `cname` solomonsmith.dev, `https_enforced` false. This was the settings read, not a live header check.
- `~/Projects/personal-tech-ops/RUNNING.md` line 97. The Astro Site is live after the Pages source was set to GitHub Actions.
