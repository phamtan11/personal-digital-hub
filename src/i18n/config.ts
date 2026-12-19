/**
 * Locale configuration. Keep in sync with `i18n` in astro.config.mjs.
 * English is the default and is served without a prefix; Vietnamese lives under /vi/.
 * See docs/adr/0002-i18n-url-scheme.md.
 */
export const locales = ['en', 'vi'] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'en';

/** Each language's own name for itself, used by the language switcher. */
export const localeNames = {
  en: 'English',
  vi: 'Tiếng Việt',
} as const satisfies Record<Locale, string>;

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}
