/**
 * Builders for schema.org JSON-LD. Pure, so the output is unit-tested.
 *
 * Privacy rule (docs/content-guide.md): the Person has a job title and no employer.
 * Never add `worksFor`, `affiliation` or `alumniOf`; scripts/audit-dist.ts rejects them.
 */
import type { Locale } from '../i18n/config.ts';
import { locales } from '../i18n/config.ts';
import { isoDate } from '../i18n/format.ts';
import { t } from '../i18n/ui.ts';
import { profiles, siteUrl, wordmark } from './site.ts';

type JsonLd = Record<string, unknown>;

const personId = `${siteUrl}/#person`;
const websiteId = `${siteUrl}/#website`;

function absolute(path: string): string {
  return new URL(path, siteUrl).href;
}

/** The site owner. Names follow the page language; the other spelling is an alternate name. */
export function person(locale: Locale): JsonLd {
  const otherNames = locales
    .filter((other) => other !== locale)
    .map((other) => t(other)['site.name']);
  return {
    '@type': 'Person',
    '@id': personId,
    name: t(locale)['site.name'],
    alternateName: otherNames.filter((name) => name !== t(locale)['site.name']),
    jobTitle: 'Engineering Manager',
    description: t(locale)['site.role'],
    url: `${siteUrl}/`,
    ...(profiles.length > 0 && { sameAs: profiles.map((profile) => profile.url) }),
  };
}

export function website(): JsonLd {
  return {
    '@type': 'WebSite',
    '@id': websiteId,
    name: wordmark,
    url: `${siteUrl}/`,
    inLanguage: [...locales],
    author: { '@id': personId },
  };
}

/** About page: a profile page about the site owner. */
export function profilePage(locale: Locale, path: string): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: absolute(path),
    inLanguage: locale,
    mainEntity: person(locale),
    isPartOf: { '@id': websiteId },
  };
}

/** Home page: the site and its owner. */
export function homeGraph(locale: Locale): JsonLd {
  return { '@context': 'https://schema.org', '@graph': [website(), person(locale)] };
}

export interface ArticleInput {
  locale: Locale;
  /** URL path of the article, e.g. "/blog/my-post/". */
  path: string;
  title: string;
  description: string;
  publishedAt: Date;
  updatedAt?: Date | undefined;
  /** URL path of the social image, e.g. "/og/default-en.png". */
  imagePath: string;
}

/** A blog post. */
export function blogPosting(input: ArticleInput): JsonLd {
  const url = absolute(input.path);
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: input.title,
    description: input.description,
    inLanguage: input.locale,
    url,
    mainEntityOfPage: url,
    datePublished: isoDate(input.publishedAt),
    dateModified: isoDate(input.updatedAt ?? input.publishedAt),
    image: absolute(input.imagePath),
    author: { '@type': 'Person', '@id': personId, name: t(input.locale)['site.name'] },
    isPartOf: { '@id': websiteId },
  };
}

/**
 * Serialises JSON-LD for a <script type="application/ld+json"> element. "<", ">" and "&"
 * are escaped so that text can never close the element early.
 */
export function serializeJsonLd(data: JsonLd): string {
  return JSON.stringify(data)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026');
}
