# TANPK Personal Digital Hub — V1 Plan (rev. 2, consolidated)

> **Status:** approved 2026-12-19. Milestone M1 (foundation) is complete. This is the plan as approved, lightly edited for publication. Changes to these decisions are recorded as ADRs in [adr/](adr/).

## Context

Tan Pham wants a long-term personal digital hub at https://tanpk.id.vn. It should present Tan's identity, philosophy, projects and writing. It is a durable foundation for a future ecosystem of subdomain apps, not a CV site. Rev. 1 of this plan was reviewed and every open decision has been answered. Rev. 2 consolidates those decisions, fixes toolchain facts verified on 2026-12-19, and defines an explicit **quality bar**, so "done" is measurable rather than a matter of taste. This is a greenfield build.

## 1. Locked decisions

| Area        | Decision                                                                                                                                                                                                                                                                                                   |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Identity    | Wordmark `TANPK`. Name: "Tan Pham" (EN) / "Tân Phạm" (VI). Hero: _Engineering Manager · Data & AI Engineering_                                                                                                                                                                                             |
| Employer    | EN: "Engineering Manager working in Data Engineering, with a focus on Finance and Banking domains." VI: "Engineering Manager trong lĩnh vực Data Engineering, tập trung vào mảng Tài chính và Ngân hàng." The employer is never named; JSON-LD has `jobTitle` and no `worksFor`                            |
| Languages   | **English default at `/`, Vietnamese at `/vi/`**, with identical path segments. Home, About, Now, Contact and the projects must exist in both languages (the build fails otherwise). A note may publish in one language first (CI warns). The language switcher is visible on every page. No auto-redirect |
| Hosting     | **Cloudflare Pages** (Git integration) + Cloudflare DNS. Free tier. _Superseded on 2026-12-20 by Workers static assets: see [ADR 0006](adr/0006-workers-static-assets.md)._                                                                                                                                |
| Repo        | Public `personal-digital-hub` on GitHub. No secrets, personal data, internal content or unapproved documents                                                                                                                                                                                               |
| Projects    | Warren Buffer AI, GitHub Radar, AI Engineering Hub. Statuses: Exploring · In progress · Experimental · Completed · Paused. Warren Buffer AI = **Exploring**, with "not investment advice" and "not affiliated with Warren Buffett / Berkshire Hathaway" notes                                              |
| Contact     | GitHub + LinkedIn only. No email in V1                                                                                                                                                                                                                                                                     |
| Launch gate | All pages live **plus 2 real notes written by Tan** before `noindex` is removed                                                                                                                                                                                                                            |
| Copywriting | Facts are collected as bullets → drafted in EN + VI → rewritten by Tan in Tan's own voice. Every claim must be traceable to Tan's input                                                                                                                                                                    |
| Analytics   | None in V1                                                                                                                                                                                                                                                                                                 |
| Other       | Section label "Notes" (`/notes`, VI "Ghi chép"). No photo, no CV download. Dark mode follows the system setting (no toggle). Code MIT; content all rights reserved                                                                                                                                         |

## 2. Verified toolchain (npm registry, 2026-12-19)

| Package                                                        | Pin                    | Why                                                                                                 |
| -------------------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------- |
| astro                                                          | 7.5.x                  | Requires Node ≥ 22.23.4                                                                             |
| tailwindcss, @tailwindcss/vite                                 | 4.3.x                  | Tokens in CSS `@theme`                                                                              |
| @astrojs/sitemap / @astrojs/rss / @astrojs/check               | 3.7.x / 4.0.x / 0.9.x  |                                                                                                     |
| **typescript**                                                 | **6.0.x, not 7.x**     | `@astrojs/check` allows only TS ^5‖^6; `typescript-eslint` needs < 6.1                              |
| eslint + eslint-plugin-astro + typescript-eslint               | 10.x / 3.2.x / 8.76.x  |                                                                                                     |
| **eslint-plugin-jsx-a11y-x**                                   | 0.2.x                  | The classic `eslint-plugin-jsx-a11y` does not support ESLint 10; plugin-astro accepts the `-x` fork |
| prettier + prettier-plugin-astro + prettier-plugin-tailwindcss | 3.10.x / 1.1.x / 0.8.x |                                                                                                     |
| @fontsource-variable/newsreader, @fontsource/be-vietnam-pro    | latest                 | Self-hosted fonts bundled into external CSS (CSP-clean; see §4)                                     |

