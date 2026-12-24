# AGENTS.md

Guidance for AI coding agents working in this repository. `CLAUDE.md` points here.

## What This Is
Personal portfolio site for Solomon Smith. A static Astro + React + Astryx site, deployed to GitHub Pages by GitHub Actions. Editorial design with light and dark themes.
Live at: https://solomonsmith.dev (custom domain set in the repo's Pages settings; `CNAME` is copied into the build; falls back to https://solomonsmith-dev.github.io)

## Owner
Solomon Smith. CS senior at CSUSB, targeting AI/ML engineering roles starting January 2027.
Email: solomonsmithdev@gmail.com | GitHub: SolomonSmith-dev | LinkedIn: solomonsmithdev

## Commands

```bash
npm ci
npm run dev                    # local dev server
npm run build                  # static output in dist/
npm run check                  # astro check (types)
npm test                       # vitest: tests/site/ (build output tests need `npm run build` first)
npm run parity -- --strict     # after a build: every live address and file is there, no repo file leaked
npm run preview                # serve dist/ locally; stop with `npx astro preview stop`
npm run theme                  # rebuild src/themes/a3sthetic after editing tokens.ts
python3 -m unittest discover -s tests   # activity, featured check, resume generator, Health check
scripts/sync-resume.sh         # copy the canonical resume .md and .pdf from ~/Projects/swe-job-hunt/MATERIALS and regenerate src/content/resume/resume.json
```

## Deploy
- `.github/workflows/deploy.yml` runs on every push to `main` (and on workflow_dispatch). It builds, runs the strict parity check, and deploys `dist/` to GitHub Pages. The Pages source must be "GitHub Actions". Then the Health check (`python3 docs/hire-ready/scripts/link_qa.py --health`) requests the Site's URLs and fails the run if one does not succeed.
- `docs/runbook.md` is the Runbook: deploy, roll back, monitor, on-call.
- `.github/workflows/site-check.yml` builds and runs every test on each pull request.
- The way back to the old Jekyll site is written on issue #33.

## Key Content Rules
- **No em dashes anywhere** -- in frontmatter, body copy, descriptions, or commit messages. Use a colon, a period, or rewrite. Do not use `--` as a substitute.
- No emojis on the rendered site unless explicitly requested.
- Target language: "Graduating December 2026. Open to full-time Forward Deployed Engineer and AI/ML engineering roles starting January 2027." No internship language.
- **No GPA and no Dean's List anywhere on the site.** Do not add either back without Solomon's explicit confirmation.
- **Source of truth for experience and skills:** `~/Projects/swe-job-hunt/MATERIALS/Solomon-Smith_AI-Backend-Engineer_resume.md` and the PDF beside it. `src/content/resume/resume.json` is generated from it by `scripts/sync-resume.sh`; never hand-edit it. The phone number in the resume's contact line is deliberately left off the page. **Source of truth for project numbers:** each project's README (CourtRules: the resume). Every number on the site must appear in one of those files. Exception: `/log/` shows GitHub API counts that are exempt from this rule (Solomon, 2026-10-25).
- **There was no Recursa internship (Dec 2025 to Mar 2026).** Never reintroduce it or its metrics: 200K documents, 99% extraction, 4s to 600ms, 12% hallucination regression, 70% fewer incidents.
- RideSplits is "Full-Stack Developer (contract)". No percentages for that role.
- ARDA uses LangGraph, not LangChain. LangChain, Milvus, Django, React, R, Stripe, and Socket.IO are not skills on this site.
- Skills live once, in the `skills` section of `src/content/resume/resume.json`, regenerated from the resume's SKILLS block by `scripts/sync-resume.sh`.
- Solomon writes blog posts himself. Do not generate blog posts unless explicitly asked.
- Projects: seven, in order CourtRules, ARDA, SOC Triage AI, Sentinel, PhishGuard, agentic-engineering-os, DocMind. claude-agents, adversarial-search-csp and the Sauron Stack card are gone; do not re-add. Project pages are 150 to 300 words. Screenshots live in `assets/img/projects/` and are copied only from images the project README already references.

## Active Projects (for portfolio accuracy, aligned to GitHub pin slate)

