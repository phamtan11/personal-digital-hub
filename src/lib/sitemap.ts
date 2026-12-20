/**
 * Builds sitemap.xml from the built pages themselves: every page with a canonical URL is
 * listed with the hreflang alternates it declares, so the sitemap cannot disagree with the
 * pages. Pages marked noindex (404, style guide) are left out.
 */
import { metaContent, tags } from './html.ts';

export interface SitemapEntry {
  loc: string;
  alternates: { hreflang: string; href: string }[];
  /** YYYY-MM-DD, from the page's article:modified_time, when it has one. */
  lastmod?: string | undefined;
}

/** The sitemap entry for one built page, or undefined if the page is not to be indexed. */
export function sitemapEntry(html: string): SitemapEntry | undefined {
  if (metaContent(html, 'robots')?.includes('noindex')) return undefined;
  const links = tags(html, 'link');
  const loc = links.find((link) => link.rel === 'canonical')?.href;
  if (!loc) return undefined;
  const alternates = links
    .filter((link) => link.rel === 'alternate' && link.hreflang && link.href)
    .map((link) => ({ hreflang: link.hreflang ?? '', href: link.href ?? '' }));
  return { loc, alternates, lastmod: metaContent(html, 'article:modified_time') };
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

/** The sitemap document, with entries sorted by URL for stable output. */
export function renderSitemap(entries: SitemapEntry[]): string {
  const urls = [...entries]
    .sort((a, b) => a.loc.localeCompare(b.loc))
    .map((entry) =>
      [
        '  <url>',
        `    <loc>${escapeXml(entry.loc)}</loc>`,
        ...(entry.lastmod ? [`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`] : []),
        ...entry.alternates.map(
          (alternate) =>
            `    <xhtml:link rel="alternate" hreflang="${escapeXml(alternate.hreflang)}" href="${escapeXml(alternate.href)}"/>`,
        ),
        '  </url>',
      ].join('\n'),
    );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}
