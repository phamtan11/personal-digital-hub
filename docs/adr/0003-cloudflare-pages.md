# ADR 0003: Host on Cloudflare Pages

- **Status:** Superseded by [ADR 0006](0006-workers-static-assets.md)
- **Date:** 2026-12-19

## Context

The build output is a folder of static files. Cloudflare offers two ways to host it: **Pages**,
and **Workers with static assets**, which Cloudflare now recommends for new projects that need
server code.

## Decision

Host on **Cloudflare Pages** with its Git integration, on the free plan, with Cloudflare DNS for
`tanpk.id.vn`.

- V1 has no server code, so the Workers runtime adds a configuration file and concepts without
  any benefit.
- Pages provides what the site needs: Git-triggered builds, preview URLs for pull requests,
  `_headers` and `_redirects` files, the nearest `404.html` for unknown URLs, and instant
  rollback.
- Deployment secrets are unnecessary: Cloudflare pulls from GitHub, and GitHub Actions only
  validates.

## Consequences

- Operating cost is zero. Only the domain renewal recurs.
- **Revisit this decision only if the hub itself needs server-side code.** Moving to Workers
  static assets is then a small change, because the output is plain files.
- Future subdomain applications ([ADR 0005](0005-subdomain-policy.md)) may use Workers
  independently. This decision does not constrain them.
