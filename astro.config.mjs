// @ts-check
import { satteri } from '@astrojs/markdown-satteri';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { localizedNotFound } from './src/integrations/localized-not-found.ts';
import { sitemap } from './src/integrations/sitemap.ts';
import { styleguide } from './src/integrations/styleguide.ts';
import { focusableCodeBlocks } from './src/lib/markdown.ts';
import { siteUrl } from './src/lib/site.ts';

// See docs/architecture.md and docs/adr/ for the reasoning behind each setting.
export default defineConfig({
  site: siteUrl,
  output: 'static',
  // Canonical URLs end with "/" and match how Cloudflare static assets serve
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
  markdown: {
    // Prism marks code with classes (coloured in src/styles/prose.css). Shiki, the default,
    // writes inline style="" attributes, which the Content-Security-Policy blocks.
    syntaxHighlight: 'prism',
    // Satteri is Astro's default Markdown processor; configured here only to add one plugin.
    processor: satteri({ hastPlugins: [focusableCodeBlocks] }),
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
