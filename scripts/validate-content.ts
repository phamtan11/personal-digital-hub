/**
 * Checks the shape of src/content before a build (docs/content-guide.md). Each file's
 * fields are checked by the schemas during the build; this script checks what the
 * schemas cannot see: which files exist, and where.
 *
 *   Errors (exit 1):
 *     - a file or folder that is not part of the content model. Astro would silently skip
 *       it, e.g. a misspelt "pages/en/abuot.md" or "notes/eng/x.md";
 *     - a name that is not lowercase kebab-case (names become URLs);
 *     - a core page, the home data or a project missing in one of the languages.
 *   Warnings (exit 0):
 *     - a note that exists in one language only;
 *     - a Now page older than 90 days;
 *     - translations whose heading structures differ.
 *
 * Usage: node scripts/validate-content.ts [contentDir]   (default: src/content)
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { isLocale, locales } from '../src/i18n/config.ts';
import { corePageNames } from '../src/lib/content-schemas.ts';

const contentDir = process.argv[2] ?? 'src/content';
const NOW_MAX_AGE_DAYS = 90;
const corePages: readonly string[] = corePageNames;
const kebabCase = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const errors: string[] = [];
const warnings: string[] = [];

/** Entries of a directory, without hidden files such as .DS_Store. */
function entries(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => !name.startsWith('.'))
    .sort();
}

function isDirectory(path: string): boolean {
  return statSync(path).isDirectory();
}

function label(path: string): string {
  return relative(contentDir, path).split('\\').join('/');
}

function unexpected(path: string, expected: string): void {
  errors.push(`${label(path)}: not part of the content model (expected ${expected})`);
}

