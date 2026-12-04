# Solomon Smith Portfolio

Source for **[solomonsmith.dev](https://solomonsmith.dev)** (GitHub Pages fallback: [solomonsmith-dev.github.io](https://solomonsmith-dev.github.io)).

A static site built with Astro, React and the Astryx design system, themed with the A3sthetic house tokens. GitHub Actions builds it and deploys it to GitHub Pages on every push to `main`.

## Stack

- **Astro 7** for static generation, **React 19** for components
- **Astryx 0.7.18** (pinned) for the theme, type and parts; **StyleX** for layout
- Typed content collections for projects, posts and the resume
- **GitHub Pages** via GitHub Actions (`.github/workflows/deploy.yml`)

## Local development

Requires Node 22.

```bash
git clone https://github.com/SolomonSmith-dev/SolomonSmith-dev.github.io
cd SolomonSmith-dev.github.io
npm ci
npm run dev
```

Checks:

```bash
npm run build && npm run parity -- --strict   # build, then check every live address
npm test                                      # site tests (after a build)
npm run check                                 # types
python3 -m unittest discover -s tests         # activity, featured numbers, resume generator
```

## Structure

```
.
├── src/
│   ├── pages/        # One file per address
│   ├── components/   # React and Astro parts
│   ├── content/      # Projects, posts, about text, generated resume
│   ├── data/         # Weekly activity, log notes, featured numbers
│   ├── lib/          # Feed, head data, activity, quote verifier
│   └── themes/       # The A3sthetic Astryx theme
├── assets/           # Images, screenshots, resume PDF (copied to the same addresses)
├── scripts/          # Activity job, featured check, resume sync, parity check
├── tests/            # Python tests; tests/site/ holds the site tests
├── docs/             # Plans and specs (not published)
├── llms.txt          # AI-assistant summary
├── robots.txt        # Crawler rules + sitemap
└── CNAME             # Custom domain
```

## Featured numbers

`src/data/featured.json` holds numbers that can be re-derived. Each row holds a value and, for `derived` rows, a read-only `rederive` command that prints it from a committed ref in a source repo under `~/Projects`. `manual` rows (private data) carry an `evidence` sentence instead.

```bash
python3 scripts/check_featured.py          # exit 0 verified/manual, 1 drift/error, 2 bad data file
python3 scripts/check_featured.py --json   # same result as JSON
```

A number changes only by changing its row and rerunning the check until it reports `verified`. The data file is trusted input: its commands run in a shell.

## Contributing

Personal site. Issues are welcome (typo fixes, accessibility regressions, broken links). PRs are not.

## License

Content (`*.md` files, blog posts): all rights reserved.
Code (`src/components`, `src/lib`, `src/pages`, `scripts`): MIT.
