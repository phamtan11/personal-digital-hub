# Content guide

How to write and publish content for the site: voice, privacy, the two languages, and the
format of each file.

## Voice

- First person, calm and concrete. Describe what you do and how you think, not how good you are.
- No superlatives and no "passionate", "expert" or "guru".
- No metrics, results or claims that are not yours to share, or that you cannot back up.
- Be honest about status: _Exploring_ means nothing usable exists yet.
- Every factual claim must trace back to something Tan actually provided.

## Privacy: never publish

- The employer's name, internal system names, architecture, team details, metrics, vendors,
  colleagues' names, or any customer data.
- Documents, screenshots or diagrams not cleared for publication.
- Personal contact details, address, date of birth, ID numbers, family details or salary.
- Personal investment holdings or trades, including in Warren Buffer AI examples.
- Image metadata: strip EXIF (location, camera) before adding any photo.

The approved public description of Tan's role is:

- **EN:** Engineering Manager working in Data Engineering, with a focus on Finance and Banking
  domains.
- **VI:** Engineering Manager trong lĩnh vực Data Engineering, tập trung vào mảng Tài chính và
  Ngân hàng.

## Two languages

| Content                                             | Rule                                                                |
| --------------------------------------------------- | ------------------------------------------------------------------- |
| Home, About, Now, Contact, projects, interface text | **Both languages required.** The build fails if one is missing.     |
| Blog posts                                          | Both languages preferred. One language first is allowed (CI warns). |

- Translations follow the same structure as the original (same sections, same order). They are
  not word-for-word, but they don't drift: CI warns when the heading structures differ.
- Data that doesn't depend on language (project status, stack, dates, links) is stored once.
- English job titles stay in English in Vietnamese text when that is how the industry speaks.

### Copy workflow

1. Tan writes facts as bullet points, in either language.
2. A first draft is written in both languages from those bullets.
3. Tan rewrites the draft in Tan's own voice. Nothing is published without that pass.

## Drafts

Unfinished writing lives in the git-ignored `drafts/` folder at the repository root, because the
repository is public. Git does not back that folder up, so back it up yourself if needed.

## Keeping things current

- **Now page:** update it at least every 90 days. CI warns after that, and the page shows its date.
- **Projects:** update the status when it changes, including to _Paused_.

## Adding content

All content lives in `src/content/`. File and folder names become URLs, so they are lowercase
kebab-case (`github-radar`, `lakehouse-basics`).

```text
src/content/
  home/en.yaml, home/vi.yaml                 home page sections
  pages/en/about.md, pages/vi/about.md       also now.md and contact.md
  projects/<slug>/meta.yaml                  facts that don't depend on the language
  projects/<slug>/en.md, projects/<slug>/vi.md
  blog/en/<slug>.md, blog/vi/<slug>.md       same file name = same post
```

`npm run validate` (and CI) checks everything below. Field values are checked during the
build, with a message that names the file and the field. `validate-content` reports:

- a missing translation;
- an impossible date;
- any file outside this layout. The build would otherwise skip it silently (e.g. `abuot.md`).

**Dates** are written `YYYY-MM-DD`, start months `"YYYY-MM"` (in quotes). Text fields have
length limits. Descriptions and summaries are at most 160 characters, because search engines
show them.

### Home page: `home/<locale>.yaml`

```yaml
intro: One or two sentences under the name. # up to 320 characters
focus: # exactly four
  - title: Data
    line: One line about it.
  - title: AI
    line: …
  - title: Engineering
    line: …
  - title: Leadership
    line: …
principles: # three to six, shown as 01–06
  - title: Practical execution
    line: One sentence.
```

The name, role line and button labels are interface text in `src/i18n/ui.ts`. Without a
`home/<locale>.yaml`, the home page shows the name and role with an "in progress" line.

### About, Now, Contact: `pages/<locale>/<name>.md`

```markdown
---
title: About
description: One sentence for search results and link previews.
updatedAt: 2026-12-20
---

## First section

Text in Markdown.
```

`updatedAt` is shown on the page. CI warns when the Now page is more than 90 days old.

A page appears on the site (in the navigation, and linked from the home page) as soon as its
file exists, and then it must exist in both languages. Until then nothing links to it. The home
page's Now section shows the Now page's `description` and date.

The links listed under the Contact text are not Markdown: they come from `profiles` in
`src/lib/site.ts`. Add a profile there only once its public URL is confirmed.

Fenced code blocks that name a language (` ```sql `) are highlighted at build time.

### Projects: `projects/<slug>/`

`meta.yaml` holds the facts both languages share:

```yaml
status: exploring # exploring, in-progress, experimental, completed or paused
featured: true # shown on the home page
order: 1 # position in lists, lowest first
startedAt: '2026-11'
updatedAt: 2026-12-20
stack: [Python, DuckDB] # only what is actually used
links: # only links that exist and are public; all optional
  repo: https://github.com/…
  live: https://…
  docs: https://…
disclaimers: [not-investment-advice, not-affiliated-buffett] # optional
```

- **`status`** is shown as a label with a glyph. Exploring, In progress and Completed also show
  a progress track; Experimental and Paused show the label alone. Exploring means nothing usable
  exists yet.
- **`featured: true`** lists the project in the home page's Building section. The projects
  index lists every project.
- **`links`** appear as buttons at the top of the project page: "Open the app" (`live`, the
  primary button), "Source code" (`repo`) and "Documentation" (`docs`). Leave out any link that
  is not public yet.
- **The folder name** is the URL (`/projects/<slug>/`) and also seeds the project's motif, the
  generated graphic on its panel and page. Renaming the folder changes both.
- **`disclaimers`** appear at the end of the project page, in both languages, with fixed text
  from `src/i18n/ui.ts`.

`en.md` and `vi.md` hold the text:

```markdown
---
name: GitHub Radar
summary: One sentence, also the description in search results.
problem: The problem in two or three sentences.
objectives:
  - First objective
learnings: # optional; the section is hidden when empty
  - First learning
---

Optional longer text in Markdown, e.g. the approach and what comes next.
```

The page shows, in order: the header (name, summary, links), the spec strip (status, dates,
stack), Problem, Objectives, the Markdown body, Learnings and the disclaimers. Start each part of the body with a `##` heading (e.g. "Approach", "What's
next"), so it lines up with the sections around it.

### Blog: `blog/<locale>/<slug>.md`

```markdown
---
title: The title
description: One sentence for the list, search results and link previews.
publishedAt: 2026-12-20
updatedAt: 2026-12-28 # optional, not earlier than publishedAt
category: story
draft: true # optional; drafts never reach the live site
---

Text in Markdown.
```

Categories: `story`, `data-engineering`, `ai-engineering`, `architecture`,
`engineering-management`, `learning`.

- **The file name** is the URL: `blog/vi/my-story.md` is published at `/vi/blog/my-story/`. Use
  the same name in both languages for a translation.
- **One language only is allowed.** The other language's list still shows the post, marked with
  its language, and on the post the language switcher points to that list.
- **The Blog page**, its navigation item and the home page's blog section (the three newest
  posts) appear with the first post.
- **Drafts** (`draft: true`) show only in `npm run dev`. The repository is public, so a
  committed draft can be read there: keep private writing in `drafts/`.
- **Images** go in `src/assets/blog/<slug>/`, with EXIF removed first, and are resized to WebP
  by the build: `![What the image shows](../../../assets/blog/my-story/photo.jpg)`.
- **Other people in a story:** leave out anything that identifies them unless they agreed.