1. **soc-triage-ai**: RAG-grounded SOC alert triage. Tagged `v1.0-codepath-final`. Streamlit UI, Loom walkthrough.
2. **arda**: LangGraph orchestrator on native Anthropic tool_use, Redis executor, LlamaIndex RAG, MCP server. 600+ tests pass offline. Self-hosted on a Debian server.
3. **phishguard**: LightGBM URL classifier, test AUC 0.9943, 1.54% FPR on Tranco top-5000. PhiUSIIL leakage found and fixed; 35 test functions, 1 xfail. ONNX Runtime is the production serving path behind FastAPI (README: `POST /predict` runs `onnxruntime.InferenceSession`, max abs diff 8.9e-8 vs the native booster). The HTML and screenshot models are the scaffolded parts.
4. **DocMind**: RAG document Q&A with prompt injection defense. 113 tests. Active.

5. **sentinel**: home-network monitor. 119 vitest, 197 pytest, 4 ctest. Dashboard is private (Cloudflare Access).
6. **agentic-engineering-os**: `agent-team` orchestrator. 524 tests, 14 of 15 build steps merged.

Sauron Stack no longer has its own card; it is ARDA's deployment.

## Work Experience (for resume accuracy)
1. Founding Engineer, Recursa AI / CourtRules (Jul 2026 to present). Second engineer, two-person team.
2. Full-Stack Developer (contract), RideSplits (Jun 2025 to Sep 2025).
3. IT Student Assistant, Cañada College (Jun 2023 to May 2025). Dates only, no bullets.
4. Culinary Leadership, 10+ years (Head Chef, Chef de Cuisine, Kitchen Manager).

## Common Tasks
- **Add a project**: write `src/content/projects/<slug>.md` (schema `src/content/schema.ts`: facts, `result`, evidence rows in front matter). The list and the page read it. Add the slug to `addresses` in `scripts/parity-manifest.json`. A lead project on the home page is listed in `LEAD_ORDER` in `src/components/home/homeContent.ts`.
- **Update resume**: edit the canonical resume in `~/Projects/swe-job-hunt/MATERIALS/`, run `scripts/sync-resume.sh`, then check the home page and the project facts against it.
- **Change target language**: `src/components/home/homeContent.ts`, `src/content/about.md` "What I am looking for", `src/lib/seo.ts` and `src/site.ts`, `llms.txt`, `site.webmanifest`.
- **Add a skill**: add it to the canonical resume's SKILLS block and run `scripts/sync-resume.sh`.
- **Recolor or retype**: edit `src/themes/a3sthetic/tokens.ts`, then `npm run theme`. Token-driven; one change cascades.
- **Update resume PDF**: `scripts/sync-resume.sh` copies it to `assets/resume/SolomonSmithResume.pdf` (same filename and address).

## Weekly Activity
- `.github/workflows/weekly-activity.yml` runs Monday 15:00 UTC (and on workflow_dispatch with an optional `week_start`). It runs `scripts/activity.py` and commits only `src/data/activity.json` and `src/data/activity_log.json` on a `weekly-activity/<YYYY-MM-DD>` branch (standing approval for those bot commits only), then opens a pull request into the branch the run started on (`main` for the Monday run). If the data did not change, it opens none. It does not push to `main` and does not start `deploy.yml`. Merging the pull request into `main` is a normal push: that starts the deploy and publishes the week.
- Never hand-edit those two JSON files. Rerun the workflow for a week instead; it upserts by `week_start`.
- Token: `ACTIVITY_TOKEN` secret (fine-grained PAT, read-only Metadata, Contents, Pull requests on all repos) adds private repos; without it the run is public only. Private repos are totals only unless listed in `.github/activity-config.json` `private_named`. The script refuses to write if an anonymized repo name appears as a listed repo or link.
- Commits are counted on default branches, authored by SolomonSmith-dev. Forks are skipped.
- `/log/` shows the weeks with Solomon's notes from `src/data/log_notes.yml` (keyed by the week's Monday). `/activity.json` is the latest week, for the profile README workflow.

## Featured numbers
`src/data/featured.json` holds re-runnable numbers; `python3 scripts/check_featured.py` re-derives each one (exit 0 verified/manual/skipped, 1 drift/error, 2 bad data file). The Astro home page does not render this file.

- A row's `on_site` lists `{"file", "regex"}` pairs: every page that states the number. Each regex has one capture group; every match must equal the row's `value`, and there must be at least one. `--site-root` sets the folder the files are read from (default: this repo).
- A `value` ending in `+` is a floor (`arda.tests_floor`, "600+"): the source count may be that number or more, and every match must read it as written. The exact ARDA test count lives in `src/content/projects/arda.md`: the project page, and the home and `/projects/` cards that render its `result`. Everything else says "600+ tests".
- When you add a mention of a listed number to a page, check that a regex covers its wording. When you remove the last mention from a file, remove that file's entry.
- `.github/workflows/number-check.yml` runs on each pull request, Mondays 16:20 UTC and by hand. It shallow-clones arda, phishguard and soc-triage-ai and runs `python3 scripts/check_featured.py --repo-root <folder> --public-only`, which skips rows with no `public_source`. A red run means a page or a source repo moved: change the `value` and the pages together.

