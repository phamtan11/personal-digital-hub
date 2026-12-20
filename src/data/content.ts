/**
 * Read access to the content collections, for views and route files. This is the only
 * module that queries the collections, so the rules (which pages exist, in which
 * languages) live in one place. It depends on Astro (`astro:content`); the pure rules it
 * uses are in src/lib/.
 */
import { getCollection, getEntry } from 'astro:content';
import type { CollectionEntry } from 'astro:content';
import { locales } from '../i18n/config.ts';
import type { Locale } from '../i18n/config.ts';
import { corePageNames } from '../lib/content-schemas.ts';
import type { CorePageName } from '../lib/content-schemas.ts';

export type HomeData = CollectionEntry<'home'>['data'];
export type CorePage = CollectionEntry<'pages'>;

/** The home page sections for a language, or undefined until they are written. */
export async function getHome(locale: Locale): Promise<HomeData | undefined> {
  return (await getEntry('home', locale))?.data;
}

export async function getCorePage(
  locale: Locale,
  name: CorePageName,
): Promise<CorePage | undefined> {
  return getEntry('pages', `${locale}/${name}`);
}

let cachedPageIds: Promise<Set<string>> | undefined;

/**
 * Ids of all core pages ("en/about", …). Every page's header asks, so production builds
 * read the collection once; the dev server always reads it fresh, so edits show up.
 */
function pageIds(): Promise<Set<string>> {
  const read = async () => new Set((await getCollection('pages')).map((page) => page.id));
  if (!import.meta.env.PROD) return read();
  return (cachedPageIds ??= read());
}

/** The core pages that exist in a language. */
export async function corePagesIn(locale: Locale): Promise<CorePageName[]> {
  const ids = await pageIds();
  return corePageNames.filter((name) => ids.has(`${locale}/${name}`));
}

/** The languages a core page exists in (validate-content requires all of them). */
export async function corePageLocales(name: CorePageName): Promise<Locale[]> {
  const ids = await pageIds();
  return locales.filter((locale) => ids.has(`${locale}/${name}`));
}

/** getStaticPaths for the core page route of one language: one route per existing page. */
export async function corePagePaths(locale: Locale) {
  return (await corePagesIn(locale)).map((name) => ({ params: { page: name }, props: { name } }));
}

/** Locale-neutral paths of the pages that exist in a language, for the navigation. */
export async function existingPaths(locale: Locale): Promise<Set<string>> {
  return new Set((await corePagesIn(locale)).map((name) => `/${name}/`));
}
