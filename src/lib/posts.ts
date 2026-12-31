/**
 * Pure rules for the blog collection (docs/content-guide.md, "Blog"): ids, ordering, which
 * language version a list shows, and reading time. No Astro imports, so they run under
 * `node --test` as well as in the build.
 */
import { isLocale } from '../i18n/config.ts';
import type { Locale } from '../i18n/config.ts';

/** "vi/my-post" → { locale: "vi", slug: "my-post" }. */
export function parsePostId(id: string): { locale: Locale; slug: string } {
  const slash = id.indexOf('/');
  const locale = id.slice(0, slash);
  if (slash === -1 || !isLocale(locale)) throw new Error(`Unexpected blog entry id: ${id}`);
  return { locale, slug: id.slice(slash + 1) };
}

/** Newest first; equal dates fall back to the slug, so builds are stable. */
export function sortPosts<T extends { slug: string; publishedAt: Date }>(posts: readonly T[]): T[] {
  return [...posts].sort(
    (a, b) => b.publishedAt.getTime() - a.publishedAt.getTime() || a.slug.localeCompare(b.slug),
  );
}

/**
 * One version of each post for a list in `locale`: that language's version, or the other
 * language's when the post is not translated (lists mark it with its language).
 */
export function versionsFor<T extends { slug: string; locale: Locale }>(
  posts: readonly T[],
  locale: Locale,
): T[] {
  const bySlug = new Map<string, T>();
  for (const post of posts) {
    if (!bySlug.has(post.slug) || post.locale === locale) bySlug.set(post.slug, post);
  }
  return [...bySlug.values()];
}

const wordsPerMinute = 220;

/** Whole minutes to read a Markdown body, at least one. Code blocks are not counted. */
export function readingMinutes(markdown: string): number {
  const words = markdown
    .replace(/^(`{3,}|~{3,})[\s\S]*?^\1/gm, '')
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
  return Math.max(1, Math.round(words / wordsPerMinute));
}
