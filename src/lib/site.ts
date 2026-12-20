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
 * Public profiles (GitHub, LinkedIn), listed on the Contact page and as `sameAs` in
 * structured data. Empty until Tan confirms the URLs: never guess a profile URL.
 */
export const profiles: readonly Profile[] = [];

/** Open Graph locale codes. */
export const ogLocales = { en: 'en_GB', vi: 'vi_VN' } as const;
