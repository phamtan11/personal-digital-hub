# ADR 0002: Bilingual URL scheme and parity rules

- **Status:** Accepted
- **Date:** 2026-12-19

## Context

The site serves an international engineering audience and a Vietnamese community. Its owner wants
a language switcher and only small differences between the two languages, without bilingual
writing blocking every publication.

## Decision

- **English is the default, served without a prefix; Vietnamese lives under `/vi/`.** Both use
  identical path segments: `/projects/github-radar/` ↔ `/vi/projects/github-radar/`.
- **No automatic redirect** based on `Accept-Language`. Search crawlers and shared links always
  get the URL they asked for.
- Every page declares `<html lang>`, a canonical URL, and `hreflang` alternates for both
  languages plus `x-default` (English).
- The language switcher links to the same page in the other language. If no translation exists,
  it links to that language's section index, which explains that the page is not translated yet.
- **Parity rules:**
  - Home, About, Now, Contact, projects and interface strings must exist in both languages.
    The build fails otherwise.
  - Notes may be published in one language first. CI warns.
  - CI also warns when the heading structures of a translated pair differ.
- Route files are thin per-locale wrappers (`src/pages/x.astro`, `src/pages/vi/x.astro`) around
  shared views, following Astro's documented i18n folder convention.

## Consequences

- URLs are stable and predictable. Changing the default language after launch would break
  indexed URLs, so this decision is effectively permanent.
- Each new page needs two short route files; in exchange there is no routing magic.
- Translation drift is caught automatically, while notes are not blocked on translation.
