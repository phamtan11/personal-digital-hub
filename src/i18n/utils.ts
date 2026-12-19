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

/** hreflang alternates for a pathname: one per locale, plus x-default pointing at the default locale. */
export function alternatesFor(pathname: string): Alternate[] {
  const { path } = parsePath(pathname);
  return [
    ...locales.map((locale) => ({ hreflang: locale, path: localizePath(path, locale) })),
    { hreflang: 'x-default', path: localizePath(path, defaultLocale) },
  ];
}
