# Design system

**Editorial Tech.** Navy and warm off-white, one restrained amber accent, a distinctive
grotesque for headlines and an asymmetric 12-column editorial grid, in a dark and a light theme.
Long reading moves onto off-white "sheets". The one graphic is an abstract data-flow drawing on
the home page; everything else comes from typography, hairlines and metadata. Everything here is
plain CSS compiled by Tailwind into one external stylesheet, with no inline styles. The only
script is the 1 KB theme toggle (see [architecture](architecture.md#security-model) and
[ADR 0007](adr/0007-theme-toggle-script.md)).

**See it:** run `npm run dev` and open <http://localhost:4321/styleguide/>. Cloudflare preview
deployments include the style guide too. Production builds never do, and `audit-dist.ts` fails
if one does.

**History.** Phase 2 shipped a light/dark serif design (Newsreader, ink-blue accent). On
2026-12-20, before Phase 5, it was replaced by this direction: muted amber over electric lime,
Bricolage Grotesque over Newsreader, dark only at first. The same day a light theme and a toggle
were added back (ADR 0007). The navigation label "Notes" became "Blog" on
2026-12-31 (ADR 0008); the positioning keeps "·" as its
separator.

## Files

| File                                  | Contents                                                                                                                                                                           |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/styles/global.css`               | Tokens (`@theme`), the `surface-sheet` band, utilities (`site-container`, `editorial-grid`, `button`, …)                                                                           |
| `src/styles/fonts.css`                | Web font faces (`@font-face`), in a deliberate subset order                                                                                                                        |
| `src/styles/fonts-fallback.css`       | Metric-matched local fallback faces                                                                                                                                                |
| `src/styles/prose.css`                | Long-form typography (`.prose`) and the editorial page layout (`.prose-editorial`)                                                                                                 |
| `src/components/`                     | Header, Footer, LanguageSwitch, ThemeToggle, Section, SectionLabel, HeroGraphic, Prose, ProfileLinks, ProjectPanel, ProjectMotif, ProjectSpecs, StatusBadge, StatusTrack, PostList |
| `src/layouts/`                        | BaseLayout (document shell), PageLayout (page header), ProseLayout (Markdown on a sheet, then `after` slot)                                                                        |
| `src/styleguide/StyleguidePage.astro` | The style guide, injected by `src/integrations/styleguide.ts`                                                                                                                      |
| `public/theme.js`                     | The theme toggle script (ADR 0007)                                                                                                                                                 |
| `tests/design-tokens.test.ts`         | Contrast checks that read the real values from `global.css`, for both themes and surfaces                                                                                          |

## Colour

Two themes. Each token holds both values with `light-dark(light, dark)`. Until the visitor
chooses, the page follows the system setting (`color-scheme: light dark`). The toggle in the
header sets `data-theme="light"` or `"dark"` on `<html>`, which fixes `color-scheme` and
therefore every token. Tailwind's default palette is removed (`--color-*: initial`), so only
these colours exist.

Off-white **sheets** (the `surface-sheet` utility) carry long reading: the body of About, Now
and Contact, and the principles band on the home page. A sheet redefines the same tokens, so a
component placed on it (prose, labels, links, buttons, the focus ring) switches to the sheet
values without any extra classes. Sheets are cream (`#f3efe6`) in the dark theme and a brighter
paper (`#fbfaf6`) in the light theme, where the page itself is cream.

| Token          | Light     | Dark      | Sheet (both themes)   | Use                                                   |
| -------------- | --------- | --------- | --------------------- | ----------------------------------------------------- |
| `paper`        | `#f3efe6` | `#0e1726` | `#fbfaf6` / `#f3efe6` | Background                                            |
| `paper-raised` | `#e9e3d6` | `#142036` | `#efeae0`             | Code blocks, panels                                   |
| `ink`          | `#0e1726` | `#f3efe6` | `#0e1726`             | Headings, strong text, buttons                        |
| `ink-soft`     | `#1c2433` | `#d3d9e3` | `#1c2433`             | Body text                                             |
| `muted`        | `#55606f` | `#9aa6b8` | `#55606f`             | Secondary text, metadata                              |
| `rule`         | `#cfc8b8` | `#2a3a55` | `#cfc8b8`             | Decorative hairlines                                  |
| `rule-strong`  | `#857c6a` | `#60749a` | `#857c6a`             | Borders that identify a control (secondary button)    |
| `accent`       | `#8a5410` | `#e0a852` | `#8a5410`             | Accent as text and lines: links, focus, labels        |
| `mark`         | `#e0a852` | `#e0a852` | —                     | Accent as a fill: primary button, marks, hero graphic |
| `on-mark`      | `#0e1726` | `#0e1726` | —                     | Text on a `mark` fill                                 |
| `grid`         | `#e4ddcd` | `#19253a` | —                     | Decorative: blueprint grid behind page headers        |
| `shade`        | `#e2dac9` | `#1f2c44` | —                     | Decorative: footer wordmark (drawn as SVG)            |

Contrast (WCAG 2) on `paper` / `paper-raised`:

| Colour        | Dark page     | Dark sheet    | Light page    | Light sheet   |
| ------------- | ------------- | ------------- | ------------- | ------------- |
| `ink`         | 15.7 / 14.2:1 | 15.7 / 15.0:1 | 15.7 / 14.0:1 | 17.2 / 15.0:1 |
| `ink-soft`    | 12.7 / 11.5:1 | 13.6 / 13.0:1 | 13.6 / 12.2:1 | 14.9 / 13.0:1 |
| `muted`       | 7.3 / 6.6:1   | 5.6 / 5.3:1   | 5.6 / 5.0:1   | 6.1 / 5.3:1   |
| `accent`      | 8.5 / 7.7:1   | 5.5 / 5.2:1   | 5.5 / 4.9:1   | 6.0 / 5.2:1   |
| `rule-strong` | 3.8 / 3.5:1   | 3.6 / 3.4:1   | 3.6 / 3.2:1   | 4.0 / 3.4:1   |

Navy on amber (`on-mark` on `mark`) is 8.5:1. `npm test` enforces all of these from the values
in `global.css`, in both themes and on both surfaces: at least 7:1 for `ink` and `ink-soft`,
4.5:1 for `muted`, `accent` and `on-mark`, and 3:1 for `rule-strong`. `rule`, `grid` and `shade`
are decorative and must never be the only thing that shows a boundary, a state or information.

### Accent

Muted amber, on well under 5% of the surface. As a fill (`mark`, the same amber in both themes):
the primary button, the skip link, the mark in the wordmark and the nodes of the hero graphic.
As text and lines (`accent`): link underlines, the focus ring, the current page in the
navigation, section numbers, the separator in the positioning line and the moving edges of the
hero graphic. Bright amber is never text on a light background: there `accent` is `#8a5410`.

## Typography

| Role            | Family                                       | Weights used                                      |
| --------------- | -------------------------------------------- | ------------------------------------------------- |
| Display, titles | Bricolage Grotesque (variable: weight, opsz) | 300 (numbers), 500, 600 (h3, buttons), 700, 800   |
| Body, interface | Be Vietnam Pro                               | 400, 400 italic, 600 (prose `strong`, prose `h4`) |
| Metadata, code  | System monospace (`ui-monospace`, …)         | 400                                               |

Both web fonts are self-hosted from the Fontsource packages under the SIL Open Font License
1.1, and both pass the Vietnamese glyph test (below). Bricolage Grotesque is loaded with its
optical-size axis (12–96), so large titles automatically get its tighter display cut and small
headings its sturdier text cut.

Sizes are fluid (`clamp()`): they grow from a 360 px wide window up to about 1440 px.

| Utility        | Range       | Line height | Use                                      |
| -------------- | ----------- | ----------- | ---------------------------------------- |
| `text-display` | 68 → 136 px | 0.92        | Name on the home page, one word per line |
| `text-h1`      | 48 → 100 px | 0.96        | Page titles                              |
| `text-h2`      | 34 → 52 px  | 1.04        | Section headings                         |
| `text-h3`      | 20 → 24 px  | 1.25        | Sub-headings, list titles                |
| `text-tagline` | 21 → 30 px  | 1.25        | Positioning line, page introductions     |
| `text-lead`    | 19 → 22 px  | 1.5         | Introductions in the body face           |
| `text-body`    | 17 → 19 px  | 1.65        | Default body text                        |
| `text-small`   | 15 px       | 1.5         | Navigation, captions                     |
| `text-meta`    | 13 px       | 1.4         | Labels (with `label-meta`)               |

Headings inside `.prose-editorial` use a step between `h3` and `h2` (26 → 36 px), because they
sit in a narrow column.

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
- **Every display weight is free.** Bricolage Grotesque is one variable file per subset, so
  buttons and sub-headings use it for their semibold instead of Be Vietnam Pro 600.
- **Emphasis costs extra, only where used.** Italic (`*text*`) and semibold (`**text**`, prose
  `h4`) in body text are real faces, each one more file on English pages and two on Vietnamese
  pages (about 21 KB + 12 KB). A Vietnamese page using both downloads 8 files.
  Browser-synthesised bold would cost nothing but smears stacked diacritics.
- **Preloads.** BaseLayout preloads the latin display and sans files on every page, and the
  vietnamese files too on Vietnamese pages. The audit checks that every preloaded font is one
  the stylesheet uses; otherwise the browser would download it twice.
- **`font-display: swap`**, with the fallbacks below.

### Fallback fonts

While a web font loads, text is drawn in a local font adjusted to the same metrics, so lines
wrap the same way and the swap causes little or no visible layout shift:

| Fallback for                | Local font | `size-adjust` | `ascent-override` | `descent-override` |
| --------------------------- | ---------- | ------------- | ----------------- | ------------------ |
| Bricolage Grotesque 100–500 | Arial      | 97.26%        | 96.39%            | 27.85%             |
| Bricolage Grotesque 600–900 | Arial Bold | 96.17%        | 97.48%            | 28.16%             |
| Be Vietnam Pro 400          | Arial      | 108.83%       | 91.89%            | 23.89%             |
| Be Vietnam Pro 600          | Arial Bold | 103.18%       | 96.91%            | 25.20%             |

**How they were measured.** In headless Chrome, a mixed English and Vietnamese sample was
drawn in the web font and in the local font, at 100 px for Be Vietnam Pro and at 48 px for
Bricolage Grotesque:

- `size-adjust` is the ratio of their canvas text widths;
- the overrides come from the web font's ascent and descent, divided by `size-adjust`.

Bricolage Grotesque's optical size changes its widths with the font size (about 99% of Arial at
32 px, 90% at 100 px), so one fallback can only match one size; 48 px is the middle of the
heading scale. Re-measure when a font package's major version changes.

