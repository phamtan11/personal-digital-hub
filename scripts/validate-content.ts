/**
 * Enforces the bilingual content rules from docs/adr/0002-i18n-url-scheme.md before a build.
 *
 *   Errors (exit 1):   a core page, the home data or a project is missing a language.
 *   Warnings (exit 0): a note exists in one language only; the Now page is older than
 *                      90 days; the heading structure of a translated pair differs.
 *
 * Usage: node scripts/validate-content.ts [contentDir]   (default: src/content)
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { locales } from '../src/i18n/config.ts';

const contentDir = process.argv[2] ?? 'src/content';
const NOW_MAX_AGE_DAYS = 90;
const errors: string[] = [];
const warnings: string[] = [];

function markdownFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((name) => name.endsWith('.md'));
}

function subdirectories(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((name) => statSync(join(dir, name)).isDirectory());
}

/** Heading levels outside code fences, e.g. "2,2,3": used to spot translations drifting apart. */
function headingOutline(file: string): string {
  const body = readFileSync(file, 'utf8')
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .replace(/^(`{3,}|~{3,})[\s\S]*?^\1/gm, '');
  return [...body.matchAll(/^(#{1,6})\s/gm)].map((match) => match[1]?.length ?? 0).join(',');
}

function compareOutlines(label: string, files: string[]): void {
  const outlines = new Set(files.map(headingOutline));
  if (outlines.size > 1) warnings.push(`${label}: heading structure differs between languages`);
}

/** Files that must exist in every language under <dir>/<locale>/; returns the complete pairs. */
function checkPairs(dir: string, missingIsError: boolean): string[][] {
  const names = new Set(locales.flatMap((locale) => markdownFiles(join(dir, locale))));
  const complete: string[][] = [];
  for (const name of [...names].sort()) {
    const missing = locales.filter((locale) => !existsSync(join(dir, locale, name)));
    if (missing.length === 0) {
      complete.push(locales.map((locale) => join(dir, locale, name)));
      continue;
    }
    const label = relative(contentDir, join(dir, '<locale>', name));
    const message = `${label}: missing ${missing.join(', ')}`;
    (missingIsError ? errors : warnings).push(message);
  }
  return complete;
}

if (!existsSync(contentDir)) {
  console.log(`validate-content: "${contentDir}" does not exist yet, nothing to check.`);
  process.exit(0);
}

// Core pages (About, Now, Contact): every language is required.
const pagesDir = join(contentDir, 'pages');
for (const pair of checkPairs(pagesDir, true)) {
  compareOutlines(`pages/${basename(pair[0] ?? '')}`, pair);
}

// Home page data: one YAML file per language is required.
const homeDir = join(contentDir, 'home');
if (existsSync(homeDir)) {
  for (const locale of locales) {
    if (!existsSync(join(homeDir, `${locale}.yaml`))) errors.push(`home/${locale}.yaml: missing`);
  }
}

// Projects: language-neutral meta.yaml plus one Markdown file per language, all required.
const projectsDir = join(contentDir, 'projects');
for (const slug of subdirectories(projectsDir)) {
  const required = ['meta.yaml', ...locales.map((locale) => `${locale}.md`)];
  const missing = required.filter((name) => !existsSync(join(projectsDir, slug, name)));
  if (missing.length > 0) errors.push(`projects/${slug}: missing ${missing.join(', ')}`);
  else
    compareOutlines(
      `projects/${slug}`,
      locales.map((locale) => join(projectsDir, slug, `${locale}.md`)),
    );
}

// Notes: may be published in one language first, so a missing translation is a warning.
for (const pair of checkPairs(join(contentDir, 'notes'), false)) {
  compareOutlines(`notes/${basename(pair[0] ?? '')}`, pair);
}

// The Now page must not silently go stale.
for (const locale of locales) {
  const nowFile = join(pagesDir, locale, 'now.md');
  if (!existsSync(nowFile)) continue;
  const updatedAt = /^updatedAt:\s*['"]?(\d{4}-\d{2}-\d{2})/m.exec(
    readFileSync(nowFile, 'utf8'),
  )?.[1];
  if (!updatedAt) {
    warnings.push(`pages/${locale}/now.md: no updatedAt date`);
    continue;
  }
  const ageDays = Math.floor((Date.now() - Date.parse(updatedAt)) / 86_400_000);
  if (ageDays > NOW_MAX_AGE_DAYS) {
    warnings.push(
      `pages/${locale}/now.md: last updated ${ageDays} days ago (limit ${NOW_MAX_AGE_DAYS})`,
    );
  }
}

for (const warning of warnings) console.warn(`  ⚠ ${warning}`);
for (const error of errors) console.error(`  ✗ ${error}`);
if (errors.length > 0) {
  console.error(`validate-content: ${errors.length} error(s), ${warnings.length} warning(s).`);
  process.exit(1);
}
console.log(`validate-content: no errors, ${warnings.length} warning(s).`);
