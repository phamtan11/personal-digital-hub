# Conventions

## Code

- **Formatting and lint** are automatic: `npm run format` and `npm run lint`. Don't argue with
  Prettier.
- **TypeScript** uses the strictest settings, plus `erasableSyntaxOnly`: no `enum`, `namespace`
  or parameter properties, so `.ts` files run directly under Node's type stripping.
- **Pure modules** (`src/i18n/`, `src/lib/`) import nothing from the Astro runtime (the schema
  library `astro/zod` and type-only imports are fine) and use explicit `.ts`
  extensions in relative imports. That keeps them testable with `node --test` and importable
  from `scripts/`.
- **Pages are thin.** A file in `src/pages/` (or `src/pages/vi/`) only renders a view with a
  fixed `locale`. Logic and markup live in `src/views/` and `src/components/`. Routes that
  depend on content take their `getStaticPaths` from `src/data/`.
- **Content is read in `src/data/`**, the only place that calls `getCollection` or `getEntry`.
  Views and components ask it, so what exists is decided in one place.
- **No hard-coded copy** in components or views. Interface strings go in `src/i18n/ui.ts` (both
  languages, enforced by types). Long-form text goes in `src/content/`. The style guide
  (`src/styleguide/`) is the exception: it is an internal tool, in English only.
- **Whitespace in templates.** Astro 7 drops whitespace that spans a line break, following JSX
  rules. Where a space between text and an element matters, write it as `{' '}`.
- **Naming:** components, views and layouts are `PascalCase.astro`; modules are
  `kebab-case.ts` or a single word; content files are `kebab-case.md`.

## Styling

- Use Tailwind utilities with tokens from `@theme` in `src/styles/global.css`. Add a token
  rather than hard-coding a colour or font. The tokens and rules are described in
  [design-system.md](design-system.md). Check changes in the style guide (`/styleguide/`).
- **No inline styles:** no `style=""` attributes and no `define:vars`. The Content-Security-Policy
  forbids them and the dist audit fails on them. Component `<style>` blocks are fine, because
  they compile to the external stylesheet.
- **Where classes are found.** Tailwind generates utilities only from the markup folders listed
  with `@source` in `global.css` (components, layouts, pages, styleguide, views). A class
  written anywhere else is not generated.
- **Accessibility** is part of done: semantic elements, one `<h1>` per page, visible focus, text
  contrast of at least 4.5:1, touch targets of at least 24 px (44 px in navigation), and
  status never conveyed by colour alone.

## Client-side JavaScript

The only script is `public/theme.js`, the theme toggle, within 1 KB gzip
([ADR 0007](adr/0007-theme-toggle-script.md)). Adding any other client script (including an
Astro island) requires an ADR that explains the need, its size, and the CSP change.

## Dependencies

- Versions are exact (`.npmrc` sets `save-exact`), and `package-lock.json` is committed.
- **A new runtime dependency needs a justification** in its pull request: what it does that a
  few lines of code cannot.
- Dependabot opens grouped updates monthly. **TypeScript 7 is held back** until
  `@astrojs/check` (TS ^5 / ^6) and `typescript-eslint` (< 6.1) support it. `@types/node` stays
  on the major version that matches `.nvmrc`.
- Use `eslint-plugin-jsx-a11y-x`, not `eslint-plugin-jsx-a11y`. The latter does not support
  ESLint 10, and `eslint-plugin-astro` loads either one.

## Git

- `main` is always deployable. Work happens on short-lived branches (`phase/2-design-system`,
  `content/about-page`, `fix/...`), with one pull request per change. Squash-merge into `main`.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/):
  `feat:`, `fix:`, `content:`, `docs:`, `chore:`, `ci:`.
- Commits use the GitHub **noreply** email address, never a personal one. It is set for this
  repository with `git config user.email`.
- Every pull request completes the privacy checklist in the template. The repository is public.