## Build Notes
- HTTPS: the Pages setting `https_enforced` was false when last read. Live response headers were not checked. Only Solomon can turn enforcement on, in Settings > Pages.
- Custom domain: `solomonsmith.dev`, set in Settings > Pages. If the domain lapses, remove it there, delete `CNAME`, and change `site` in `astro.config.mjs` and `url` in `src/site.ts` to `https://solomonsmith-dev.github.io`.
- `docs/` holds plans and specs. It is not published.

## Reconciliation Notes (pending)
- LinkedIn degree field shows "Computational Science" but should be "Computer Science".
- Recursa role title: standardize to "Software Engineering Intern" on LinkedIn.
- RideSplits title: standardize to "Full-Stack Developer Intern" on LinkedIn.

<!-- BEGIN icm-graphify generated -->
## Astro site
Spec: issue #25. Astro 7, React 19, Astryx 0.7.18 (pinned), StyleX. Fonts (Google Fonts, loaded in `Base.astro`): Newsreader (display), IBM Plex Sans (body), IBM Plex Mono (labels and data only).

- Theme: `src/themes/a3sthetic/tokens.ts` holds every value; `a3stheticTheme.ts` feeds it to `defineTheme`; the built `a3sthetic.css/.js/.d.ts` are committed and CI fails if they drift. House sizes with no Astryx field are local tokens: `var(--a3-container)`, `var(--a3-measure)`, `var(--a3-space-8)`, `var(--a3-text-3)`.
- Content: typed collections in `src/content.config.ts`, schemas in `src/content/schema.ts`, entries in `src/content/<collection>/`. Project facts and evidence rows live in front matter, stored once.
- Pages: `src/pages/`, wrapped in `src/layouts/Base.astro` (head, fonts, pre-paint theme script, `SiteShell`).
- React components render on the server and ship no JavaScript unless an `.astro` file gives them a `client:` directive. Each island is its own React root: wrap it in its own `<Theme theme={a3stheticTheme}>`. A root Theme in mode `system` removes `data-theme` from `<html>` on mount, so an island that depends on the stored theme uses `client:only="react"` (see `ThemeToggle.tsx`).
- StyleX: `stylex.create` for site layout only; tokens as `'var(--token)'` strings. `stylex.plugin.mjs` lets the compiler touch files under `src/` only (Astryx ships prebuilt and must never be compiled); `astro.config.mjs` and `vitest.config.ts` both use it. Add every `client:only` component to `src/lib/islandStyles.ts`, or the StyleX rules only it uses are missing from the CSS.
- Layout exception: page structure may use raw elements and StyleX (`astryx doctor` purity warnings for these are expected). Use Astryx parts where one fits (TopNav, Heading, Text, Button, Link, Table, Markdown, MetadataList). The Astryx IconButton adds about 67 KB gzip of JavaScript per island, so the toggle uses a styled `<button>`.
- Signature: `BogolanRule` (Bogolan mudcloth dotted rule) separates sections.
- Plain pages: posts are `src/content/posts/<slug>.md` (schema `src/content/postSchema.ts`); about text is `src/content/about.md`; `/log/` reads `src/data/` through `src/lib/activity.ts`; `/card/` is a redirect page with no shell.

## ICM / Graphify

When `graphify-out/graph.json` exists, answer codebase questions with `graphify query "<q>"` (also `path` / `explain`) before grep or explore agents. Rebuild with `graphify update` after large structural changes. No secrets in commits or docs. Ops spine: `~/Projects/personal-tech-ops`.
<!-- END icm-graphify generated -->

## Astro site: head data, fixed addresses and parity (#31)