- **Exact versions in `package.json`; `package-lock.json` committed.** Runtime deps are limited to astro, sitemap, rss, tailwind and the two font packages.
- **Node 24 LTS is required** (Astro 7 needs Node ≥ 22.23.4). `.nvmrc` = `24`, which Cloudflare Pages also reads.

## 3. Architecture

- **Static output only.** `output: 'static'`, `build.format: 'directory'`, `trailingSlash: 'always'` (matches how Pages serves `x/index.html` with no redirect hop), `build.inlineStylesheets: 'never'`.
- **0 KB browser JavaScript.** Enforced by the dist audit. Any future exception needs an ADR.
- **Routing.** Thin per-locale route files call shared view components:
  - `src/pages/about.astro` and `src/pages/vi/about.astro` are about 3 lines each, passing `locale` to `src/views/AboutView.astro`.
  - This follows Astro's documented i18n folder convention: no catch-all magic and no duplicated logic.
  - `i18n: { defaultLocale: 'en', locales: ['en','vi'], routing: { prefixDefaultLocale: false } }`.
- **Interface strings.** `src/i18n/ui.ts` uses `en` as the source; `vi` is typed `Record<keyof typeof en, string>`, so a missing key is a type error.
- **Pure helpers.** `src/i18n/utils.ts` (`localizePath`, `alternatesFor`) and `src/lib/*` hold no Astro imports, so they are unit-testable with `node --test` (Node 24 type stripping, `erasableSyntaxOnly: true`, explicit `.ts` import extensions).
- **Markdown only.** MDX is added only when a note needs a component. No remark/rehype plugins: Astro 7's new Markdown pipeline no longer bundles them. Reading time is computed from `entry.body` word count.
- **CSP entirely in `public/_headers`.** No inline script or style anywhere (the audit enforces this), so hashing is unnecessary:
  `default-src 'none'; script-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests`
  Plus `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, a minimal `Permissions-Policy`, and HSTS ramped 1 day → 6 months (no `includeSubDomains` or `preload` in V1).
- **Preview hosts never indexed.** `_headers` rules `https://:project.pages.dev/*` and `https://:version.:project.pages.dev/*` → `X-Robots-Tag: noindex`. Until launch, `noindex` is applied site-wide.
- **Localized 404.** Pages serves the nearest `404.html`, so `/vi/404.html` covers `/vi/*`. Verify the emitted path in M1; if Astro emits `vi/404/index.html`, a post-build rename in `scripts/` fixes it.
- **Subdomain policy (ADR-005).** One subdomain = one independently deployed app with its own repo and project. The hub links to an app only via `links.live` once the app exists. The apex sets no cookies; future app cookies are scoped to their own subdomain. Paths `/warren`, `/radar` and `/ai` are reserved for future `_redirects`. No `blog`, `lab` or `docs` subdomains: writing stays on the apex.

### Content model (`src/content.config.ts`, Zod)

```
home/{en,vi}.yaml           hero, focus[4], principles[6] (title + one sentence), cta labels
pages/{en,vi}/{about,now,contact}.md     now.md requires updatedAt
projects/<slug>/meta.yaml   status, featured, order, startedAt (YYYY-MM), updatedAt, stack[], links{repo?,live?,docs?} (public URLs only), disclaimers[]?
projects/<slug>/{en,vi}.md  name, summary (≤160), problem, objectives[], learnings[]? + optional body
notes/{en,vi}/<slug>.md     title, description, publishedAt, updatedAt?, category (5 fixed), draft
```

- Language-neutral data (status, stack, dates, links) is stored once.
- A file with the same name in both language folders is a translation pair.
- Drafts are excluded from production builds. Unfinished drafts live in a git-ignored `drafts/` folder (not backed up by Git — accepted trade-off of a public repo).

### Repository layout

```
.github/        workflows/ci.yml · dependabot.yml (monthly, grouped) · pull_request_template.md (privacy checklist)
docs/           architecture.md · deployment.md · content-guide.md (voice + privacy) · conventions.md · plan-v1.md · adr/0001–0005
public/         _headers · _redirects · favicon.svg · og/default-{en,vi}.png
scripts/        validate-content.ts · audit-dist.ts
src/            components/ · layouts/ · views/ · pages/ (+ pages/vi/) · content/ · content.config.ts · i18n/ · lib/ · styles/
tests/          *.test.ts (node:test)
root            astro.config.mjs · tsconfig.json · eslint.config.js · .prettierrc · .editorconfig · .gitignore · .nvmrc · .env.example · README.md · LICENSE
```