/** Heading levels outside code fences, e.g. "2,2,3": used to spot translations drifting apart. */
function headingOutline(file: string): string {
  const body = readFileSync(file, 'utf8')
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .replace(/^(`{3,}|~{3,})[\s\S]*?^\1/gm, '');
  return [...body.matchAll(/^(#{1,6})\s/gm)].map((match) => match[1]?.length ?? 0).join(',');
}

function compareOutlines(name: string, files: string[]): void {
  if (new Set(files.map(headingOutline)).size > 1) {
    warnings.push(`${name}: heading structure differs between languages`);
  }
}

/** Locale folders (pages/, notes/): checks their names and returns the valid ones. */
function localeFolders(dir: string): string[] {
  return entries(dir).filter((name) => {
    const valid = isLocale(name) && isDirectory(join(dir, name));
    if (!valid) unexpected(join(dir, name), `a language folder: ${locales.join(', ')}`);
    return valid;
  });
}

if (!existsSync(contentDir)) {
  console.log(`validate-content: "${contentDir}" does not exist yet, nothing to check.`);
  process.exit(0);
}

for (const name of entries(contentDir)) {
  if (
    !['home', 'pages', 'projects', 'notes'].includes(name) ||
    !isDirectory(join(contentDir, name))
  )
    unexpected(join(contentDir, name), 'home/, pages/, projects/ or notes/');
}

// Home: <locale>.yaml, all languages required once one exists.
const homeDir = join(contentDir, 'home');
const homeFiles = entries(homeDir).filter((name) => {
  const valid = locales.some((locale) => name === `${locale}.yaml`);
  if (!valid) unexpected(join(homeDir, name), `${locales.map((l) => `${l}.yaml`).join(' or ')}`);
  return valid;
});
if (homeFiles.length > 0) {
  for (const locale of locales) {
    if (!homeFiles.includes(`${locale}.yaml`)) errors.push(`home/${locale}.yaml: missing`);
  }
}

// Core pages: <locale>/{about,now,contact}.md, every language required.
const pagesDir = join(contentDir, 'pages');
const pageNames = new Set<string>();
for (const locale of localeFolders(pagesDir)) {
  for (const name of entries(join(pagesDir, locale))) {
    const page = name.replace(/\.md$/, '');
    if (name.endsWith('.md') && corePages.includes(page)) pageNames.add(page);
    else unexpected(join(pagesDir, locale, name), corePages.map((p) => `${p}.md`).join(', '));
  }
}
for (const page of [...pageNames].sort()) {
  const files = locales.map((locale) => join(pagesDir, locale, `${page}.md`));
  const missing = locales.filter((_, index) => !existsSync(files[index] ?? ''));
  if (missing.length > 0) errors.push(`pages/<locale>/${page}.md: missing ${missing.join(', ')}`);
  else compareOutlines(`pages/${page}`, files);
}

// Projects: <slug>/meta.yaml plus <slug>/<locale>.md, all required.
const projectsDir = join(contentDir, 'projects');
const projectFiles = ['meta.yaml', ...locales.map((locale) => `${locale}.md`)];
for (const slug of entries(projectsDir)) {
  const dir = join(projectsDir, slug);
  if (!isDirectory(dir)) {
    unexpected(dir, 'one folder per project');
    continue;
  }
  if (!kebabCase.test(slug)) errors.push(`projects/${slug}: use lowercase-kebab-case`);
  for (const name of entries(dir)) {
    if (!projectFiles.includes(name)) unexpected(join(dir, name), projectFiles.join(', '));
  }
  const missing = projectFiles.filter((name) => !existsSync(join(dir, name)));
  if (missing.length > 0) errors.push(`projects/${slug}: missing ${missing.join(', ')}`);
  else
    compareOutlines(
      `projects/${slug}`,
      locales.map((locale) => join(dir, `${locale}.md`)),
    );
}

// Notes: <locale>/<slug>.md. One language first is allowed, with a warning.
const notesDir = join(contentDir, 'notes');
const noteSlugs = new Set<string>();
for (const locale of localeFolders(notesDir)) {
  for (const name of entries(join(notesDir, locale))) {
    const slug = name.replace(/\.md$/, '');
    if (!name.endsWith('.md')) unexpected(join(notesDir, locale, name), 'Markdown (.md) notes');
    else if (!kebabCase.test(slug))
      errors.push(`notes/${locale}/${name}: use lowercase-kebab-case`);
    else noteSlugs.add(slug);
  }
}
for (const slug of [...noteSlugs].sort()) {
  const files = locales.map((locale) => join(notesDir, locale, `${slug}.md`));
  const missing = locales.filter((_, index) => !existsSync(files[index] ?? ''));
  if (missing.length > 0) warnings.push(`notes/<locale>/${slug}.md: missing ${missing.join(', ')}`);
  else compareOutlines(`notes/${slug}`, files);
}

// Dates must be real. The YAML parser silently turns an impossible date such as 2026-02-30
// into 2 March before the schema sees it, so check the text as written.
function isRealDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function filesUnder(dir: string): string[] {
  return entries(dir).flatMap((name) => {
    const path = join(dir, name);
    return isDirectory(path) ? filesUnder(path) : [path];
  });
}
for (const file of filesUnder(contentDir).filter((path) => /\.(?:md|ya?ml)$/.test(path))) {
  const text = readFileSync(file, 'utf8');
  const data = file.endsWith('.md') ? (/^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? '') : text;
  for (const [, key, value] of data.matchAll(/^(\w+):\s*['"]?(\d{4}-\d{2}-\d{2})\b/gm)) {
    if (value && !isRealDate(value))
      errors.push(`${label(file)}: ${key}: ${value} is not a real date`);
  }
}

// The Now page must not silently go stale.
for (const locale of locales) {
  const nowFile = join(pagesDir, locale, 'now.md');
  if (!existsSync(nowFile)) continue;
  const updatedAt = /^updatedAt:\s*['"]?(\d{4}-\d{2}-\d{2})/m.exec(
    readFileSync(nowFile, 'utf8'),
  )?.[1];
  if (!updatedAt) continue; // The schema reports a missing date during the build.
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
