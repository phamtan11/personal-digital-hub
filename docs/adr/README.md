# Architecture decision records

Each record captures one decision, the context it was made in, and its consequences. A record is
never edited to reverse a decision: a new record supersedes it.

| #                                    | Decision                                              | Status   |
| ------------------------------------ | ----------------------------------------------------- | -------- |
| [0001](0001-static-astro-zero-js.md) | Static Astro site with zero client-side JavaScript    | Accepted |
| [0002](0002-i18n-url-scheme.md)      | Bilingual URL scheme (`/` English, `/vi/` Vietnamese) | Accepted |
| [0003](0003-cloudflare-pages.md)     | Host on Cloudflare Pages                              | Accepted |
| [0004](0004-content-model.md)        | Content model in Git (Markdown/YAML, Zod schemas)     | Accepted |
| [0005](0005-subdomain-policy.md)     | Subdomain policy for future applications              | Accepted |

## Template

```markdown
# ADR NNNN: Title

- **Status:** Proposed | Accepted | Superseded by ADR NNNN
- **Date:** YYYY-MM-DD

## Context

## Decision

## Consequences
```