- Head data: `src/components/SeoHead.astro`, used by `Base.astro`. Pass `title` and `description`; optional `image`, `imageAlt`, `type="article"`, `publishedTime`, `noindex`. Site-wide words and the WebSite and Person JSON-LD are in `src/lib/seo.ts`.
- Files at fixed addresses (`CNAME`, `robots.txt`, `llms.txt`, `site.webmanifest`, `assets/images`, `assets/img`, `assets/resume`) stay where they are; `src/integrations/static-files.mjs` copies them into the build.
- `/sitemap.xml` is written by `src/integrations/sitemap.mjs` from the built pages (`noindex` pages are left out). `/feed.xml` is Atom (`src/lib/atom.ts`). `/activity.json` is `src/data/activity.json`. Old addresses redirect from `src/lib/redirects.ts`.
- Data: `src/data/` (activity, activity log, featured numbers, log notes).
- Parity: `npm run parity` after a build checks `scripts/parity-manifest.json`: every live address and required file, the redirects, the sitemap, the feed, and no repo file (a new file under `assets/` needs a line in `files`). `pending` lists addresses that may be missing; it is empty, and the deploy runs `--strict`, which ignores it. The check also fails if a `public/_astro` folder exists.
- `/redirects.json` is not built: nothing was found that reads it.
- Page titles use `Page: Solomon Smith`.

## Astro site: analytics (#32)

- PostHog (Solomon, 2026-12-04): pageviews and pageleaves only, production builds only, on every page in the shell. Project "Default project" (id 789703), US cloud. The public key and host are `posthogKey` and `posthogHost` in `src/site.ts` (empty key means off); the options are in `src/lib/posthog.ts`. It stores an ID in a cookie and localStorage and skips Do Not Track browsers. The about page says so. The site sends no Content-Security-Policy; if one is added, allow `us.i.posthog.com` and `us-assets.i.posthog.com`.
- Provider: Cloudflare Web Analytics (Solomon, 2026-12-04, recorded on issue #32). Free, no cookies, no consent banner.
- To turn it on: put the site token in `analyticsToken` in `src/site.ts` and build. The token is in the JS snippet under Web Analytics, Manage site, in the Cloudflare dashboard. It is public. While it is empty, no analytics script is built.
- The slot is `src/components/Analytics.astro`, in the head of `Base.astro`. `astro dev` never loads it. `SITE_ANALYTICS_TOKEN=... npm run build` replaces the token for one build.

<!-- ASTRYX:START -->
Astryx v0.7.18 · 174 components
CLI: run every command as `npx astryx <cmd>` (shown below as `astryx ...`).

SETUP (once, in app entry e.g. main.tsx) — without these, components render unstyled:
  import "@astryxdesign/core/reset.css";
  import "@astryxdesign/core/astryx.css";

WORKFLOW — start every page from a template, never from scratch:
1. `astryx build "<idea>"` — names the template to scaffold from and the parts it lacks.
2. `astryx template <name> <path>` — scaffold it; keep its frame, gap and padding; replace the content.
3. `astryx component <Name>` to read props before using one; `astryx template <Block>` prints a block example to read for a part it lacks. Astryx names differ from other libraries: buttons, badges, tokens and tabs take their text in `label` (Text, Heading and Link take children), booleans start with `is` or `has` (`isOpen`, `isDisabled`), and every input takes `value` and `onChange`.
Changing an existing page? Keep it: skip step 2 and add components inside its sections; read a block example when it helps.
Before you deliver a build, run `astryx doctor --built <dir>`; don't deliver it if it fails.
When asked to share a page as one file, run `astryx experimental export <page.tsx>`: the file opens anywhere and its controls work; `--reverse` gets the source back.

RULES:
- No <div> — components handle all layout and spacing.
- Read `astryx docs layout` before changing a template's frame.
- Dense data = rows (Table, List/Item), not Card-wrapped lists. Badge = counts only.
- Style with component props first, then the xstyle prop / StyleX tokens. No raw hex/px.
- Palettes and custom colors go through the theme, never :root overrides; so does a denser or roomier app, never gap and padding changes page by page. A change to one kind of part (the sidebar, its selected item, the gaps in a form) is a theme change too, not props on one page. Run `astryx theme add <slug>` to import; in code, extend an imported theme to customize it; `theme eject <slug>` only forks source. See `astryx docs theme`.
- SELF-CHECK: re-read the file; replace any className=, style={{…}}, raw <div>/<span>, imported .css/@apply, or hardcoded #hex/px with the component or the xstyle prop + a token.

`astryx help` lists every command. Key ones beyond the workflow:
  search "<query>"   find any component / hook / doc / template
  discover <words>   integrations you could add
  docs <topic>       getting-started, principles, tokens, theme … (`astryx docs` lists all)
  docs cli           commands and API reference
  docs authoring     build an integration package, and every field it holds
  upgrade --from <old version> --apply   run after a dependency bump
To remove this block, run `astryx init --remove-agents`, which removes it from the agent files at the project root and in the folder you run it in; from any other file it leaves, delete everything from ASTRYX:START to ASTRYX:END.
<!-- ASTRYX:END -->
