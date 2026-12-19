# Deployment

The site is deployed by **Cloudflare Pages** from the `main` branch of this repository, and the
domain `tanpk.id.vn` uses **Cloudflare DNS**. Both are on Cloudflare's free plan. GitHub Actions
validates changes but does not deploy.

## 1. DNS zone (once)

1. In the Cloudflare dashboard, add the site `tanpk.id.vn` on the Free plan. `id.vn` is on the
   Public Suffix List, so Cloudflare accepts `tanpk.id.vn` as a root domain.
2. **If DNSSEC is enabled at the registrar, disable it first.** Switching nameservers with
   DNSSEC on can make the domain unreachable.
3. At the registrar, replace the nameservers with the two that Cloudflare assigns.
4. Wait until the zone shows **Active**. Check with `dig NS tanpk.id.vn +short`.
5. Optional, afterwards: enable DNSSEC in Cloudflare and add the DS record it shows at the registrar.

## 2. Cloudflare Pages project (once)

Workers & Pages → Create → Pages → **Connect to Git** → select `personal-digital-hub`.

| Setting                | Value                                                       |
| ---------------------- | ----------------------------------------------------------- |
| Production branch      | `main`                                                      |
| Framework preset       | Astro                                                       |
| Build command          | `npm run build`                                             |
| Build output directory | `dist`                                                      |
| Root directory         | `/`                                                         |
| Node.js version        | Read from `.nvmrc` (24). No `NODE_VERSION` variable needed. |
| Environment variables  | `ASTRO_TELEMETRY_DISABLED` = `1` (optional)                 |

Preview deployments: enable them for all non-production branches, so every pull request gets a
preview URL. `*.pages.dev` hosts always send `X-Robots-Tag: noindex` (see `public/_headers`), so
previews are never indexed.

### Verify a deployment

```sh
curl -sI https://<deployment>.pages.dev/ | grep -iE 'content-security|x-content-type|referrer|x-robots|strict-transport'
curl -sI https://<deployment>.pages.dev/vi/ | head -1           # HTTP/2 200, no redirect
curl -s  https://<deployment>.pages.dev/vi/does-not-exist/ | grep -o '<html lang="vi"'
```

## 3. Custom domain (once the zone is Active)

1. Pages project → **Custom domains** → add `tanpk.id.vn`. Cloudflare creates the DNS record.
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
   `*.pages.dev` rules.
2. Merge, then confirm with `curl -sI https://tanpk.id.vn/` that `X-Robots-Tag` is gone.
3. Submit `https://tanpk.id.vn/sitemap-index.xml` to Google Search Console and Bing Webmaster Tools.
4. **HSTS ramp:** after about two stable weeks, raise `Strict-Transport-Security` to
   `max-age=15552000` (6 months). Do not add `includeSubDomains` or `preload` in V1: both are
   hard to undo and would bind every future subdomain.

## Rollback

Pages project → Deployments → choose a previous production deployment → **Rollback to this
deployment**. Then fix forward with a normal pull request (or `git revert`).

## Free-plan limits to keep in mind

500 builds per month; 20,000 files per deployment; 25 MiB per file; 100 rules in `_headers`;
2,000 static and 100 dynamic rules in `_redirects`. Check Cloudflare's documentation for current
values. This site uses a small fraction of each.
