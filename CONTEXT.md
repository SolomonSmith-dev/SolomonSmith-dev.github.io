# SolomonSmith-dev.github.io

Personal site source for solomonsmith.dev (Astro + React + Astryx, deployed to GitHub Pages by GitHub Actions).

## Task Routing

| Task Type | Go To | Description |
|-----------|-------|-------------|
| Home page | src/pages/index.astro · src/components/home/ | First viewport and lead projects |
| Projects | src/content/projects/ · src/pages/projects/ | Project facts, list and pages |
| Blog / posts | src/content/posts/ · src/pages/blog/ | Writing |
| Resume / about | src/content/resume/ (generated) · src/content/about.md | Bio surfaces |
| Site shell / head | src/layouts/Base.astro · src/components/SiteShell.tsx · src/lib/seo.ts | Header, footer, head data |
| Styles | src/themes/a3sthetic/ | Design tokens |
| Build / deploy | astro.config.mjs · .github/workflows/ | Build config and deploy |

## Shared Resources

| Resource | Location | Contains |
|----------|----------|----------|
| CLAUDE | `CLAUDE.md` | Site rules and voice |
| Glossary | `GLOSSARY.md` | Domain language for the Site |
| Decisions | `docs/adr/` | ADRs |
| Graph | `graphify-out/` | Code/content graph |
| Ops | `~/Projects/personal-tech-ops` | Ops spine |
