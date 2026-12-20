# ADR 0007: One small script for the light/dark theme toggle

- **Status:** Accepted
- **Date:** 2026-12-20
- **Amends:** [ADR 0001](0001-static-astro-zero-js.md) (zero client-side JavaScript)

## Context

The site was dark only, with no client-side JavaScript and a Content-Security-Policy of
`script-src 'none'`. Tan asked for a light/dark toggle. A CSS-only toggle (a checkbox and
`:has()`) works on the current page but cannot remember the choice: the site is static, so there
is no server to set a cookie, and the next page would fall back to the default. Remembering the
choice needs a few lines of JavaScript and `localStorage`. ADR 0001 requires a new ADR for this,
stating the size budget and the CSP change.

## Decision

- Ship **one** script, `public/theme.js`, served from the site itself. It runs in `<head>`
  without `async` or `defer`, so a saved theme applies before the first paint (no flash of the
  wrong theme). It is plain JavaScript, with no dependencies and no build step.
- What it does: apply a saved choice (`localStorage` key `theme`), handle clicks on the header
  toggle (with a cross-fade where view transitions are supported and motion is allowed), and keep
  the button's `aria-pressed` in sync. Nothing else: no tracking, no network requests.
- The default, before any choice, follows the system setting through `light-dark()` colour
  tokens and `color-scheme: light dark`. Without JavaScript the toggle stays hidden and the theme
  still follows the system.
- **Budget:** 1 KB gzip (about 0.8 KB today). Every other rule of ADR 0001 stands: no inline
  scripts, no inline styles, no framework, no islands.
- **CSP:** `script-src 'self'` instead of `'none'`. `'unsafe-inline'` and `'unsafe-eval'` stay
  forbidden.
- `scripts/audit-dist.ts` enforces it: `/theme.js` is the only JavaScript file allowed, within
  budget; every page loads it once, as an external, render-blocking script in `<head>`; any other
  `<script>` (except JSON-LD data) fails the audit.

## Consequences

- Visitors can pick light or dark, and the choice lasts across pages and visits.
- The CSP is slightly less strict: a script from the site's own origin may run. An attacker would
  need to change files in the deployment itself, which would already be a full compromise.
- `theme.js` is not content-hashed, so `public/_headers` serves it with
  `Cache-Control: max-age=0, must-revalidate`: browsers revalidate it (a 304 when unchanged)
  instead of caching a stale copy.
- Any further script still needs its own ADR. Alternatives considered: a CSS-only toggle (cannot
  remember the choice), following the system setting with no toggle (no visitor control), and an
  Astro island (needs a bundle and a framework runtime for one button).
