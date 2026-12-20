/**
 * Audits the built site against the project's quality bar (docs/architecture.md, "Quality gates").
 * Exits with code 1 and lists every problem found.
 *
 * Usage: node scripts/audit-dist.ts [distDir] [contentDir]   (defaults: dist, src/content)
 *
 * Uses Node built-ins only. The input is this project's own build output, so targeted
 * regular expressions are reliable enough and keep the toolchain dependency-free.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { locales } from '../src/i18n/config.ts';
import { localizePath, parsePath } from '../src/i18n/utils.ts';
import { jsonLdBlocks, metaContent, tags } from '../src/lib/html.ts';
import { siteUrl } from '../src/lib/site.ts';

const distDir = process.argv[2] ?? 'dist';
const contentDir = process.argv[3] ?? 'src/content';
const problems: string[] = [];

/** Structured-data keys that would disclose an employer (docs/content-guide.md). */
const forbiddenJsonLdKeys = ['worksFor', 'affiliation', 'alumniOf'];

/** Performance budget from docs/plan-v1.md §5: all CSS together, gzip-compressed. */
const cssBudgetBytes = 20 * 1024;

/** The only script allowed (docs/adr/0007-theme-toggle-script.md), and its gzip budget. */
const themeScript = '/theme.js';
const scriptBudgetBytes = 1024;

function report(page: string, message: string): void {
  problems.push(`${page}: ${message}`);
}

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? listFiles(path) : [path];
  });
}

/** Maps a URL path to the file Cloudflare static assets would serve for it, or undefined if none. */
function fileForPath(path: string): string | undefined {
  const candidate = path.endsWith('/') ? join(distDir, path, 'index.html') : join(distDir, path);
  return existsSync(candidate) ? candidate : undefined;
}

if (!existsSync(distDir)) {
  console.error(`audit-dist: "${distDir}" does not exist. Run "npm run build" first.`);
  process.exit(1);
}

const files = listFiles(distDir);
const htmlFiles = files.filter((file) => file.endsWith('.html'));

for (const file of files.filter((candidate) => /\.(?:m?js|cjs)$/.test(candidate))) {
  const path = `/${relative(distDir, file).split(sep).join('/')}`;
  if (path !== themeScript) {
    report(path, `JavaScript file shipped to the browser (only ${themeScript} is allowed)`);
  } else {
    const bytes = gzipSync(readFileSync(file)).length;
    if (bytes > scriptBudgetBytes)
      report(path, `${bytes} bytes gzip exceeds the ${scriptBudgetBytes}-byte budget`);
  }
}
if (htmlFiles.length === 0) report(distDir, 'no HTML pages found');

// The style guide is built only for `astro dev` and preview deployments.
if (existsSync(join(distDir, 'styleguide')))
  report('/styleguide/', 'the style guide must not be part of a production build');

