/** Site-wide constants shared by astro.config.mjs, layouts and scripts. */
export const siteUrl = 'https://tanpk.id.vn';

export const wordmark = 'TANPK';

export const repositoryUrl = 'https://github.com/phamtan11/personal-digital-hub';

/**
 * Public profile URLs (GitHub, LinkedIn), used for `sameAs` in structured data and on the
 * Contact page. Empty until Tan confirms them in Phase 4: never guess a profile URL.
 */
export const profileUrls: readonly string[] = [];

/** Open Graph locale codes. */
export const ogLocales = { en: 'en_GB', vi: 'vi_VN' } as const;
