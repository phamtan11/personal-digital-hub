# Content guide

How to write and publish content for the site. The content collections and their schemas
arrive in Phase 3; the rules below apply from the start.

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
| Notes                                               | Both languages preferred. One language first is allowed (CI warns). |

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

Step-by-step instructions for pages, projects and notes will be added in Phase 3, together with
the content schemas.
