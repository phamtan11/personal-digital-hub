# personal-digital-hub

Source for **[tanpk.id.vn](https://tanpk.id.vn)**, the personal site of Tan Pham (Tân Phạm),
Engineering Manager · Data & AI Engineering.

> **Status: content and SEO plumbing (Phase 3).** The site is not launched yet: every response carries
> `X-Robots-Tag: noindex` until launch. Roadmap and quality bar: [docs/plan-v1.md](docs/plan-v1.md).

## Principles

- **Static-first.** Plain HTML and CSS served from a CDN. The only client-side JavaScript is one
  1 KB script for the light/dark toggle.
- **Bilingual.** English at `/`, Vietnamese at `/vi/`, with the same paths in both languages.
- **Content in Git.** Markdown and YAML files; no CMS, no database, no backend.
- **Small and checked.** Few dependencies at exact versions, and automated quality gates on every change.

## Quick start

Requirements: **Node.js 24 LTS** (see [.nvmrc](.nvmrc)) and npm 11.

```sh
npm ci
npm run dev        # http://localhost:4321
```

The style guide, with every design token and component, is at
<http://localhost:4321/styleguide/> while `npm run dev` runs. It is not part of production builds.

Before opening a pull request, run everything CI runs:

```sh
npm run validate
```

## Scripts

| Script                                    | What it does                                                                   |
| ----------------------------------------- | ------------------------------------------------------------------------------ |
| `npm run dev`                             | Development server with hot reload                                             |
| `npm run build`                           | Static build into `dist/`                                                      |
| `npm run preview`                         | Serves `dist/` locally                                                         |
| `npm run check`                           | Type-checks `.astro` and `.ts` files                                           |
| `npm run lint`                            | ESLint, including accessibility rules for templates                            |
| `npm run format` / `npm run format:check` | Prettier                                                                       |
| `npm test`                                | Unit tests with Node's built-in test runner                                    |
| `npm run validate:content`                | Bilingual content rules (see [content guide](docs/content-guide.md))           |
| `npm run audit`                           | Checks the build: metadata, links, sitemap, no JS or inline styles, CSS budget |
| `npm run validate`                        | All of the above, in CI order                                                  |
| `npm run check:worker`                    | Validates `wrangler.jsonc` with a deploy dry run (needs no Cloudflare account) |
| `npm run preview:worker`                  | Serves `dist/` through Cloudflare's asset routing locally (headers, 404s)      |

## Project structure

```text
.github/        CI workflow, Dependabot, pull request template
docs/           Architecture, deployment, conventions, content guide, ADRs, plan
public/         Files served as-is: _headers, _redirects, favicon, robots.txt, og/ social cards
scripts/        validate-content.ts (before build), audit-dist.ts (after build), og/ card templates
src/
  components/   Seo, Header, Footer, LanguageSwitch, Section, SectionLabel, Prose, ProfileLinks
  content/      Pages, projects and notes (Markdown/YAML); see the content guide
  data/         Reads the content collections: entries, and which pages exist
  i18n/         Locale config, interface strings, pure path and date helpers
  integrations/ Build hooks (localized 404 pages, style guide route, sitemap)
  layouts/      Document shell (metadata, skip link, header, footer) and page layouts
  lib/          Pure helpers: site constants, schemas, navigation, JSON-LD, sitemap, Markdown
  pages/        Thin route files per language (pages/vi/ for Vietnamese); [page].astro = core pages
  styleguide/   The style guide page (dev and preview builds only)
  styles/       Design tokens, fonts, base and prose styles
  views/        Page bodies shared by both languages
tests/          Unit tests for the pure helpers and scripts
```

## Documentation

- [Architecture](docs/architecture.md): how the site is built, and the quality gates
- [Design system](docs/design-system.md): tokens, typography, fonts, layout and accessibility rules
- [Deployment](docs/deployment.md): Cloudflare Workers static assets, DNS, domain and launch steps
- [Content guide](docs/content-guide.md): voice, privacy rules and the bilingual workflow
- [Conventions](docs/conventions.md): code, Git and dependency rules
- [Architecture decision records](docs/adr/)
- [V1 plan](docs/plan-v1.md)

## Telemetry

Astro and Wrangler collect anonymous usage data by default. CI turns both off. To turn them off
on your machine, run `npx astro telemetry disable` and `npx wrangler telemetry disable`.

## License

The code is released under the [MIT License](LICENSE). The site's written content and images
(including everything under `src/content/` and `public/og/`) are © Tan Pham,
all rights reserved, and are not covered by the MIT License.

The fonts Bricolage Grotesque and Be Vietnam Pro are installed from npm (Fontsource) and served with the
site under the [SIL Open Font License 1.1](https://openfontlicense.org/).
