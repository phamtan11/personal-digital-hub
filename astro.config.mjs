// @ts-check
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { localizedNotFound } from './src/integrations/localized-not-found.ts';
import { sitemap } from './src/integrations/sitemap.ts';
import { styleguide } from './src/integrations/styleguide.ts';
import { siteUrl } from './src/lib/site.ts';

// See docs/architecture.md and docs/adr/ for the reasoning behind each setting.
export default defineConfig({
  site: siteUrl,
  output: 'static',
  // Canonical URLs end with "/" and match how Cloudflare Pages serves
  // directory-style pages (about/index.html at /about/) without a redirect hop.
  trailingSlash: 'always',
  build: {
    format: 'directory',
    // External stylesheets only: lets the CSP in public/_headers forbid inline styles.
    inlineStylesheets: 'never',
  },
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'vi'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  integrations: [localizedNotFound(), styleguide(), sitemap()],
  vite: {
    plugins: [tailwindcss()],
  },
});
