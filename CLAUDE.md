# CLAUDE.md

Guidance for Claude Code in this repository. The docs in `docs/` are the source of truth; this
file points to them and lists the rules that matter most.

## Project

Personal bilingual website (English at `/`, Vietnamese at `/vi/`). Static Astro site with
TypeScript, Tailwind 4 and Markdown content, served as Cloudflare Workers static assets. The
repository is **public**.

## Commands

Node version: `.nvmrc` (24).

| Command                  | What it does                                                                              |
| ------------------------ | ----------------------------------------------------------------------------------------- |
| `npm run dev`            | Development server                                                                        |
| `npm run validate`       | Everything CI runs: format check, lint, `astro check`, tests, content check, build, audit |
| `npm run test`           | Unit tests (`node --test`, files in `tests/`)                                             |
| `npm run build`          | Static build into `dist/`                                                                 |
| `npm run audit`          | Checks `dist/`: CSP rules, internal links, SEO tags, scripts, budgets (after a build)     |
| `npm run check:worker`   | Validates `wrangler.jsonc` without deploying                                              |
| `npm run preview:worker` | Serves `dist/` through the Workers asset router (headers, 404, trailing slashes)          |
| `npm run format`         | Prettier                                                                                  |

Run `npm run validate` before opening a pull request. There is no deploy script: Workers Builds
deploys `main` and builds a preview for each branch.

## Where things are

- [docs/architecture.md](docs/architecture.md): source layout, languages, security model, quality gates.
- [docs/conventions.md](docs/conventions.md): code, styling, client-side JavaScript, dependencies, git.
- [docs/content-guide.md](docs/content-guide.md): voice, privacy, two languages, content file formats.
- [docs/design-system.md](docs/design-system.md): tokens, typography, components, themes, motion.
- [docs/deployment.md](docs/deployment.md): Workers Builds, previews, domain, rollback.
- [docs/adr/](docs/adr/): decisions. Changing one of them needs a new ADR.

## Rules that are easy to break

**Content**

- Never invent content: no employment history, achievements, certifications, metrics,
  credentials or contact details. Every factual claim must come from the site owner.
- Never name the employer or publish internal systems, architecture, team details or anything
  not cleared for publication. Use the approved role description in the content guide.
- Never present unfinished work as finished; project status must be honest.
- Never commit placeholder or sample content. Unfinished writing goes in the git-ignored `drafts/`.
- Both languages are required for pages, projects and interface text.

**Code**

- Copy lives in `src/i18n/ui.ts` or `src/content/`, never hard-coded in components or views.
- Pages in `src/pages/` stay thin; content is read only in `src/data/`.
- Modules in `src/i18n/` and `src/lib/` do not import the Astro runtime and use `.ts` extensions.
- No inline styles, `style=` attributes, `define:vars` or `data:` URLs: the CSP forbids them and
  the audit fails.
- The only client script is `public/theme.js` (1 KB gzip budget, ADR 0007). Any other script
  needs a new ADR.
- Astro drops whitespace across line breaks: write `{' '}` where a space matters.
- Use design tokens from `src/styles/global.css`; check changes in both themes at `/styleguide/`
  (dev and preview builds only).

**Process**

- No new runtime dependency, paid service, backend, database or SSR without an explained need
  and the owner's approval.
- Exact dependency versions; never `npm audit fix --force`.
- Never commit secrets, credentials or personal contact details.
- Work on a short-lived branch, one pull request per change, Conventional Commits, squash merge.
  Merge only with the owner's explicit approval.
- Commits use the GitHub noreply email address.
- The site stays `noindex` until launch; removing it needs explicit approval.
