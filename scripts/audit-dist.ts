/**
 * Audits the built site against the project's quality bar (docs/architecture.md, "Quality gates").
 * Exits with code 1 and lists every problem found.
 *
 * Usage: node scripts/audit-dist.ts [distDir]   (default: dist)
 *
 * Uses Node built-ins only. The input is this project's own build output, so targeted
 * regular expressions are reliable enough and keep the toolchain dependency-free.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { locales } from '../src/i18n/config.ts';
import { parsePath } from '../src/i18n/utils.ts';
import { siteUrl } from '../src/lib/site.ts';

const distDir = process.argv[2] ?? 'dist';
const problems: string[] = [];

/** Performance budget from docs/plan-v1.md §5: all CSS together, gzip-compressed. */
const cssBudgetBytes = 20 * 1024;

function report(page: string, message: string): void {
  problems.push(`${page}: ${message}`);
}

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? listFiles(path) : [path];
  });
}

type Attributes = Record<string, string>;

/** Returns the attributes of every <tagName ...> start tag in the document. */
function tags(html: string, tagName: string): Attributes[] {
  const startTags = html.match(new RegExp(`<${tagName}\\b[^>]*>`, 'gi')) ?? [];
  return startTags.map((tag) => {
    const attributes: Attributes = {};
    for (const [, name, value] of tag.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) {
      if (name && name.toLowerCase() !== tagName) attributes[name.toLowerCase()] = value ?? '';
    }
    return attributes;
  });
}

/** Maps a URL path to the file Cloudflare Pages would serve for it, or undefined if none. */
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
  report(relative(distDir, file), 'JavaScript file shipped to the browser (budget is 0 KB)');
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
  const description = tags(html, 'meta').find((meta) => meta.name === 'description')?.content;
  if (!description?.trim()) report(page, 'missing <meta name="description">');
  const h1Count = (html.match(/<h1[\s>]/g) ?? []).length;
  if (h1Count !== 1) report(page, `has ${h1Count} <h1> elements, expected 1`);

  // No JavaScript, no inline styles (the CSP in public/_headers depends on this)
  for (const script of tags(html, 'script')) {
    if (script.type !== 'application/ld+json')
      report(page, 'contains a <script> (only JSON-LD is allowed)');
  }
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
    const robots = tags(html, 'meta').find((meta) => meta.name === 'robots')?.content ?? '';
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

  // hreflang alternates: every locale plus x-default, each pointing at a built page
  const alternates = new Map<string, string>();
  for (const link of links.filter(
    (candidate) => candidate.rel === 'alternate' && candidate.hreflang,
  )) {
    alternates.set(link.hreflang ?? '', link.href ?? '');
  }
  for (const hreflang of [...locales, 'x-default']) {
    const href = alternates.get(hreflang);
    if (!href) report(page, `missing hreflang="${hreflang}" alternate`);
    else if (!href.startsWith(`${siteUrl}/`))
      report(page, `hreflang="${hreflang}" is not absolute on ${siteUrl}`);
    else if (!fileForPath(new URL(href).pathname))
      report(page, `hreflang="${hreflang}" points at a missing page ${href}`);
  }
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

if (problems.length > 0) {
  console.error(`audit-dist: ${problems.length} problem(s) in ${htmlFiles.length} page(s):`);
  for (const problem of problems) console.error(`  ✗ ${problem}`);
  process.exit(1);
}
console.log(
  `audit-dist: ${htmlFiles.length} page(s) checked, no problems. ` +
    `CSS ${(cssGzipBytes / 1024).toFixed(1)} KB gzip of ${cssBudgetBytes / 1024} KB budget.`,
);