ADRs: 0001 static Astro + zero JS · 0002 i18n URL scheme and parity rules · 0003 Cloudflare Pages (revisit only if the hub needs server code) · 0004 content model · 0005 subdomain policy.

## 4. Design system

_Superseded on 2026-12-20 by the Editorial Tech redesign (dark only, muted amber accent, Bricolage Grotesque headings): see [design system](design-system.md). The section below is the original plan._

- **Direction.** An editorial notebook combined with an engineering datasheet. Identity comes from typography, hairline rules, precise metadata and visible dates; no imagery is needed.
- **Fonts.** Newsreader (variable serif) for headings, Be Vietnam Pro (400/500/600) for body and interface, and the system monospace stack for metadata.
  - Subsets: latin, latin-ext, vietnamese, imported in `global.css` so they bundle into external CSS.
  - Preload the body-font Latin file. Use `font-display: swap` with metric-matched fallbacks (CLS ≈ 0).
  - If either font fails the Vietnamese glyph test, the fallback is Source Serif 4 / Inter.
- **Colour.** Warm paper background (~#FAF9F6) and ink text (~#1C1B19), with hairlines and a muted secondary text colour.
  - One accent on under 5% of the surface. Two candidates, cinnabar (~#B0412E) and deep ink-blue, are shown side by side in the P2 style guide, and Tan picks one.
  - A dark theme via `prefers-color-scheme`.
  - Status is always shown as a text label plus a glyph, never by colour alone.
- **Signature devices.**
  - Margin section labels (`01 FOCUS`) on desktop.
  - A project datasheet (key/value with hairline rules).
  - A status progress track (Exploring → In progress → Completed).
  - Large numbered principles in the serif.
  - "Updated" dates throughout, and a footer colophon with the build date and commit hash.
- **Layout.**
  - Desktop: 12 columns, max ~1120px, a prose measure of 65–72ch, projects as full-width rows (not a card grid).
  - Mobile: a single column; the nav wraps to two lines (no hamburger, no JS); labels sit above sections; datasheets stack; tap targets ≥ 44px.
- **Motion.** Link underline transitions plus an optional CSS `@view-transition` cross-fade. Both respect `prefers-reduced-motion`.
- **Banned.** Hero images, avatars, skill bars, logo walls, icon grids, typing effects, gradients and glassmorphism.

### Page structures

- **Home:** hero (name, positioning, employer line, 2 text links) → Focus (Data · AI · Engineering · Leadership, one line each) → Building (3 project rows) → What I believe (01–06) → Now excerpt with date → Recent notes.
- **About:** intro → background (kinds of problems, never internals) → journey (3–5 undated chapters) → "Work with daily" vs "Actively learning" → engineering philosophy → leadership philosophy → learning direction → the vision sentence as the close.
- **Projects / project page:** a header with status and real links only → datasheet → Problem → Objectives → Approach? → Learnings? → What's next → disclaimers. Empty optional sections are not rendered.
- **Notes / note page:** list with date, category, language badge and reading time; the note page shows dates, the translation link or a "translation coming" message, and RSS per language.
- **Now:** "Updated {date}" plus Learning · Building · Professional direction · Exploring, under 300 words.
- **Contact:** GitHub, LinkedIn, and one paragraph on what Tan is happy to discuss.

## 5. Quality bar ("good enough" made measurable)

**Automated on every PR (CI must be green to merge).** `npm run validate` runs the following:

1. `prettier --check`, `eslint` (including accessibility rules), `astro check` (types + content schemas), `node --test`.
2. `astro build`.
3. `validate-content.ts`:
   - **Fails** when a core page or project lacks EN or VI.
   - **Warns** on untranslated notes, Now older than 90 days, or a heading-structure mismatch between EN/VI pairs.
4. `audit-dist.ts`. Every HTML page must have:
   - `<html lang>`, one `<h1>`, a title and a meta description;
   - an absolute canonical URL with trailing slash and reciprocal `hreflang` + `x-default`;
   - `og:title/description/image/url`.
     It also checks that there is no `<script>`, `<style>` or `style=` attribute, that **`dist` contains no `.js` file**, and that no draft slug appears.
5. `lychee --offline dist` for internal links.

**Performance budgets.** JS 0 KB · CSS ≤ 20 KB gzip · ≤ 4 font files on first view · images through `astro:assets` (AVIF/WebP).

**Release gate (P7; manual + tools, both languages):**

- Lighthouse (mobile) ≥ 95 in all four categories for Home, About, a project page and a note.
- axe: 0 violations. A keyboard-only walkthrough passes, with focus visible everywhere.
- Device checks:
  - iPhone Safari, Android Chrome, and desktop Chrome/Firefox/Safari;
  - widths 360 / 768 / 1280 / 1920;
  - 200% zoom;
  - dark mode;
  - the Vietnamese glyph string `ắ ằ ẳ ẵ ặ ấ ầ ẩ ẫ ậ ế ề ể ễ ệ ố ồ ổ ỗ ộ ớ ờ ở ỡ ợ ứ ừ ử ữ ự`.
- securityheaders.com grade A. Google Rich Results Test is valid for the `Person`, `WebSite` and `BlogPosting` JSON-LD. The LinkedIn Post Inspector shows correct link previews.
- Content:
  - every claim traceable to Tan's bullets;
  - the privacy checklist passes;
  - the 5-second test with 2–3 people;
  - **all content reviewed against any applicable policies on outside activities and public writing**.
- `curl -sI` on the canonical URLs returns 200 with no redirect hop and the expected headers. No Cloudflare-injected scripts are present.

## 6. Roadmap (one PR per phase; each deployed to a preview; merged only when its acceptance passes)

| Phase                                   | Size        | Delivers                                                                                                                                                                                                                                             | Acceptance highlights                                                                                                                                                      |
| --------------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **P0 Prerequisites**                    | Tan, ~1–2 h | Node 24 LTS installed. Cloudflare account, `tanpk.id.vn` zone added (`id.vn` is on the Public Suffix List; turn off registrar DNSSEC → switch NS). The empty repo `phamtan11/personal-digital-hub` is created later, at the end of M1, with approval | `node -v` ≥ 24; `dig NS tanpk.id.vn` → Cloudflare; zone Active                                                                                                             |
| **P1 Foundation = M1**                  | S           | See §7                                                                                                                                                                                                                                               | See §7                                                                                                                                                                     |
| **P2 Design system**                    | M           | Tokens, fonts, Header/Footer/LanguageSwitch/SectionLabel, layouts, `prose.css`, light/dark themes, localized 404s, a dev-only `/styleguide` with both accent candidates                                                                              | Glyph test passes; contrast ≥ 4.5:1 (body) and ≥ 3:1 (large) in both themes; keyboard nav + skip link; 360–1920 widths clean; still 0 JS                                   |
| **P3 Content + i18n + SEO plumbing**    | M           | Collections and schemas, i18n helpers with unit tests, `<Seo>`, JSON-LD builders, sitemap, `validate-content` and `audit-dist` fully active                                                                                                          | Broken frontmatter fails the build with a clear message; switcher maps equivalents (untranslated → locale index + notice); hreflang reciprocal; sitemap lists both locales |
| **P4 Core pages** (needs Tan's bullets) | M           | Home, About, Now, Contact in EN + VI: bullets → drafts → Tan's edit pass                                                                                                                                                                             | No unsourced claims; privacy checklist; parity passes; 5-second test                                                                                                       |
| **P5 Projects** (needs project facts)   | S–M         | Index, detail template, status track, datasheet, 3 projects EN + VI                                                                                                                                                                                  | No links to non-existent repos or subdomains; empty sections hidden; Warren Buffer AI disclaimers present                                                                  |
| **P6 Notes + RSS** (needs 2 notes)      | S–M         | List, note template, RSS per locale, build-time code highlighting, 2 seed notes                                                                                                                                                                      | Draft exclusion tested; feeds pass the W3C validator                                                                                                                       |
| **P7 Hardening + launch**               | S           | Final headers, OG images, favicon set, custom domain + `www` → apex Redirect Rule, remove `noindex`, HSTS ramp, sitemap submitted to Google Search Console and Bing                                                                                  | Full release gate (§5) green                                                                                                                                               |

**Content inputs from Tan (can be written during P1–P3):**

- **By P4:**
  - 4–6 career bullets (no dates needed);
  - confirmation of the "work with daily" vs "learning" lists;
  - 2–3 bullets each for engineering and leadership philosophy;
  - current Now items;
  - the topics for the Contact paragraph;
  - GitHub and LinkedIn URLs.
- **By P5, per project:** what exists today, the real stack, status, start month, whether the repo is public, and problem/objective bullets.
- **By P6:** 2 notes, in either language.

## 7. First milestone — M1 Foundation (the first commit)

**Scope**

- **Project:** Astro 7 static project (TS 6 strictest, Tailwind 4 wired) and the full toolchain from §2.
- **npm scripts:** `dev`, `build`, `preview`, `check`, `lint`, `format`, `format:check`, `test`, `validate:content`, `audit`, `validate` (runs all of them).
- **i18n:** config plus a `BaseLayout` with the correct `lang`; placeholder Home in EN and VI ("Tan Pham / Tân Phạm · Engineering Manager · Data & AI Engineering · site in progress"); localized 404s.
- **Validation scripts:** initial versions of `audit-dist.ts` (lang, title, no JS, no inline script/style) and `validate-content.ts` (skeleton).
- **Headers:** `public/_headers` with CSP, security headers, preview-host `noindex` and the pre-launch site-wide `noindex`.
- **CI:** `.github/workflows/ci.yml` runs `npm ci && npm run validate` plus lychee on Node 24; `dependabot.yml`; PR template with the privacy checklist.
- **Docs:** README (purpose, quick start, scripts, structure), `docs/` (architecture, ADRs 0001–0005, deployment, conventions, a content-guide stub, and this plan as `plan-v1.md`).
- **Repo files:** `.env.example` (states that no secrets are required), `.gitignore` (`.env*` except the example, `drafts/`, `dist/`, `.astro/`, `node_modules/`), LICENSE (MIT, with a content note).
- **Git:** `git init`, author email set to the GitHub noreply address for this repo, one clean first commit. **Not pushed.**

**Definition of done**

1. A fresh clone passes `npm ci && npm run validate` locally.
2. `npm run preview`: `/` and `/vi/` render with the correct `lang`, and unknown paths show the localized 404.
3. `find dist -name '*.js'` returns nothing.
4. No secrets or personal data appear in the tree (`git grep` review against the privacy checklist).
5. The docs explain how to run, validate and deploy the project.

**After M1, each needing explicit approval:** create the public GitHub repo and push → Tan connects Cloudflare Pages (build `npm run build`, output `dist`) → CI green on `main` → the preview URL serves headers including `noindex` → attach `tanpk.id.vn` once the zone is Active.

## 8. Top risks

| Risk                                                                      | Mitigation                                                                                      |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Toolchain incompatibilities (TS 7, jsx-a11y with ESLint 10, Node < 22.23) | Pins in §2 are already verified; Node 24 is a P0 prerequisite                                   |
| Slow nameserver change at the .vn registrar                               | Start in P0; M1–P6 run on `*.pages.dev` meanwhile                                               |
| Content goes stale; translations drift                                    | Public "updated" dates; Now-freshness warning; parity checks; language-neutral data stored once |
| Confidential or employer-sensitive disclosure                             | Privacy checklist in every PR; no employer name; policy review in the launch gate               |
| Astro's fast major releases (6 → 7 in 3.5 months)                         | Exact pins, monthly grouped Dependabot, few deps, no remark/rehype plugins                      |
| Fonts lacking Vietnamese glyphs                                           | Glyph test in P2, with named fallbacks                                                          |

**Operating cost:** USD 0 per month. Only the domain renewal at the registrar recurs.

## 9. Verification (end to end)

- **Locally, at every phase:** `npm ci && npm run validate`, then `npm run preview` and spot-check `/`, `/vi/` and the new pages at 360px and 1280px, in light and dark themes.
- **CI:** the GitHub Actions run is green on each PR. The Cloudflare preview URL comes from that PR.
- **Headers and routing:** run `curl -sI <preview>/` and `curl -sI <preview>/vi/about/`, and check:
  - 200 status;
  - CSP, nosniff, Referrer-Policy and `X-Robots-Tag` present;
  - no redirect hop on canonical URLs.
- **Launch:** the §5 release gate, then `curl -sI https://tanpk.id.vn/` (200 + HSTS), `dig NS tanpk.id.vn`, and the sitemap accepted in Search Console.
