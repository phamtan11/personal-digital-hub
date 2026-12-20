# ADR 0006: Host on Cloudflare Workers static assets

- **Status:** Accepted
- **Date:** 2026-12-20
- **Supersedes:** [ADR 0003](0003-cloudflare-pages.md)

## Context

ADR 0003 chose Cloudflare Pages. Before the first production deployment, the decision was
revisited. Cloudflare now recommends Workers for new projects, and Workers static assets serve
a folder of static files just as Pages does, with `_headers`, `_redirects` and the nearest
`404.html`. The site itself has not changed: a static Astro build with no server code and no
client-side JavaScript.

## Decision

Serve `dist/` as an **assets-only Worker**: a `wrangler.jsonc` with an `assets` block and no
`main`, so no Worker script exists. Cloudflare **Workers Builds** builds and deploys from GitHub,
with preview builds for other branches. The domain is a Worker **Custom Domain** on the Cloudflare
DNS zone. Everything stays on the free plan.

- Building and deploying are separate steps. `npm run build` (Astro) writes `dist/`.
  `npx wrangler deploy` uploads it as described in `wrangler.jsonc`. No adapter is used: the
  Astro Cloudflare adapter is only for on-demand rendering.
- `wrangler` is an exact devDependency. Workers Builds runs the version in `package.json`, and
  `npm run check:worker` (a dry run that needs no account) checks the config in CI.
- Wrangler is used, not the newer `cf` CLI that the Astro docs now show. Workers Builds'
  defaults and Cloudflare's own Astro guide use Wrangler. Revisit when `cf` becomes the
  documented default there too.

## Consequences

- Operating cost stays zero. Static asset requests are free and unlimited, and without a script
  no request counts as a Worker invocation.
- Deployment configuration lives in the repository (`wrangler.jsonc`) and is reviewed like
  code. The dashboard holds only the build settings.
- `workers.dev` hosts (production and previews) must never be indexed. `public/_headers` sends
  `noindex` for all of them.
- `/about` redirects to `/about/` with a 307, where Pages used a permanent redirect. Every
  internal link and canonical URL already ends in `/`, so search engines never see it.
- If the hub ever needs an endpoint, it can add `main`, `assets.binding` and
  `run_worker_first` (e.g. `/api/*`). Only those requests would run, and be billed as, Worker
  requests. Future applications still follow [ADR 0005](0005-subdomain-policy.md): separate
  Workers on their own subdomains.
- Rolling back to Pages remains possible, because the build output is plain files.
