# Weekly hire-ready maintenance

The Site is built with Astro. How to deploy, roll back and monitor it is in `docs/runbook.md`.

1. Confirm the weekly activity workflow ran (or dispatch it). If the data changed, it opens a pull request. Merging that pull request into `main` publishes the week.
2. Skim home metrics still match resume/README sources
3. Run `python3 docs/hire-ready/scripts/link_qa.py`. It checks every link and rewrites `audit/link-qa.*`. With `--health` it checks only the Site and writes no file.
4. On a machine with MATERIALS: `scripts/sync-resume.sh` if resume changed
5. Check GitHub pins still match hire story
6. Before large content PRs, run `npm run build`, then `npm run parity -- --strict`, then `npm test`
7. Never hand-edit `src/data/activity.json` / `src/data/activity_log.json`
