# Architecture

The site is a set of static HTML and CSS files, built by Astro and served as Cloudflare
Workers static assets.
There is no server code and no database. The only client-side JavaScript is one 1 KB script for
the light/dark toggle ([ADR 0007](adr/0007-theme-toggle-script.md)). The decisions behind this
are recorded in [adr/](adr/).

## How a change reaches the site

```text
edit Markdown / code ──► pull request ──► GitHub Actions: npm run validate + link check
                               │
                               └──────► Workers Builds: npm run build, wrangler preview ──► preview URL
merge to main ─────────────────────────► Workers Builds: npm run build, wrangler deploy ──► tanpk.id.vn
```

GitHub Actions only validates (including a `wrangler deploy --dry-run` of `wrangler.jsonc`).
Cloudflare Workers Builds builds and deploys through its own Git integration, so no deployment
secrets exist in this repository or in GitHub. `wrangler.jsonc` describes an assets-only Worker
(no script); see [deployment](deployment.md) and [ADR 0006](adr/0006-workers-static-assets.md).

## Source layout and responsibilities

| Path                | Responsibility                                                                                                                                                                                                                                                                                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/pages/`        | Routes only. Each file is a few lines that render a view with a fixed `locale`. `[page].astro` builds one route per core page (About, Now, Contact) whose content exists; `projects/[...slug].astro` builds `/projects/` and one page per project once a project exists; `blog/[...slug].astro` does the same for blog posts. Vietnamese routes live in `src/pages/vi/`. |
| `src/views/`        | The body of each page, shared by both languages. A view takes `locale` and never hard-codes copy.                                                                                                                                                                                                                                                                        |
| `src/layouts/`      | The document shell: `<html lang>`, metadata (through `components/Seo.astro`), font preloads, skip link, header, footer.                                                                                                                                                                                                                                                  |
| `src/i18n/`         | `config.ts` (locales), `ui.ts` (interface strings, type-checked for parity), `utils.ts` (pure path helpers, hreflang alternates, language-switch targets), `format.ts` (dates and months).                                                                                                                                                                               |
| `src/content/`      | Content as Markdown/YAML; layout and formats in the [content guide](content-guide.md). Collections are declared in `src/content.config.ts`.                                                                                                                                                                                                                              |
| `src/data/`         | The one module that reads content collections (`astro:content`): entries for the views, and which pages exist.                                                                                                                                                                                                                                                           |
| `src/styles/`       | Design tokens (`@theme` in `global.css`), fonts and prose styles. See [design system](design-system.md).                                                                                                                                                                                                                                                                 |
| `src/lib/`          | Pure modules: site constants and public profiles, content schemas, project rules (order, status track, links), blog rules (order, language versions, reading time), navigation, JSON-LD builders, sitemap rendering, the Markdown code-block plugin, HTML tag reading, colour helpers.                                                                                   |
| `src/components/`   | Shared building blocks: header, footer, language switcher, sections, prose wrapper, profile links, and the project panel, motif, spec strip, status badge and status track.                                                                                                                                                                                              |
| `src/integrations/` | Build hooks. `localized-not-found.ts` moves `vi/404/index.html` to `vi/404.html` so the nearest-404 rule serves it for unknown `/vi/*` URLs. `styleguide.ts` adds `/styleguide/` in dev and preview builds only. `sitemap.ts` writes `sitemap.xml`.                                                                                                                      |
| `public/`           | Served as-is: `_headers` (security headers), `_redirects`, `favicon.svg`, `robots.txt`, `og/` (social cards).                                                                                                                                                                                                                                                            |
| `scripts/`          | `validate-content.ts` (content layout and bilingual rules, before the build), `audit-dist.ts` (checks the build output), `og/` (social card templates).                                                                                                                                                                                                                  |

Pure modules (`src/i18n/*.ts`, `src/lib/*.ts`) import nothing from the Astro runtime (only the
schema library `astro/zod`), so the same code runs in the build, in `node --test` and in the
scripts. `src/data/` is their Astro-dependent counterpart: views and components get content
from it and never query collections themselves.

## Languages

English is served at `/` and Vietnamese at `/vi/`, with identical path segments
(`/projects/x/` ↔ `/vi/projects/x/`). Every page declares its language in `<html lang>`, a
canonical URL, and `hreflang` alternates for each language it exists in plus `x-default`
(English where it exists). The language switcher links to the same page in the other
language; for a blog post that is not translated, it links to that language's blog index. There
is no automatic redirect based on the browser's language. See
[ADR 0002](adr/0002-i18n-url-scheme.md).

## Pages follow their content

A page is built only when its content exists. `src/pages/[page].astro` asks `src/data/` which
core pages have a Markdown file and creates a route for each. The navigation, the home page's
links and its Now section use the same answer. An unwritten page is therefore never linked, and
no placeholder page is published. Once a core page exists in one language, `validate-content.ts`
requires it in the other.

Projects follow the same rule. `src/pages/projects/[...slug].astro` builds the projects index
and one page per project only when `src/content/projects/` has an entry; until then neither
the pages nor the "Projects" navigation item exist. The home page's Building section lists the
projects marked `featured`, and is left out when there are none.

The blog too: `src/pages/blog/[...slug].astro` builds the index in both languages once one post
exists, and a page for each post in the languages it is written in
([ADR 0008](adr/0008-blog.md)).

## Search and sharing

- **`components/Seo.astro`** writes each page's metadata:
  - title and description;
  - canonical URL and `hreflang` alternates;
  - Open Graph tags (title, description, URL, locale, image), with `article:*` dates on blog posts;
  - JSON-LD.

  Pages that must stay out of search results (404, style guide) get `noindex` instead of a
  canonical URL.

- **Social cards:** `public/og/default-{en,vi}.png` (1200 × 630). They are rendered from
  templates in `scripts/og/`, with the command in its README.
- **JSON-LD** (`src/lib/structured-data.ts`):
  - the home page has `WebSite` and `Person` (job title only, never an employer);
  - About has a `ProfilePage` whose main entity is that `Person`;
  - `Person.sameAs` lists the public profiles in `src/lib/site.ts`, once they are set;
  - blog posts have a `BlogPosting`.
- **`sitemap.xml`** is written after the build from the pages' own canonical and `hreflang`
  tags (`src/integrations/sitemap.ts`), so it cannot disagree with them. `robots.txt` points
  to it.

## Security model

- **One external script, no inline code.** The only script is `/theme.js` (the theme toggle,
  [ADR 0007](adr/0007-theme-toggle-script.md)); there are no inline scripts or styles. This makes
  a very strict Content-Security-Policy possible (`script-src 'self'; style-src 'self'`), set in
  `public/_headers`. `audit-dist.ts` fails the build output if any other `<script>` (except
  JSON-LD data), a `<style>` or a `style=""` appears.
  Markdown code blocks are therefore highlighted with Prism, which marks tokens with classes.
  Astro's default highlighter, Shiki, writes inline colours that the policy would block.
- **Other headers:** `nosniff`, a strict referrer policy, a restrictive `Permissions-Policy`,
  `frame-ancestors 'none'`, and HSTS on a ramp (see [deployment](deployment.md)).
- **No secrets.** The build needs none. GitHub secret scanning with push protection is enabled
  on the repository.
- **Supply chain.** Exact dependency versions, a committed lockfile, GitHub Actions pinned to
  commit SHAs, and monthly Dependabot updates.

### Known advisories

`npm audit` reports moderate advisories in `css-what`, reached through `astro → svgo →
css-select`. `svgo` only optimises this repository's own SVG files at build time, so no
untrusted CSS reaches it. npm's suggested "fix" is a downgrade to Astro 5, so this is accepted
until Astro ships an updated `svgo`; Dependabot will pick that up.

## Quality gates

Every pull request must pass `npm run validate` and the link check in CI:

1. **Formatting and lint:** Prettier, ESLint (TypeScript strict rules and template accessibility rules).
2. **Types:** `astro check` over `.astro` and `.ts` files; TypeScript strictest settings.
3. **Unit tests:** `node --test` over the pure helpers.
4. **Content rules:** `validate-content.ts` fails if:
   - a core page, the home data or a project is missing a language;
   - a file is outside the content layout;
   - a name is not kebab-case;
   - a date is impossible.

   It warns about untranslated blog posts, a stale Now page (over 90 days) and translations whose
   heading structure differs. Field values are checked by the schemas during the build.

5. **Build**, then **output audit** (`audit-dist.ts`). Every page must have:
   - the correct `<html lang>`, exactly one `<title>` and `<h1>`, and a meta description;
   - an absolute canonical URL, and Open Graph tags whose URL matches it and whose image exists;
   - reciprocal `hreflang` alternates for every language the page exists in, plus `x-default`;
   - JSON-LD that parses and never contains `worksFor`, `affiliation` or `alumniOf`.

   Internal links must resolve and keep the trailing slash. The only `.js` file allowed in
   `dist/` is `theme.js` (at most 1 KB gzipped), loaded once per page from `<head>`.
   All CSS together must stay within 20 KB gzipped, and every `url()` it references must exist.
   Each preloaded font must be one the CSS uses. The style guide and draft posts must not be
   in the build. `sitemap.xml` must list exactly the indexable pages.

6. **Links:** `lychee --offline --include-fragments` over `dist/`.

**Performance budgets:** JavaScript only `/theme.js`, at most 1 KB gzipped; CSS ≤ 20 KB
gzipped; at most 4 font files on first view for plain text (italic and bold add files only where
used; see [design system](design-system.md#font-loading)); and images through `astro:assets`. The release checklist (Lighthouse, axe, real devices,
security headers) is in [plan-v1.md](plan-v1.md#5-quality-bar-good-enough-made-measurable).

## Deliberately not included

React or other client frameworks, a CMS, a database, server functions, analytics, comments,
site search, a dark-mode toggle, end-to-end or visual-regression tests. Each can be added
later through an ADR if a real need appears.
