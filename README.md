# personal-digital-hub

Source for **[tanpk.id.vn](https://tanpk.id.vn)**, the personal site of Tan Pham (Tân Phạm),
Engineering Manager · Data & AI Engineering.

> **Status: foundation (milestone M1).** The site is not launched yet: every response carries
> `X-Robots-Tag: noindex` until launch. Roadmap and quality bar: [docs/plan-v1.md](docs/plan-v1.md).

## Principles

- **Static-first.** Plain HTML and CSS served from a CDN, with **zero client-side JavaScript**.
- **Bilingual.** English at `/`, Vietnamese at `/vi/`, with the same paths in both languages.
- **Content in Git.** Markdown and YAML files; no CMS, no database, no backend.
- **Small and checked.** Few dependencies at exact versions, and automated quality gates on every change.

## Quick start

Requirements: **Node.js 24 LTS** (see [.nvmrc](.nvmrc)) and npm 11.

```sh
npm ci
npm run dev        # http://localhost:4321
```

Before opening a pull request, run everything CI runs:

```sh
npm run validate
```

## Scripts

| Script                                    | What it does                                                         |
| ----------------------------------------- | -------------------------------------------------------------------- |
| `npm run dev`                             | Development server with hot reload                                   |
| `npm run build`                           | Static build into `dist/`                                            |
| `npm run preview`                         | Serves `dist/` locally                                               |
| `npm run check`                           | Type-checks `.astro` and `.ts` files                                 |
| `npm run lint`                            | ESLint, including accessibility rules for templates                  |
| `npm run format` / `npm run format:check` | Prettier                                                             |
| `npm test`                                | Unit tests with Node's built-in test runner                          |
| `npm run validate:content`                | Bilingual content rules (see [content guide](docs/content-guide.md)) |
| `npm run audit`                           | Checks the built HTML: metadata, links, no JS, no inline styles      |
| `npm run validate`                        | All of the above, in CI order                                        |

## Project structure

```text
.github/        CI workflow, Dependabot, pull request template
docs/           Architecture, deployment, conventions, content guide, ADRs, plan
public/         Files served as-is: _headers, _redirects, favicon, robots.txt
scripts/        validate-content.ts (before build), audit-dist.ts (after build)
src/
  i18n/         Locale config, interface strings, pure path helpers
  integrations/ Build hooks (localized 404 pages)
  layouts/      Document shell: metadata, header, language switcher
  lib/          Site-wide constants
  pages/        Thin route files: one per page and language (pages/vi/ for Vietnamese)
  styles/       Tailwind entry point and design tokens
  views/        Page bodies shared by both languages
tests/          Unit tests for the pure helpers
```

## Documentation

- [Architecture](docs/architecture.md): how the site is built, and the quality gates
- [Deployment](docs/deployment.md): Cloudflare Pages, DNS, domain and launch steps
- [Content guide](docs/content-guide.md): voice, privacy rules and the bilingual workflow
- [Conventions](docs/conventions.md): code, Git and dependency rules
- [Architecture decision records](docs/adr/)
- [V1 plan](docs/plan-v1.md)

## Telemetry

Astro collects anonymous usage data by default. CI turns it off. To turn it off on your machine,
run `npx astro telemetry disable`.

## License

The code is released under the [MIT License](LICENSE). The site's written content and images
(including everything under `src/content/` and `public/og/` once they exist) are © Tan Pham,
all rights reserved, and are not covered by the MIT License.
