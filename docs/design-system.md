# Design system

The site's look comes from typography, hairline rules and precise metadata, not from imagery:
an editorial notebook crossed with an engineering datasheet. Everything here is plain CSS
compiled by Tailwind into one external stylesheet. There is no JavaScript and there are no
inline styles (see [architecture](architecture.md#security-model)).

**See it:** run `npm run dev` and open <http://localhost:4321/styleguide/>. Cloudflare preview
deployments include the style guide too. Production builds never do, and `audit-dist.ts` fails
if one does.

## Files

| File                                  | Contents                                                                                                  |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `src/styles/global.css`               | Tokens (`@theme`), base element styles, utilities                                                         |
| `src/styles/fonts.css`                | Web font faces (`@font-face`), in a deliberate subset order                                               |
| `src/styles/fonts-fallback.css`       | Metric-matched local fallback faces                                                                       |
| `src/styles/prose.css`                | Long-form typography (`.prose`), used by notes and text pages                                             |
| `src/components/`                     | Header, Footer, LanguageSwitch, Section, SectionLabel, Prose, ProfileLinks                                |
| `src/layouts/`                        | BaseLayout (document shell), PageLayout (page heading), ProseLayout (Markdown body, then an `after` slot) |
| `src/styleguide/StyleguidePage.astro` | The style guide, injected by `src/integrations/styleguide.ts`                                             |
| `tests/design-tokens.test.ts`         | Contrast checks that read the real values from `global.css`                                               |

## Colour

Each token holds both themes with `light-dark()`. The page follows the system setting through
`color-scheme: light dark`; there is no toggle. Tailwind's default palette is removed
(`--color-*: initial`), so only these colours exist.

| Token          | Light     | Dark      | Use                                            |
| -------------- | --------- | --------- | ---------------------------------------------- |
| `paper`        | `#faf9f6` | `#141412` | Page background                                |
| `paper-raised` | `#f1efe9` | `#1d1c1a` | Code blocks, quiet panels                      |
| `ink`          | `#1c1b19` | `#e8e6e1` | Text                                           |
| `muted`        | `#5f5c55` | `#a8a49b` | Secondary text, metadata                       |
| `rule`         | `#e2dfd7` | `#33312d` | Hairlines and borders                          |
| `accent`       | `#1f4e79` | `#8cb4dc` | Links, focus ring, small marks only (ink blue) |

Contrast (WCAG 2) on `paper` / `paper-raised`:

| Text colour | Light         | Dark          |
| ----------- | ------------- | ------------- |
| `ink`       | 16.3 / 15.0:1 | 14.8 / 13.7:1 |
| `muted`     | 6.3 / 5.8:1   | 7.4 / 6.9:1   |
| `accent`    | 8.2 / 7.5:1   | 8.5 / 7.9:1   |

Every text colour clears 4.5:1 on both backgrounds in both themes, so any of them can be used
at any size. `npm test` enforces this from the values in `global.css`: at least 7:1 for `ink`
and 4.5:1 for the rest. `rule` is decorative (about 1.3:1) and must never be the only thing
that shows a boundary or a state.

### Accent

Ink blue, on well under 5% of the surface: link underlines, the focus ring, the current page
in the navigation, section numbers, the mark in the wordmark and the blockquote rule. Section
02 of the style guide shows each use in both themes.

It was chosen in Phase 2 over a cinnabar red (`#b0412e` / `#e58a6e`). Both were compared side
by side in the style guide.

## Typography

| Role            | Family                               | Weights used                                |
| --------------- | ------------------------------------ | ------------------------------------------- |
| Headings        | Newsreader (variable serif, 200–800) | 400                                         |
| Body, interface | Be Vietnam Pro                       | 400, 400 italic, 600 (`strong`, prose `h4`) |
| Metadata, code  | System monospace (`ui-monospace`, …) | 400                                         |

Both web fonts are self-hosted from the Fontsource packages under the SIL Open Font License
1.1, and both pass the Vietnamese glyph test (below).

Sizes are fluid (`clamp()`): they grow from a 360 px wide window up to about 1400 px.

| Utility        | Range      | Line height | Use                        |
| -------------- | ---------- | ----------- | -------------------------- |
| `text-display` | 44 → 80 px | 1.04        | Name on the home page      |
| `text-h1`      | 36 → 56 px | 1.1         | Page titles                |
| `text-h2`      | 26 → 36 px | 1.2         | Section headings           |
| `text-h3`      | 20 → 24 px | 1.3         | Sub-headings               |
| `text-lead`    | 19 → 22 px | 1.5         | Introductions              |
| `text-body`    | 17 → 19 px | 1.65        | Default body text          |
| `text-small`   | 15 px      | 1.5         | Navigation, captions       |
| `text-meta`    | 13 px      | 1.4         | Labels (with `label-meta`) |

Tailwind builds utilities only from the markup folders listed with `@source` in `global.css`.
Scanning every file would turn ordinary words in scripts and data (`table`, `filter`) into CSS.

Vietnamese pages (`:lang(vi)`) get a body line height of 1.75 so that stacked diacritics on
adjacent lines never touch. Headings use `text-wrap: balance`, and paragraphs use `pretty`.

### Font loading

- **Subsets.** Each face is split into latin, latin-ext and vietnamese files. A page downloads
  only the subsets its text uses.
- **Order matters.** `fonts.css` declares latin-ext first, then vietnamese, then latin. Where
  `unicode-range`s overlap, the browser uses the face declared last. ă, đ, ĩ, ũ, ơ and ư are in
  both latin-ext and vietnamese, so this order serves them from the vietnamese file. Fontsource's
  own CSS uses the opposite order, which adds a third file per face to most Vietnamese pages.
- **First view.** For plain text, English pages download 3 files and Vietnamese pages 4. The
  budget is 4. English pages also need the sans vietnamese file, for "Tiếng Việt" in the
  language switcher.
- **Emphasis costs extra, only where used.** Italic (`*text*`) and semibold (`**text**`, prose
  `h4`) are real faces, each one more file on English pages and two on Vietnamese pages (about
  21 KB + 12 KB). A Vietnamese page using both downloads 8 files. Browser-synthesised bold would
  cost nothing but smears stacked diacritics.
- **Preloads.** BaseLayout preloads the latin serif and sans files on every page, and the
  vietnamese files too on Vietnamese pages. The audit checks that every preloaded font is one
  the stylesheet uses; otherwise the browser would download it twice.
- **`font-display: swap`**, with the fallbacks below.

### Fallback fonts

While a web font loads, text is drawn in a local font adjusted to the same metrics, so lines
wrap identically and the swap causes no visible layout shift:

| Fallback for       | Local font           | `size-adjust` | `ascent-override` | `descent-override` |
| ------------------ | -------------------- | ------------- | ----------------- | ------------------ |
| Newsreader 400     | Times New Roman      | 105.03%       | 70.46%            | 24.76%             |
| Newsreader 600     | Times New Roman Bold | 103.45%       | 71.53%            | 25.13%             |
| Be Vietnam Pro 400 | Arial                | 108.83%       | 91.89%            | 23.89%             |
| Be Vietnam Pro 600 | Arial Bold           | 103.18%       | 96.91%            | 25.20%             |

**How they were measured.** In headless Chrome, a mixed English and Vietnamese sample was
drawn at 100 px in the web font and in the local font:

- `size-adjust` is the ratio of their canvas text widths;
- the overrides come from the web font's ascent and descent, divided by `size-adjust`.

Re-measure when a font package's major version changes. Georgia was rejected as the serif
fallback: its bold is 14% wider than Newsreader 600.

## Layout

- **Containers.** `site-container` is 70 rem (1120 px) wide, with 1.5 rem side padding (2 rem
  from 640 px). `max-w-prose` is 40 rem, about 70 characters of body text.
- **Sections.** `Section` draws a hairline above each section. From 1024 px, its label (e.g.
  `01 FOCUS`) sits in the left margin (columns 1–3 of 12) and the content in columns 4–12. Below
  that width, the label sits above the content.
- **Header.** One row on desktop. On mobile, the wordmark and language switcher share the first
  row and the navigation wraps onto a second. There is no hamburger menu (it would need
  JavaScript). Navigation items appear only once their page exists (`visibleNavItems` in
  `src/lib/navigation.ts`, fed by `src/data/content.ts`).
- **Footer.** A colophon: copyright, "views are my own", build date, commit link and source link.
  The two lines sit side by side from 1024 px; below that they stack, so neither wraps.

## Interaction and accessibility

- **Focus.** Every focusable element gets a 2 px accent outline, 3 px from the element, on
  `:focus-visible`.
- **Skip link.** "Skip to content" is the first focusable element on every page. It becomes
  visible when focused and moves focus to `<main>`.
- **Target size.** Navigation and language links are at least 44 px tall. Other standalone
  links are at least 24 px. Inline links in running text are exempt (WCAG 2.5.8).
- **Code blocks** scroll horizontally and carry `tabindex="0"`, so keyboard users can scroll
  them. `src/lib/markdown.ts` adds it to Markdown code; ESLint allows it on `<pre>` in templates.
  Highlighting is quiet: comments and punctuation muted, keywords and literals in the accent,
  function names semibold, everything else ink.
- **Separators.** Inline " · " separators are preceded by a no-break space, so a line never
  starts with "·".
- **Motion.** Links animate their underline. Page navigations cross-fade through
  `@view-transition`, without JavaScript. Both are disabled under `prefers-reduced-motion`.
- **Status** is always written out in text, never shown by colour alone.

## Checks

Automated, on every pull request:

- **Contrast:** `tests/design-tokens.test.ts`.
- **CSS:** `audit-dist.ts` checks the budget (20 KB gzip in total; about 5.5 KB today), that
  every `url()` in the CSS exists, and that font preloads are valid.
- **Templates:** ESLint accessibility rules.

Manual, before merging a design change. Use the style guide plus the changed pages, at 360, 768,
1280 and 1920 px, in light and dark:

- **Overflow:** no horizontal scrolling.
- **axe:** no violations.
- **Keyboard:** a walk-through with the skip link and a visible focus ring everywhere.
- **Fonts:** files downloaded on first view stay within budget.
- **Glyphs:** the Vietnamese glyph test renders every character in the web font itself. Chrome
  DevTools → Elements → Computed → "Rendered Fonts" must list only Newsreader or Be Vietnam
  Pro, never a system font.
