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
import { parsePostId, sortPosts, versionsFor } from '../lib/posts.ts';
import { projectSlug, sortProjects } from '../lib/projects.ts';

export type HomeData = CollectionEntry<'home'>['data'];
export type CorePage = CollectionEntry<'pages'>;
export type ProjectMeta = CollectionEntry<'projectMeta'>['data'];

/** A project in one language: the shared facts plus that language's text. */
export interface Project {
  slug: string;
  order: number;
  meta: ProjectMeta;
  entry: CollectionEntry<'projects'>;
}

/** A blog post in one language. */
export interface Post {
  slug: string;
  locale: Locale;
  publishedAt: Date;
  entry: CollectionEntry<'blog'>;
}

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

/**
 * The projects in a language, in list order. A project needs its meta.yaml and the text in
 * that language (validate-content requires every language, so in practice all are present).
 */
export async function getProjects(locale: Locale): Promise<Project[]> {
  const metas = new Map(
    (await getCollection('projectMeta')).map((entry) => [projectSlug(entry.id), entry.data]),
  );
  const projects = (await getCollection('projects'))
    .filter((entry) => entry.id.endsWith(`/${locale}`))
    .flatMap((entry) => {
      const slug = projectSlug(entry.id);
      const meta = metas.get(slug);
      return meta ? [{ slug, order: meta.order, meta, entry }] : [];
    });
  return sortProjects(projects);
}

/**
 * getStaticPaths for the projects route of one language (src/pages/projects/[...slug].astro):
 * the index at /projects/ plus one page per project, or nothing until a project exists.
 */
export async function projectPaths(locale: Locale) {
  const projects = await getProjects(locale);
  if (projects.length === 0) return [];
  return [
    { params: { slug: undefined }, props: { slug: undefined } },
    ...projects.map(({ slug }) => ({ params: { slug }, props: { slug } })),
  ];
}

let cachedPosts: Promise<Post[]> | undefined;

/**
 * Every published post in every language, newest first. Drafts show only in `astro dev`.
 * Read once per production build, like the page ids above.
 */
function allPosts(): Promise<Post[]> {
  const read = async () => {
    const entries = await getCollection('blog', ({ data }) => import.meta.env.DEV || !data.draft);
    return sortPosts(
      entries.map((entry) => ({
        ...parsePostId(entry.id),
        publishedAt: entry.data.publishedAt,
        entry,
      })),
    );
  };
  if (!import.meta.env.PROD) return read();
  return (cachedPosts ??= read());
}

/**
 * The posts a list in this language shows, newest first: each post once, in this language
 * where that version exists and otherwise in the other one.
 */
export async function getPosts(locale: Locale): Promise<Post[]> {
  return sortPosts(versionsFor(await allPosts(), locale));
}

/** One post in a language, and the languages it exists in. */
export async function getPost(
  locale: Locale,
  slug: string,
): Promise<{ post: Post; available: Locale[] } | undefined> {
  const versions = (await allPosts()).filter((post) => post.slug === slug);
  const post = versions.find((version) => version.locale === locale);
  return post && { post, available: versions.map((version) => version.locale) };
}

/**
 * getStaticPaths for the blog route of one language (src/pages/blog/[...slug].astro). The
 * index exists in every language as soon as there is one post, because the language switcher
 * falls back to it; a post gets a page only in the languages it is written in.
 */
export async function postPaths(locale: Locale) {
  const posts = await allPosts();
  if (posts.length === 0) return [];
  return [
    { params: { slug: undefined }, props: { slug: undefined } },
    ...posts
      .filter((post) => post.locale === locale)
      .map(({ slug }) => ({ params: { slug }, props: { slug } })),
  ];
}

/** Locale-neutral paths of the pages that exist in a language, for the navigation. */
export async function existingPaths(locale: Locale): Promise<Set<string>> {
  const paths = new Set((await corePagesIn(locale)).map((name) => `/${name}/`));
  if ((await getProjects(locale)).length > 0) paths.add('/projects/');
  if ((await allPosts()).length > 0) paths.add('/blog/');
  return paths;
}
