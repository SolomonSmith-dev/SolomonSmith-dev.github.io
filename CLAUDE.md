# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Is
Personal portfolio site for Solomon Smith. Jekyll + GitHub Pages, editorial design with light and dark themes.
Live at: https://solomonsmith.dev (CNAME in repo root; falls back to https://solomonsmith-dev.github.io)

## Owner
Solomon Smith. CS senior at CSUSB, targeting AI/ML engineering roles starting January 2027.
Email: solomonsmithdev@gmail.com | GitHub: SolomonSmith-dev | LinkedIn: solomonsmithdev

## Commands

```bash
# Use Homebrew Ruby 3.3 -- system Ruby 2.6 is incompatible with bundler 2.6.8
PATH="/opt/homebrew/opt/ruby@3.3/bin:$PATH" bundle install
PATH="/opt/homebrew/opt/ruby@3.3/bin:$PATH" bundle exec jekyll serve --livereload
PATH="/opt/homebrew/opt/ruby@3.3/bin:$PATH" bundle exec jekyll build
scripts/sync-resume.sh   # copy the canonical resume .md and .pdf from ~/Projects/swe-job-hunt/MATERIALS and regenerate the resume content (see "Astro site" below)
```

Pages CI triggers on every push to `main` (30-60s build). Local build requires Homebrew Ruby 3.3 -- system Ruby is 2.6 and incompatible with bundler 2.6.8.

## Stack
- Jekyll 4.4.x on GitHub Pages.
- `assets/main.scss` is the single, standalone stylesheet. It does NOT import Minima. Minima is still declared as the gem `theme` but all layouts and styles are fully overridden.
- Plugins: jekyll-feed, jekyll-seo-tag, jekyll-sitemap, jekyll-redirect-from.
- Fonts (Google Fonts, loaded in `_layouts/default.html`): Newsreader (display serif), IBM Plex Sans (body), IBM Plex Mono (labels, stack tags, data only).
- No site JS beyond two inline snippets in `default.html`: a pre-paint theme loader and the theme toggle. `/card/` is only a redirect to https://card.solomonsmith.dev (the business-card repo, hosted on Cloudflare).

## Architecture

### The only stylesheet that matters
`assets/main.scss` is the entire design system: tokens on `:root`, dark palette via a `dark-palette` mixin applied under `prefers-color-scheme: dark` (unless `data-theme="light"`) and under `:root[data-theme="dark"]`.

### `_sass/minima/` is dead weight
Not imported anywhere. Do not edit.

### Layout inheritance chain
All layouts extend `default.html`:
- `default.html`: HTML shell, sticky header (Work / About / Resume / Writing + theme toggle + Contact), footer, JSON-LD.
- `home.html`: hero (name, "Forward Deployed Engineer" as the display heading, subheadline, CTAs: Email, Resume, GitHub, LinkedIn, location line, headshot). Front matter `hero_sub`, `hero_lede` and `availability` in `index.md` feed it.
- `page.html`: `.intro` (optional `eyebrow`, `heading` overrides `title` for the H1, `lede`) + `.prose`. `wide: true` lets components span the container.
- `project.html`: extends `page.html` for the `_projects/` collection. Front matter: `heading` (hero line), `lede` (what it does), `status`, `live`, `stack`, `links`, optional `image` fields. Body sections: What it does, Why it is hard, Evidence (a table with `{: .evidence}` whose rows pair each number with the command or file that reproduces it).
- `post.html`: date, title, description, prose, back link.

### `docs/` -- plans and specs, excluded from build
`docs/superpowers/specs/` holds design specs. Current: `2026-10-03-editorial-redesign.md`.

## Design System (editorial, Oct 2026)
Replaced the Matrix terminal theme. No terminal motifs, no rain, no katakana, no `>` glyphs, no `~/` nav.

**Palette** (light / dark): bg `#F7F6F2` / `#111210`, surface `#FFFFFF` / `#181A17`, text `#161614` / `#ECEBE5`, secondary `#55554F` / `#B0AFA7`, border `#E2DFD6` / `#2B2D29`, accent `#1E5B47` / `#8BCFB2`, live dot `#23935F` / `#4CC38A`. One accent only.

