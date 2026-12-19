# ADR 0005: Subdomain policy for future applications

- **Status:** Accepted
- **Date:** 2026-12-19

## Context

The hub is the entry point to a future set of applications, such as `warren.tanpk.id.vn` and
`radar.tanpk.id.vn`. Those applications should be able to evolve without restructuring the hub,
and the hub should not become a monolith.

## Decision

- **One subdomain is one independently deployed application:** its own repository, its own
  Cloudflare project (Pages or Workers) and its own release cycle. The hub never imports
  application code.
- **Only applications get subdomains.** Writing stays on the apex (`/notes/`), which keeps search
  authority and the content pipeline in one place. There will be no `blog.`, `lab.` or `docs.`
  subdomains: each application documents itself.
- The hub links to an application only through `links.live` in that project's `meta.yaml`, and
  only once the application exists.
- **Isolation:** the apex sets no cookies. Any future application scopes its cookies to its own
  subdomain and never uses `Domain=.tanpk.id.vn`.
- The paths `/warren/`, `/radar/` and `/ai/` on the apex are reserved for optional short-link
  redirects in `public/_redirects`.
- **Shared visual identity:** applications start by copying the design tokens. A shared package
  is extracted only when a second consumer actually exists.
- HSTS on the apex does not use `includeSubDomains` in V1, so each application controls its own
  transport policy.

## Consequences

- Adding an application is a DNS record plus a link. The hub needs no rebuild of its structure.
- Applications can fail, change stack or be retired without affecting the hub.
- Some duplication of design tokens is accepted, rather than coupling releases.