## Layout

- **Containers.** `site-container` is 80 rem (1280 px) wide, with 1.25 rem side padding (2 rem
  from 640 px, 3 rem from 1280 px). `max-w-prose` is 40 rem, about 70 characters of body text.
  `<main>` is full width: each band (page header, section, sheet) places its own container, so
  backgrounds run edge to edge.
- **Editorial grid.** `editorial-grid` is one column below 1024 px and 12 columns from there.
  Sections put their number and heading in columns 1–4 and the content in 6–12. Page headers put
  the title in columns 1–6 and the introduction in 7–12, aligned to the bottom.
- **Page header.** A band with the blueprint grid texture (`texture-grid`, pure CSS gradients),
  faded towards its edges (`fade-edges`, a radial mask), hairlines above and below.
- **Atmosphere.** A barely visible grain (`public/grain.svg`, an SVG noise tile at under 5%
  opacity) on the page background, and a soft amber glow (`glow-mark`) behind the hero graphic.
  Sheets cover the grain, so reading surfaces stay clean.
- **Editorial prose.** `.prose-editorial` lays out Markdown pages on the same grid without any
  extra markup: each `h2` goes left, the blocks after it go right, and lists become rows
  separated by hairlines. `ProfileLinks` reuses it, so the Contact profiles line up with the
  Markdown above.
