# Deployment

The site is served as **Cloudflare Workers static assets**, deployed by **Workers Builds** from
the `main` branch of this repository. The domain `tanpk.id.vn` uses **Cloudflare DNS**. Everything
is on Cloudflare's free plan. GitHub Actions validates changes but does not deploy. Why Workers
and not Pages: [ADR 0006](adr/0006-workers-static-assets.md).

Building and deploying are two separate steps:

| Step   | Command               | What it does                                                                       |
| ------ | --------------------- | ---------------------------------------------------------------------------------- |
| Build  | `npm run build`       | Astro writes the static site to `dist/`                                            |
| Deploy | `npx wrangler deploy` | Uploads `dist/` as described in `wrangler.jsonc`: an assets-only Worker, no script |

`wrangler.jsonc` sets the Worker name, the assets directory, trailing-slash handling
(`/about` → `/about/`) and the nearest `404.html` for unknown URLs. Its empty `previews` block
is required by `wrangler preview`, which preview builds run. It has no `main`, so no
Worker script runs and every request is a free static-asset request.

## 1. DNS zone (once)

1. In the Cloudflare dashboard, add the site `tanpk.id.vn` on the Free plan. `id.vn` is on the
   Public Suffix List, so Cloudflare accepts `tanpk.id.vn` as a root domain.
2. **If DNSSEC is enabled at the registrar, disable it first.** Switching nameservers with
   DNSSEC on can make the domain unreachable.
3. At the registrar, replace the nameservers with the two that Cloudflare assigns.
4. Wait until the zone shows **Active**. Check with `dig NS tanpk.id.vn +short`.
5. Optional, afterwards: enable DNSSEC in Cloudflare and add the DS record it shows at the registrar.

## 2. Worker and Workers Builds (once)

Workers & Pages → Create → **Import a repository** → GitHub → `personal-digital-hub`.

| Setting           | Value                                                                         |
| ----------------- | ----------------------------------------------------------------------------- |
| Worker name       | `personal-digital-hub`: must equal `name` in `wrangler.jsonc`, or builds fail |
| Production branch | `main`                                                                        |
| Build command     | `npm run build`                                                               |
| Deploy command    | `npx wrangler deploy`                                                         |
| Preview builds    | Enabled, for all other branches. Preview command: `npx wrangler preview`      |
| Root directory    | `/`                                                                           |
| Build watch paths | Default (everything)                                                          |
| Node.js version   | Read from `.nvmrc` (24). No `NODE_VERSION` variable needed.                   |
| Build variables   | Optional: `ASTRO_TELEMETRY_DISABLED` = `1`, `WRANGLER_SEND_METRICS` = `false` |
| API token         | Let Cloudflare generate it (default). No token is stored in this repository.  |

**Previews.** Each pull request gets a preview build on
`<preview>-personal-digital-hub.<account>.workers.dev`, and Workers Builds comments the URL on
the pull request. Preview builds include the style guide at `/styleguide/`: they set
`WORKERS_CI=1` and a branch other than `main`. Preview URLs are public, and every `workers.dev`
host sends `X-Robots-Tag: noindex` (`public/_headers`), so they are never indexed. The free plan
allows 100 previews per Worker: delete old previews after merging.

**Known limitation (December 2026).** Previews (`wrangler preview`, an open beta) ignore
`not_found_handling`: an unknown URL on a preview returns Cloudflare's plain `Not found`, not the
site's 404 page. Wrangler does send the setting, and production applies it, so check 404 pages
on production (or locally with `npm run preview:worker`).

**Production.** A merge to `main` builds and deploys to
`personal-digital-hub.<account>.workers.dev` (also `noindex`), and to `tanpk.id.vn` once the
custom domain is attached.

### Check the configuration locally

```sh
npm run build
npm run check:worker     # wrangler deploy --dry-run: validates wrangler.jsonc, needs no account
npm run preview:worker   # wrangler dev: serves dist/ on http://localhost:8787 with Cloudflare's
                         # asset routing, _headers and 404 handling
```

### Verify a deployment

```sh
curl -sI https://<host>/ | grep -iE 'content-security|x-content-type|referrer|x-robots|strict-transport'
curl -sI https://<host>/vi/ | head -1                    # 200, no redirect
curl -s  https://<host>/vi/does-not-exist/ | grep -o '<html lang="vi"'
curl -sI https://<host>/_headers | head -1               # 404: the file is applied, never served
```

## 3. Custom domain (once the zone is Active)

1. The domain is declared in `wrangler.jsonc` (added 2026-12-20), so it is reviewed and versioned:

   ```jsonc
   "routes": [{ "pattern": "tanpk.id.vn", "custom_domain": true }]
   ```

   On the next production deploy, Cloudflare creates the DNS record and the certificate. The
   same can be done in the dashboard (the Worker's Domains & Routes), but then the repository no
   longer describes the deployment.

2. `www` → apex redirect:
   - In DNS, add `www` as `AAAA 100::`, proxied.
   - Rules → Redirect Rules → create a rule from the "Redirect from WWW to root" template:
     `https://www.tanpk.id.vn/*` → `https://tanpk.id.vn/${1}`, status 301, preserving the query string.
3. Zone settings that must stay **off**, because they inject scripts and would break the
   zero-JavaScript page and its Content-Security-Policy:
   - Scrape Shield → Email Address Obfuscation
   - Speed → Rocket Loader
   - Web Analytics automatic setup (V1 ships without analytics)
4. SSL/TLS: enable **Always Use HTTPS**.

## 4. Launch (Phase 7)

Launch only when the release gate in [plan-v1.md](plan-v1.md) is green.

1. Delete the `X-Robots-Tag: noindex` line from the `/*` block in `public/_headers`. Keep the
   `workers.dev` rule.
2. Merge, then confirm with `curl -sI https://tanpk.id.vn/` that `X-Robots-Tag` is gone.
3. Submit `https://tanpk.id.vn/sitemap.xml` to Google Search Console and Bing Webmaster Tools.
4. **HSTS ramp:** after about two stable weeks, raise `Strict-Transport-Security` to
   `max-age=15552000` (6 months). Do not add `includeSubDomains` or `preload` in V1: both are
   hard to undo and would bind every future subdomain.

## Rollback

- **A bad deployment:** Worker → Deployments → select the previous version → **Rollback**
  (instant). Then fix forward with a normal pull request (or `git revert`).
- **The custom domain:** remove the `routes` entry, or the domain in the dashboard.
- **The hosting choice:** the build output is plain files, so after reverting the Workers changes
  a Cloudflare Pages project can serve the same repository (build `npm run build`, output `dist`).

## Free-plan limits to keep in mind

20,000 files per Worker version; 25 MiB per file; 100 rules in `_headers`; 2,000 static and 100
dynamic rules in `_redirects`; 3,000 build minutes per month with 1 concurrent build (20-minute
timeout); 100 previews per Worker. Static asset requests are free and unlimited. Check
Cloudflare's documentation for current values. This site uses a small fraction of each.
