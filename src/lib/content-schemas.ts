/**
 * Schemas for the content collections (wired up in src/content.config.ts). No Astro runtime
 * imports, so the same rules run in the build and under `node --test`.
 *
 * Every object is strict: an unknown or misspelt key is an error, not silently ignored.
 * Messages are written for the person editing the file. See docs/content-guide.md.
 */
import { z } from 'astro/zod';

/** The core pages, each required in every language once it exists. */
export const corePageNames = ['about', 'now', 'contact'] as const;
export type CorePageName = (typeof corePageNames)[number];

export const projectStatuses = [
  'exploring',
  'in-progress',
  'experimental',
  'completed',
  'paused',
] as const;
export type ProjectStatus = (typeof projectStatuses)[number];

/** The blog categories: stories first, then the V1 topics. Labels live in src/i18n/ui.ts. */
export const postCategories = [
  'story',
  'data-engineering',
  'ai-engineering',
  'architecture',
  'engineering-management',
  'learning',
] as const;
export type PostCategory = (typeof postCategories)[number];

/** Fixed disclaimers a project can show; their text lives in src/i18n/ui.ts. */
export const projectDisclaimers = ['not-investment-advice', 'not-affiliated-buffett'] as const;
export type ProjectDisclaimer = (typeof projectDisclaimers)[number];

/** Non-empty, trimmed text with a length limit. */
function text(max: number) {
  return z
    .string()
    .trim()
    .min(1, 'Must not be empty')
    .max(max, `Keep it to ${max} characters or fewer`);
}

const dateMessage = 'Expected a date written as YYYY-MM-DD, e.g. 2026-12-20';

/**
 * A calendar date written as YYYY-MM-DD. YAML may already have turned it into a Date
 * (at UTC midnight); a quoted string is accepted too. Impossible dates are rejected.
 */
export const calendarDate = z.union([z.date(), z.string()]).transform((value, context) => {
  if (value instanceof Date) {
    if (!Number.isNaN(value.getTime())) return value;
  } else if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00Z`);
    if (!Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)) return date;
  }
  context.addIssue({ code: 'custom', message: dateMessage });
  return z.NEVER;
});

/** A month written as YYYY-MM, for start dates that don't need a day. */
export const yearMonth = z
  .string({ error: 'Expected a month written as YYYY-MM in quotes, e.g. "2026-03"' })
  .regex(/^\d{4}-(?:0[1-9]|1[0-2])$/, 'Expected a month written as YYYY-MM, e.g. "2026-03"');

/** Only public https:// links are published. */
const publicUrl = z.url({
  protocol: /^https$/,
  error: 'Expected a full public URL starting with https://',
});

/** src/content/home/<locale>.yaml */
export const homeSchema = z.strictObject({
  /** Short personal introduction under the hero. */
  intro: text(320),
  /** Core interests: exactly four, e.g. Data, AI, Engineering, Leadership. */
  focus: z
    .array(z.strictObject({ title: text(40), line: text(160) }))
    .length(4, 'List exactly four focus areas'),
  /** "What I believe": three to six principles. */
  principles: z
    .array(z.strictObject({ title: text(60), line: text(200) }))
    .min(3, 'List at least three principles')
    .max(6, 'List at most six principles'),
});

/** src/content/pages/<locale>/{about,now,contact}.md */
export const pageSchema = z.strictObject({
  title: text(70),
  description: text(160),
  /** Shown on the page, and checked for staleness on the Now page. */
  updatedAt: calendarDate,
});

/** src/content/projects/<slug>/meta.yaml: facts that do not depend on the language. */
export const projectMetaSchema = z.strictObject({
  status: z.enum(projectStatuses, {
    error: `Expected one of: ${projectStatuses.join(', ')}`,
  }),
  featured: z.boolean().default(false),
  /** Position in lists, lowest first. */
  order: z.number().int().min(0),
  startedAt: yearMonth,
  updatedAt: calendarDate,
  /** Technologies actually in use, not planned ones. */
  stack: z.array(text(40)).default([]),
  /** Only links to things that exist and are public. */
  links: z
    .strictObject({
      repo: publicUrl.optional(),
      live: publicUrl.optional(),
      docs: publicUrl.optional(),
    })
    .default({}),
  disclaimers: z
    .array(
      z.enum(projectDisclaimers, {
        error: `Expected one of: ${projectDisclaimers.join(', ')}`,
      }),
    )
    .default([]),
});

/** src/content/projects/<slug>/<locale>.md */
export const projectSchema = z.strictObject({
  name: text(60),
  /** One sentence, also used as the meta description. */
  summary: text(160),
  problem: text(600),
  objectives: z.array(text(200)).min(1, 'List at least one objective'),
  learnings: z.array(text(200)).optional(),
});

/** src/content/blog/<locale>/<slug>.md */
export const postSchema = z
  .strictObject({
    title: text(100),
    description: text(160),
    publishedAt: calendarDate,
    updatedAt: calendarDate.optional(),
    category: z.enum(postCategories, {
      error: `Expected one of: ${postCategories.join(', ')}`,
    }),
    /** Drafts are left out of production builds. */
    draft: z.boolean().default(false),
  })
  .refine((post) => !post.updatedAt || post.updatedAt >= post.publishedAt, {
    message: 'updatedAt must not be earlier than publishedAt',
    path: ['updatedAt'],
  });
