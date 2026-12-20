import { existsSync } from 'node:fs';
import { rename, rmdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import { defaultLocale, locales } from '../i18n/config.ts';

/**
 * Astro emits src/pages/vi/404.astro as vi/404/index.html (directory build format),
 * but Workers static assets (not_found_handling: "404-page" in wrangler.jsonc) answer
 * an unmatched URL with the *nearest* 404.html. Moving
 * the file to vi/404.html makes every unknown /vi/* URL show the Vietnamese page.
 */
export function localizedNotFound(): AstroIntegration {
  return {
    name: 'localized-not-found',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const distDir = fileURLToPath(dir);
        for (const locale of locales) {
          if (locale === defaultLocale) continue;
          const emitted = join(distDir, locale, '404', 'index.html');
          if (!existsSync(emitted)) continue;
          await rename(emitted, join(distDir, locale, '404.html'));
          await rmdir(join(distDir, locale, '404'));
          logger.info(`moved ${locale}/404/index.html to ${locale}/404.html`);
        }
      },
    },
  };
}