**Components**: `.btn` / `.btn--primary` (pill), `.section` + `.section__head`, `.metrics`, `.project` cards with `.project__facts` dl (Problem / Built / Result rows: only rows backed by real facts), `.stack` tags, `.status` (`--live` adds dot), `.timeline` (compact experience), `.entry` (full resume rows), `.skills` grid, `.split`, `.contact` band, `.principles`.

**Accessibility**: global `:focus-visible` ring, skip link, `aria-current` nav, reduced-motion kills the single hero fade-in.

## File Map
- `index.md`: metrics strip (CourtRules 1,653 judges, ARDA 577 tests, PhishGuard AUC 0.9943), Selected work (CourtRules, ARDA, PhishGuard, SOC Triage AI), Experience timeline, Skills, Background split, Contact band. The weekly GitHub feed lives on `/log/` only (removed from home 2026-11-12).
- `about.md`: positioning bio, How I work, Before engineering, What I am looking for, Education. Experience lives on the resume only.
- `projects.md`: seven cards in order: CourtRules, ARDA, SOC Triage AI, Sentinel, PhishGuard, agentic-engineering-os, DocMind. Each card title links to its `/projects/<slug>/` page. claude-agents, adversarial-search-csp (removed 2026-10-03) and the Sauron Stack card (folded into ARDA 2026-11-03) are gone; do not re-add.
- `_projects/<slug>.md`: one page per project at `/projects/<slug>/`, 150 to 300 words, numbers only from that repo's README (CourtRules: the resume). Screenshots live in `assets/img/projects/` and are copied only from images the README already references.
- `resume.md`: generated by `scripts/sync-resume.sh` from the canonical resume. Front matter is hand-kept; the body (Education, Experience, Open source, Projects, Skills) is overwritten on every sync.
- `blog.md`: post index (layout: page, Liquid for-loop renders posts).
- `_posts/`: blog posts (Solomon writes these himself -- do not generate unless asked).
- `404.html`: "Off the menu." 404.
- `log.md` (`/log/`): weekly activity log, newest first, from `src/data/activity_log.json` plus Solomon's notes in `src/data/log_notes.yml` (keyed by the week's Monday).
- `_includes/activity-week.html`: renders one week; used by `/log/`.
- `activity.json` (`/activity.json`): the latest week, published for the profile README workflow.
- `assets/resume/SolomonSmithResume.pdf`: current downloadable resume.

## Key Content Rules
- **No em dashes anywhere** -- in frontmatter, body copy, descriptions, or commit messages. Use a colon, a period, `--`, or rewrite.
- No emojis on the rendered site unless explicitly requested.
- Target language: "Graduating December 2026. Open to full-time Forward Deployed Engineer and AI/ML engineering roles starting January 2027." No internship language.
- **No GPA and no Dean's List anywhere on the site.** Do not add either back without Solomon's explicit confirmation.
- **Source of truth for experience and skills:** `~/Projects/swe-job-hunt/MATERIALS/Solomon-Smith_AI-Backend-Engineer_resume.md` and the PDF beside it. `resume.md` and `_includes/skills.html` are generated from it by `scripts/sync-resume.sh`; never hand-edit them. The phone number in the resume's contact line is deliberately left off the page. **Source of truth for project numbers:** each project's README (CourtRules: the resume). Every number on the site must appear in one of those files. Exception: the weekly GitHub activity block (home) and `/log/` show API counts that are exempt from this rule (Solomon, 2026-10-25).
- **There was no Recursa internship (Dec 2025 to Mar 2026).** Never reintroduce it or its metrics: 200K documents, 99% extraction, 4s to 600ms, 12% hallucination regression, 70% fewer incidents.
- RideSplits is "Full-Stack Developer (contract)". No percentages for that role.
- ARDA uses LangGraph, not LangChain. LangChain, Milvus, Django, React, R, Stripe, and Socket.IO are not skills on this site.
- Skills live once in `_includes/skills.html` (used by `index.md` and `resume.md`) and are regenerated from the resume's SKILLS block by `scripts/sync-resume.sh`.
- Solomon writes blog posts himself. Do not generate blog posts unless explicitly asked.

## Active Projects (for portfolio accuracy, aligned to GitHub pin slate)

