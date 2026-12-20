import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import { renderSitemap, sitemapEntry } from '../lib/sitemap.ts';
import type { SitemapEntry } from '../lib/sitemap.ts';

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return htmlFiles(path);
    return name.endsWith('.html') ? [path] : [];
  });
}

/** Writes dist/sitemap.xml after the build, from the pages' own canonical and hreflang tags. */
export function sitemap(): AstroIntegration {
  return {
    name: 'sitemap',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const outDir = fileURLToPath(dir);
        const entries = htmlFiles(outDir)
          .map((file) => sitemapEntry(readFileSync(file, 'utf8')))
          .filter((entry): entry is SitemapEntry => entry !== undefined);
        writeFileSync(join(outDir, 'sitemap.xml'), renderSitemap(entries));
        logger.info(`sitemap.xml lists ${entries.length} page(s)`);
      },
    },
  };
}
