# ADR 0001: Static Astro site with zero client-side JavaScript

- **Status:** Accepted, amended by [ADR 0007](0007-theme-toggle-script.md) (one 1 KB script for
  the theme toggle)
- **Date:** 2026-12-19

## Context

The site is a personal hub of pages, projects and writing that changes a few times a month. It
must be fast, accessible, secure by default and cheap to run for years, maintained by one person
in spare time.

## Decision

- Build with **Astro 7** in fully static mode (`output: 'static'`), with TypeScript at its
  strictest settings and Tailwind CSS 4 for styling.
- Ship **no client-side JavaScript**. Interactivity that HTML and CSS can provide (links,
  `<details>`, CSS transitions) is enough for V1.
- Emit **external stylesheets only** (`build.inlineStylesheets: 'never'`), with no inline
  styles, so the Content-Security-Policy can be `script-src 'none'; style-src 'self'`.
- Enforce both rules automatically with `scripts/audit-dist.ts`.

## Consequences

- Pages are small and fast. There is no hydration, and there is almost nothing to attack or
  keep patched in the browser.
- Features that need JavaScript (search, a theme toggle, analytics) require a new ADR that
  states the size budget and the CSP change.
- Alternatives considered: Next.js (ships React, overkill for static content), Hugo (fast but
  weaker typing for content), Eleventy (viable, but less structured content validation).