1. **soc-triage-ai**: RAG-grounded SOC alert triage. Tagged `v1.0-codepath-final`. Streamlit UI, Loom walkthrough.
2. **arda**: LangGraph orchestrator on native Anthropic tool_use, Redis executor, LlamaIndex RAG, MCP server. 577 of 582 tests pass offline. Deployed 24/7.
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
- **Add a project**: write `_projects/<slug>.md` (see `project.html` fields), add `_includes/card-<slug>.html` with the title linking to `/projects/<slug>/`, and include the card in `projects.md` (and `index.md` if it is selected work).
- **Update resume**: edit the canonical resume in `~/Projects/swe-job-hunt/MATERIALS/`, run `scripts/sync-resume.sh`, then check the `index.md` timeline, the `_includes/card-*.html` facts, and the hero metrics against it.
- **Change target language**: update `availability` front matter and the contact band in `index.md`, `about.md` "What I am looking for", `_config.yml` description, bio and og alt, `llms.txt`, `site.webmanifest`.
- **Add a skill**: add it to the canonical resume's SKILLS block and run `scripts/sync-resume.sh`.
- **Recolor or retype**: edit the `:root` CSS variables at the top of `assets/main.scss`. Token-driven; one change cascades.
- **Update resume PDF**: `scripts/sync-resume.sh` copies it to `assets/resume/SolomonSmithResume.pdf` (same filename; linked from header-adjacent CTAs, footer, home, resume).

## Weekly Activity
- `.github/workflows/weekly-activity.yml` runs Monday 15:00 UTC (and on workflow_dispatch with an optional `week_start`). It runs `scripts/activity.py` and commits only `src/data/activity.json` and `src/data/activity_log.json` straight to `main` (standing approval for those bot commits only), then requests a Pages build.
- Never hand-edit those two JSON files. Rerun the workflow for a week instead; it upserts by `week_start`.
- Token: `ACTIVITY_TOKEN` secret (fine-grained PAT, read-only Metadata, Contents, Pull requests on all repos) adds private repos; without it the run is public only. Private repos are totals only unless listed in `.github/activity-config.json` `private_named`. The script refuses to write if an anonymized repo name appears as a listed repo or link.
- Commits are counted on default branches, authored by SolomonSmith-dev. Forks are skipped.

## Build Notes
- Local build: `bundle exec jekyll serve --livereload`. Pages CI: every push to `main` triggers `pages-build-deployment`.
- HTTPS enforced. HSTS set by GitHub Pages once HTTPS enforcement is on.
- Custom domain: `solomonsmith.dev` via `CNAME` file in repo root. If the domain lapses, remove `CNAME` and update `url:` in `_config.yml` back to `https://solomonsmith-dev.github.io`.

## Reconciliation Notes (pending)
- LinkedIn degree field shows "Computational Science" but should be "Computer Science".
- Recursa role title: standardize to "Software Engineering Intern" on LinkedIn.
- RideSplits title: standardize to "Full-Stack Developer Intern" on LinkedIn.

<!-- BEGIN icm-graphify generated -->
## Astro site (migration, branch `astro-migration`)
Spec: issue #25. The Astro + React + Astryx 0.7.18 site lives at the repo root beside the Jekyll files. The Jekyll site on `main` stays live until the switch (#33).

```bash
npm ci
npm run theme   # astryx theme build: rebuild src/themes/a3sthetic after editing tokens.ts
npm run check   # astro check (types)
npm run build   # static output in dist/
npm test        # vitest: tests/site/ (build output tests need `npm run build` first)
```

