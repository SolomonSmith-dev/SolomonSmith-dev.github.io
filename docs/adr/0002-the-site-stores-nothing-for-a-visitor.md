---
status: proposed
---

# The Site stores nothing for a Visitor

A Visitor has no account and no saved session. A restart cannot lose a Visitor's work, because there is none. Project pages, posts, and the Resume page are files in the repo. The Canonical resume stays outside the repo and is copied in by a script. The committed Resume page is what the Site builds. An Activity week is committed data, not a query made when the page is opened. v1.0.0 does not add a database.

## Considered Options

- **A CMS or a database**: rejected. It would add a server to back up and to secure, and the Site has no Visitor data to store.
- **Hand-editing the Resume page**: rejected. The Canonical resume is the source. The generated page is not edited by hand.

## Sources

- `CLAUDE.md` line 25, line 38, and line 66. The Canonical resume is outside the repo, the generated resume is not hand-edited, and the update path is the sync script.
- `CLAUDE.md` lines 72 to 75. Activity weeks are committed data. Line 73 still says the weekly job pushes to main. The workflow file disagrees. See the next source.
- `.github/workflows/weekly-activity.yml` lines 1 to 16. The job opens a pull request and does not push to main.
- `src/content/schema.ts` lines 45 to 66. A project entry is page content and Evidence. It is not an account.
