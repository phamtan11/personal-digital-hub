# ADR 0004: Content model in Git

- **Status:** Accepted (schemas are implemented in Phase 3)
- **Date:** 2026-12-19

## Context

Content must be easy to edit, reviewable in pull requests, validated before publishing, and
consistent across two languages. V1 has no CMS and no database.

## Decision

Content lives in `src/content/` as Markdown and YAML, loaded through Astro content collections
and validated by Zod schemas in `src/content.config.ts`:

```text
home/{en,vi}.yaml                         hero, focus, principles, call-to-action labels
pages/{en,vi}/{about,now,contact}.md      now.md requires updatedAt
projects/<slug>/meta.yaml                 status, featured, order, startedAt, updatedAt, stack, links, disclaimers
projects/<slug>/{en,vi}.md                name, summary, problem, objectives, learnings, optional body
notes/{en,vi}/<slug>.md                   title, description, publishedAt, updatedAt, category, draft
```

- **Language-neutral data is stored once.** A project's status, stack, dates and links live in
  `meta.yaml`, so the two languages cannot disagree on facts.
- **Translations pair by file name:** `notes/en/x.md` and `notes/vi/x.md` are the same note.
- **Project statuses:** Exploring, In progress, Experimental, Completed, Paused.
- **Links point only at things that exist publicly.** Optional sections are not rendered when empty.
- **Markdown only.** MDX is added only when a note needs an embedded component. No remark or
  rehype plugins: Astro 7's Markdown pipeline no longer bundles them.
- Drafts set `draft: true` and are excluded from production builds. Unfinished writing stays in
  the git-ignored `drafts/` folder, because the repository is public.

## Consequences

- Invalid content fails the build with a clear message, before it reaches the site.
- Editing requires Git and a pull request, which suits a single technical author.
- A CMS can be added later by reading the same files.