- Theme: `src/themes/a3sthetic/tokens.ts` holds every value; `a3stheticTheme.ts` feeds it to `defineTheme`; the built `a3sthetic.css/.js/.d.ts` are committed and CI fails if they drift. House sizes with no Astryx field are local tokens: `var(--a3-container)`, `var(--a3-measure)`, `var(--a3-space-8)`, `var(--a3-text-3)`.
- Content: typed collections in `src/content.config.ts`, schemas in `src/content/schema.ts`, entries in `src/content/<collection>/`. Project facts and evidence rows live in front matter, stored once.
- Pages: `src/pages/`, wrapped in `src/layouts/Base.astro` (head, fonts, pre-paint theme script, `SiteShell`).
- React components render on the server and ship no JavaScript unless an `.astro` file gives them a `client:` directive. Each island is its own React root: wrap it in its own `<Theme theme={a3stheticTheme}>`. A root Theme in mode `system` removes `data-theme` from `<html>` on mount, so an island that depends on the stored theme uses `client:only="react"` (see `ThemeToggle.tsx`).
- StyleX: `stylex.create` for site layout only; tokens as `'var(--token)'` strings. `stylex.plugin.mjs` lets the compiler touch files under `src/` only (Astryx ships prebuilt and must never be compiled); `astro.config.mjs` and `vitest.config.ts` both use it. Add every `client:only` component to `src/lib/islandStyles.ts`, or the StyleX rules only it uses are missing from the CSS.
- Layout exception: page structure may use raw elements and StyleX (`astryx doctor` purity warnings for these are expected). Use Astryx parts where one fits (TopNav, Heading, Text, Button, Link, Table, Markdown, MetadataList). The Astryx IconButton adds about 67 KB gzip of JavaScript per island, so the toggle uses a styled `<button>`.
- Signature: `BogolanRule` (Bogolan mudcloth dotted rule) separates sections.
- Plain pages: posts are `src/content/posts/<slug>.md` (schema `src/content/postSchema.ts`); about text is `src/content/about.md`; `/log/` reads `src/data/` through `src/lib/activity.ts`; `/card/` is a redirect page with no shell.
- Resume on this branch: `scripts/sync-resume.sh` writes only `src/content/resume/resume.json` (never hand-edit it) and the PDF. The Jekyll `resume.md` and `_includes/skills.html` are no longer written here; the Jekyll lines above that say so apply to `main` until the switch (#33).

## ICM / Graphify

When `graphify-out/graph.json` exists, answer codebase questions with `graphify query "<q>"` (also `path` / `explain`) before grep or explore agents. Rebuild with `graphify update` after large structural changes. No secrets in commits or docs. Ops spine: `~/Projects/personal-tech-ops`.
<!-- END icm-graphify generated -->

## Astro site: head data, fixed addresses and parity (#31)

- Head data: `src/components/SeoHead.astro`, used by `Base.astro`. Pass `title` and `description`; optional `image`, `imageAlt`, `type="article"`, `publishedTime`, `noindex`. Site-wide words and the WebSite and Person JSON-LD are in `src/lib/seo.ts`.
- Files at fixed addresses (`CNAME`, `robots.txt`, `llms.txt`, `site.webmanifest`, `assets/images`, `assets/img`, `assets/resume`) stay where they are; `src/integrations/static-files.mjs` copies them into the build.
- `/sitemap.xml` is written by `src/integrations/sitemap.mjs` from the built pages (`noindex` pages are left out). `/feed.xml` is Atom (`src/lib/atom.ts`). `/activity.json` is `src/data/activity.json`. Old addresses redirect from `src/lib/redirects.ts`.
- Data: `src/data/` (activity, activity log, featured numbers, log notes). Jekyll reads the same files through `data_dir` until #33.
- Parity: `npm run parity` after a build checks `scripts/parity-manifest.json`: every live address and required file, the redirects, the sitemap, the feed, and no repo file (a new file under `assets/` needs a line in `files`). `pending` lists pages whose ticket has not landed; remove an entry when its page is built. `npm run parity -- --strict` ignores `pending` (ticket #33).
- `/redirects.json` is not built: nothing was found that reads it.
- Page titles use `Page: Solomon Smith` (the Jekyll site used `Page | Solomon Smith`).

## Astro site: analytics (#32)

- Provider: Cloudflare Web Analytics (Solomon, 2026-12-04, recorded on issue #32). Free, no cookies, no consent banner.
- To turn it on: put the site token in `analyticsToken` in `src/site.ts` and build. The token is in the JS snippet under Web Analytics, Manage site, in the Cloudflare dashboard. It is public. While it is empty, no analytics script is built.
- The slot is `src/components/Analytics.astro`, in the head of `Base.astro`. `astro dev` never loads it. `SITE_ANALYTICS_TOKEN=... npm run build` replaces the token for one build.
- The old Plausible tag of the Jekyll layout was not carried over.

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