- **Home.** A hero with the name in two lines, the positioning, a short focus line ("Focused on
  Finance & Banking domains."; the full role sentence stays in the metadata and on About), the
  introduction and two buttons, beside the hero graphic. Below 1024 px the graphic follows the
  buttons, so the text and both buttons fit the first screen. Below 768 px the positioning puts
  each part on its own line and hides the "·", so it never hangs at a line end. Then Focus (two columns
  of hairline items), Building (featured projects, as project panels, with an "All projects"
  button), What I believe (on a sheet, monospaced numbers) and Now. Building appears only when a
  project is marked `featured`.
- **Project motif.** `ProjectMotif.astro` gives every project its own graphic: a path across
  a 7 × 4 dot grid, one node per column, generated from the project's folder name
  (`motifPath` in `src/lib/projects.ts`). It never changes between builds, and renaming the
  folder changes it. The lit part (amber squares and drifting dashes) grows with the status:
  about a third for Exploring, two thirds for In progress, all of it for Completed. Experimental
  lights the whole path with short static dashes; Paused stops halfway, in muted grey. The
  newest lit node has the breathing ring of the hero graphic. It is decorative and hidden from
  assistive technology; the status is always written out next to it.
- **Projects.** The index header adds a summary under the introduction: one bordered chip per
  status in use, with its count. Below it, every project is a numbered panel
  (`ProjectPanel.astro`) on `paper-raised`, full width rather than a card grid. The left part
  holds the number ("01", mono, accent) and the motif on a faint grid; the right part the status,
  the name (display, 28 → 40 px), the summary, the stack as bordered mono chips, the start and
  update dates, and an arrow box. The name link stretches over the whole panel, so the panel is
  one click target; keyboard focus rings the name. On hover the border strengthens, the motif
  grows slightly and the arrow box fills amber. A container query places the two parts side by
  side from 44 rem and stacks them below that, so the same panel fits the index and the home
  section. A featured project keeps its number from the full list on the home page.
- **Project page.** A header band like the hero: a trail ("Projects / 01", the link back in the
  accent), the name as `text-h1`, the summary as a tagline and the public links as buttons
  (the live app first and primary, then source code and documentation, each with "↗"). From
  1024 px the motif sits on the right over the amber glow, with the progress track beneath it;
  below that they follow the buttons. Then the spec strip (`ProjectSpecs.astro`): status,
  start month, last update and stack as a `<dl>` of cells with hairlines, two columns on small
  screens and four from 768 px. Then a sheet laid out like About with `.prose-editorial`:
  Problem (set as a tagline with an accent rule), Objectives (numbered 01, 02… in the mono
  accent, like What I believe), the optional Markdown body, Learnings, and the disclaimers as a
  callout with an amber edge. A button leads back to all projects. Sections without content are
  not rendered.
- **Blog.** Posts are rows separated by hairlines on a sheet (`PostList.astro`): date, topic and
  reading time in mono, the title (display, 24 → 34 px), then the description. The title link
  stretches over the row. The home page shows the three newest the same way. A post has a header
  band with a link back to the blog, its title (36 → 64 px, smaller than `text-h1` because titles
  are sentences) and description. On the sheet below, the facts sit in columns 1–3 and one
  reading column (`.prose-article`, 40 rem) starts at column 4; below 1024 px the facts come first.
- **Hero graphic.** `HeroGraphic.astro`: an abstract flow from sources to one outcome, inline
  SVG coloured by token classes, with a label (Sources, Systems, Outcomes) under each tier. A
  wide strip below 1024 px and a taller drawing from 1024 px. The amber dashes drift towards the
  outcome (`animate-flow`) and its ring breathes (`animate-pulse-ring`). It is decorative and
  hidden from assistive technology.
- **Header.** One row on desktop: wordmark, navigation, then the language switch (a segmented
  `EN | VI` control with the current language filled) and the theme toggle (a sun or moon icon,
  showing the theme it switches to). On mobile, the wordmark and the two switches share the first
  row and the navigation wraps onto a second. There is no hamburger menu. Navigation items
  appear only once their page exists (`visibleNavItems` in `src/lib/navigation.ts`, fed by
  `src/data/content.ts`).
- **Footer.** A large, quiet TANPK wordmark (SVG, decorative), then the colophon: copyright,
  "views are my own", profile links, build date, commit link and source link. The two lines sit
  side by side from 1024 px; below that they stack.

## Interaction and accessibility

- **Focus.** Every focusable element gets a 2 px accent outline, 3 px from the element, on
  `:focus-visible`.
- **Skip link.** "Skip to content" is the first focusable element on every page. It becomes
  visible (amber fill) when focused and moves focus to `<main>`.
- **Buttons.** Links styled as blocks, at least 48 px tall. Primary: amber fill with navy text;
  on hover it turns `ink`. Secondary: outlined with `rule-strong` (3:1); on hover its border
  turns `ink` over a faint tint. A trailing arrow (`button-arrow`) slides 4 px on hover.
- **Theme toggle.** A real `<button>` with `aria-pressed` (pressed = dark) and a label ("Dark
  theme" / "Giao diện tối"). `public/theme.js` remembers the choice in `localStorage` and applies
  it before the first paint. Without JavaScript the button is hidden and the system setting
  decides.
- **Language switch.** The current language is plain text marked `aria-current`; the other is a
  link named in its own language ("Tiếng Việt", "English") for assistive technology.
- **Target size.** Navigation and language links are at least 44 px tall. Other standalone
  links are at least 24 px. Inline links in running text are exempt (WCAG 2.5.8).
- **Code blocks** scroll horizontally and carry `tabindex="0"`, so keyboard users can scroll
  them. `src/lib/markdown.ts` adds it to Markdown code; ESLint allows it on `<pre>` in templates.
  Highlighting is quiet: comments and punctuation muted, keywords and literals in the accent,
  function names semibold, everything else ink.
- **Separators.** Inline " · " separators are preceded by a no-break space, so a line never
  starts with "·".
- **Motion.** Links animate their underline, buttons their colour and arrow, and the hero graphic
  its amber edges and outcome ring. Page navigations cross-fade through `@view-transition`,
  without JavaScript: the header is its own layer and stays still, and when the language changes
  the filled `EN | VI` mark slides to its new place. Switching theme cross-fades too, where the
  browser supports view transitions. All motion stops under `prefers-reduced-motion`.
- **Status** is always written out in text, never shown by colour alone. `StatusBadge` adds a
  small glyph that repeats it: an open circle (Exploring), a half circle (In progress), a full
  circle (Completed), a diamond (Experimental) and pause bars (Paused). `StatusTrack` shows
  Exploring → In progress → Completed as three bars, filled up to the current stage, with every
  stage named and the current one marked `aria-current="step"` and set in ink. Experimental and
  Paused are not stages on that line, so they show the label alone.

## Checks

Automated, on every pull request:

- **Contrast:** `tests/design-tokens.test.ts`, for both themes, on the page and the sheet.
- **CSS:** `audit-dist.ts` checks the budget (20 KB gzip in total; about 7.5 KB today), that
  every `url()` in the CSS exists, and that font preloads are valid.
- **Script:** `audit-dist.ts` allows only `/theme.js` (1 KB gzip budget), loaded once per page
  from `<head>`.
- **Templates:** ESLint accessibility rules.

Manual, before merging a design change. Use the style guide plus the changed pages, at 360, 768,
1280 and 1920 px, in both themes:

- **Overflow:** no horizontal scrolling.
- **axe:** no violations.
- **Keyboard:** a walk-through with the skip link and a visible focus ring everywhere.
- **Fonts:** files downloaded on first view stay within budget.
- **Glyphs:** the Vietnamese glyph test renders every character in the web font itself. Chrome
  DevTools → Elements → Computed → "Rendered Fonts" must list only Bricolage Grotesque or Be
  Vietnam Pro, never a system font.
