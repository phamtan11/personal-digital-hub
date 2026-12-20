/** Site-wide constants shared by astro.config.mjs, layouts and scripts. */
export const siteUrl = 'https://tanpk.id.vn';

export const wordmark = 'TANPK';

export const repositoryUrl = 'https://github.com/phamtan11/personal-digital-hub';

export interface Profile {
  /** Service name, the same in every language, e.g. "GitHub". */
  label: string;
  url: string;
}

/**
 * Public profiles, confirmed by Tan on 2026-12-20. Listed on the Contact page and in the
 * footer, and as `sameAs` in structured data. Never guess a profile URL.
 */
export const profiles: readonly Profile[] = [
  { label: 'GitHub', url: 'https://github.com/phamtan11' },
  { label: 'LinkedIn', url: 'https://www.linkedin.com/in/tanpk16' },
];

/** Open Graph locale codes. */
export const ogLocales = { en: 'en_GB', vi: 'vi_VN' } as const;