// Stylesheets: size budget, and every url() they reference exists
const cssFiles = files.filter((file) => file.endsWith('.css'));
const cssText = new Map(cssFiles.map((file) => [file, readFileSync(file, 'utf8')]));
const cssGzipBytes = cssFiles.reduce(
  (total, file) => total + gzipSync(readFileSync(file)).length,
  0,
);
if (cssGzipBytes > cssBudgetBytes) {
  report('CSS', `${(cssGzipBytes / 1024).toFixed(1)} KB gzip exceeds the 20 KB budget`);
}
for (const [file, css] of cssText) {
  for (const [, reference] of css.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) {
    if (!reference || /^(?:data:|https?:|#)/.test(reference)) continue;
    const path = reference.split(/[?#]/)[0] ?? '';
    const target = path.startsWith('/') ? join(distDir, path) : join(dirname(file), path);
    if (!existsSync(target)) report(relative(distDir, file), `url(${reference}) does not exist`);
  }
}
const allCss = [...cssText.values()].join('\n');

// Draft notes must never be published (docs/content-guide.md, "Drafts").
const notesDir = join(contentDir, 'notes');
const draftPaths = locales.flatMap((locale) => {
  const dir = join(notesDir, locale);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith('.md'))
    .filter((name) => /^draft:\s*true\s*$/m.test(readFileSync(join(dir, name), 'utf8')))
    .map((name) => localizePath(`/notes/${name.replace(/\.md$/, '')}/`, locale));
});
for (const path of draftPaths) {
  if (fileForPath(path)) report(path, 'draft note is in the build');
}

/** Canonical URLs of every indexable page, compared with the sitemap below. */
const indexablePages = new Set<string>();

/** hreflang → absolute URL, per page URL, for the reciprocity check below. */
const alternatesByPage = new Map<string, Map<string, string>>();

for (const file of htmlFiles) {
  const urlPath = `/${relative(distDir, file).split(sep).join('/')}`.replace(/index\.html$/, '');
  const isNotFound = /(?:^|\/)404\.html$/.test(urlPath);
  const html = readFileSync(file, 'utf8');
  const page = urlPath;

  // Language
  const lang = tags(html, 'html')[0]?.lang;
  const expectedLang = parsePath(urlPath.replace(/404\.html$/, '')).locale;
  if (lang !== expectedLang)
    report(page, `<html lang="${lang ?? ''}">, expected "${expectedLang}"`);

  // Title, description, heading
  const titles = [...html.matchAll(/<title>([^<]*)<\/title>/g)].map((match) => match[1]?.trim());
  if (titles.length !== 1 || !titles[0]) report(page, 'needs exactly one non-empty <title>');
  const description = metaContent(html, 'description');
  if (!description?.trim()) report(page, 'missing <meta name="description">');
  const h1Count = (html.match(/<h1[\s>]/g) ?? []).length;
  if (h1Count !== 1) report(page, `has ${h1Count} <h1> elements, expected 1`);

  // Structured data must be valid JSON-LD and must never name an employer
  for (const block of jsonLdBlocks(html)) {
    try {
      const data: unknown = JSON.parse(block);
      if ((data as Record<string, unknown>)['@context'] !== 'https://schema.org')
        report(page, 'JSON-LD lacks "@context": "https://schema.org"');
    } catch {
      report(page, 'JSON-LD is not valid JSON');
    }
    for (const key of forbiddenJsonLdKeys) {
      if (block.includes(`"${key}"`)) report(page, `JSON-LD must not contain "${key}"`);
    }
  }

  // Only JSON-LD and the theme script, which must be external and render-blocking in
  // <head> so a saved theme applies before the first paint. No inline styles. The CSP in
  // public/_headers (script-src 'self', style-src 'self') depends on this.
  const scripts = tags(html, 'script');
  for (const script of scripts) {
    if (script.type === 'application/ld+json' || script.src === themeScript) continue;
    report(page, `contains a <script> other than JSON-LD and ${themeScript}`);
  }
  const head = /<head[\s>][\s\S]*?<\/head>/i.exec(html)?.[0] ?? '';
  const themeTag = new RegExp(`<script src="${themeScript}"></script>`);
  if (!themeTag.test(head))
    report(
      page,
      `must load <script src="${themeScript}"></script> in <head>, without async or defer`,
    );
  if (scripts.filter((script) => script.src === themeScript).length > 1)
    report(page, `loads ${themeScript} more than once`);
  if (/<style[\s>]/i.test(html)) report(page, 'contains an inline <style> element');
  if (/\sstyle="/i.test(html)) report(page, 'contains an inline style="" attribute');

  // Internal links resolve, and page links follow the trailing-slash policy
  const references = [...tags(html, 'a'), ...tags(html, 'link')]
    .map((attributes) => attributes.href)
    .filter((href): href is string => href?.startsWith('/') === true && !href.startsWith('//'));
  for (const reference of references) {
    const path = reference.split(/[?#]/)[0] ?? '';
    const isFile = (path.split('/').pop() ?? '').includes('.');
    if (!isFile && !path.endsWith('/')) report(page, `link "${reference}" lacks a trailing slash`);
    else if (!fileForPath(path)) report(page, `broken internal link "${reference}"`);
  }

  const links = tags(html, 'link');

  // A preloaded font must be one the stylesheet uses, or the browser downloads it twice.
  for (const preload of links.filter((link) => link.rel === 'preload')) {
    if (preload.as === 'font' && !('crossorigin' in preload))
      report(page, `font preload ${preload.href ?? ''} lacks crossorigin`);
    if (preload.as === 'font' && preload.href && !allCss.includes(preload.href))
      report(page, `preloaded font ${preload.href} is not used by any stylesheet`);
  }

  if (isNotFound) {
    const robots = metaContent(html, 'robots') ?? '';
    if (!robots.includes('noindex')) report(page, 'not-found page must be marked noindex');
    if (links.some((link) => link.rel === 'canonical'))
      report(page, 'not-found page has a canonical URL');
    continue;
  }

  // Canonical URL: absolute, on the production origin, and pointing at this page
  const canonicals = links.filter((link) => link.rel === 'canonical');
  const expectedCanonical = new URL(urlPath, siteUrl).href;
  if (canonicals.length !== 1 || canonicals[0]?.href !== expectedCanonical) {
    report(
      page,
      `canonical must be exactly one <link rel="canonical" href="${expectedCanonical}">`,
    );
  }

  // hreflang alternates: the page itself and x-default, plus every language in which the
  // same page exists, each pointing at a built page
  const alternates = new Map<string, string>();
  for (const link of links.filter(
    (candidate) => candidate.rel === 'alternate' && candidate.hreflang,
  )) {
    alternates.set(link.hreflang ?? '', link.href ?? '');
  }
  const { locale: pageLocale, path: neutralPath } = parsePath(urlPath);
  if (alternates.get(pageLocale) !== expectedCanonical)
    report(page, `missing hreflang="${pageLocale}" alternate pointing at itself`);
  if (!alternates.has('x-default')) report(page, 'missing hreflang="x-default" alternate');
  for (const locale of locales.filter((other) => other !== pageLocale)) {
    const exists = fileForPath(localizePath(neutralPath, locale)) !== undefined;
    if (exists && !alternates.has(locale))
      report(page, `missing hreflang="${locale}": the page exists in that language`);
  }
  for (const [hreflang, href] of alternates) {
    if (!href.startsWith(`${siteUrl}/`))
      report(page, `hreflang="${hreflang}" is not absolute on ${siteUrl}`);
    else if (!fileForPath(new URL(href).pathname))
      report(page, `hreflang="${hreflang}" points at a missing page ${href}`);
  }

  // Sharing metadata (Open Graph)
  const ogUrl = metaContent(html, 'og:url');
  if (ogUrl !== expectedCanonical) report(page, 'og:url must equal the canonical URL');
  for (const key of ['og:title', 'og:description', 'og:image:alt', 'twitter:card']) {
    if (!metaContent(html, key)?.trim()) report(page, `missing ${key}`);
  }
  if (!['website', 'article'].includes(metaContent(html, 'og:type') ?? ''))
    report(page, 'og:type must be "website" or "article"');
  const ogImage = metaContent(html, 'og:image') ?? '';
  if (!ogImage.startsWith(`${siteUrl}/`))
    report(page, `og:image must be an absolute URL on ${siteUrl}`);
  else if (!fileForPath(new URL(ogImage).pathname))
    report(page, `og:image points at a missing file ${ogImage}`);
  indexablePages.add(expectedCanonical);

  alternatesByPage.set(expectedCanonical, alternates);
}

// Reciprocity: if page A lists page B as an alternate, page B must list page A.
for (const [pageUrl, alternates] of alternatesByPage) {
  for (const [hreflang, targetUrl] of alternates) {
    if (hreflang === 'x-default' || targetUrl === pageUrl) continue;
    const targetAlternates = alternatesByPage.get(targetUrl);
    if (targetAlternates && ![...targetAlternates.values()].includes(pageUrl)) {
      report(
        new URL(pageUrl).pathname,
        `hreflang="${hreflang}" target ${targetUrl} does not link back`,
      );
    }
  }
}

// The sitemap lists exactly the indexable pages.
const sitemapFile = join(distDir, 'sitemap.xml');
if (!existsSync(sitemapFile)) report('/sitemap.xml', 'missing');
else {
  const listed = new Set(
    [...readFileSync(sitemapFile, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      (match) => match[1] ?? '',
    ),
  );
  for (const url of indexablePages) {
    if (!listed.has(url)) report('/sitemap.xml', `does not list ${url}`);
  }
  for (const url of listed) {
    if (!indexablePages.has(url))
      report('/sitemap.xml', `lists ${url}, which is not an indexable page`);
  }
}

if (problems.length > 0) {
  console.error(`audit-dist: ${problems.length} problem(s) in ${htmlFiles.length} page(s):`);
  for (const problem of problems) console.error(`  ✗ ${problem}`);
  process.exit(1);
}
console.log(
  `audit-dist: ${htmlFiles.length} page(s) checked, no problems. ` +
    `CSS ${(cssGzipBytes / 1024).toFixed(1)} KB gzip of ${cssBudgetBytes / 1024} KB budget.`,
);
