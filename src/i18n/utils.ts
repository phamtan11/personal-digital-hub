/**
 * Pure helpers for locale-aware URL paths. No Astro imports, so they run under
 * `node --test` as well as inside the build.
 */
import { defaultLocale, isLocale, locales } from './config.ts';
import type { Locale } from './config.ts';

/** Paths whose last segment has an extension (e.g. /rss.xml) are files, not pages. */
function isFilePath(path: string): boolean {
  const lastSegment = path.split('/').pop() ?? '';
  return lastSegment.includes('.');
}

/** Normalises a page path to the site's policy: leading and trailing "/". */
export function withTrailingSlash(path: string): string {
  const withLeading = path.startsWith('/') ? path : `/${path}`;
  if (isFilePath(withLeading) || withLeading.endsWith('/')) return withLeading;
  return `${withLeading}/`;
}

/**
 * Splits a URL pathname into its locale and the locale-neutral path.
 * "/vi/about/" → { locale: "vi", path: "/about/" }; "/about/" → { locale: "en", path: "/about/" }.
 */
export function parsePath(pathname: string): { locale: Locale; path: string } {
  const normalised = withTrailingSlash(pathname);
  const [, firstSegment = '', ...rest] = normalised.split('/');
  if (isLocale(firstSegment) && firstSegment !== defaultLocale) {
    return { locale: firstSegment, path: withTrailingSlash(`/${rest.join('/')}`) };
  }
  return { locale: defaultLocale, path: normalised };
}

/** Builds the URL path of a locale-neutral path in a given locale: ("/about/", "vi") → "/vi/about/". */
export function localizePath(path: string, locale: Locale): string {
  const normalised = withTrailingSlash(path);
  return locale === defaultLocale ? normalised : `/${locale}${normalised}`;
}

export interface Alternate {
  hreflang: Locale | 'x-default';
  path: string;
}

/**
 * hreflang alternates for a pathname: one per locale the page exists in, plus x-default,
 * which points at the default locale's version (or the only version, if that is missing).
 */
export function alternatesFor(
  pathname: string,
  available: readonly Locale[] = locales,
): Alternate[] {
  const { path } = parsePath(pathname);
  const present = locales.filter((locale) => available.includes(locale));
  const fallback = present.includes(defaultLocale) ? defaultLocale : present[0];
  return [
    ...present.map((locale) => ({ hreflang: locale, path: localizePath(path, locale) })),
    ...(fallback ? [{ hreflang: 'x-default' as const, path: localizePath(path, fallback) }] : []),
  ];
}

/**
 * Where the language switcher sends a reader who picks `target` (docs/adr/0002): the same
 * page in that language, or, when the page has no translation, that language's version of
 * `fallbackPath` (the section index, which lists what is not translated yet).
 */
export function switchTarget(
  path: string,
  target: Locale,
  available: readonly Locale[] = locales,
  fallbackPath = '/',
): { href: string; translated: boolean } {
  const translated = available.includes(target);
  return { href: localizePath(translated ? path : fallbackPath, target), translated };
}
