/**
 * Content collections. The schemas live in src/lib/content-schemas.ts; this file only says
 * where each collection's files are. Layout and rules: docs/content-guide.md and
 * docs/adr/0004-content-model.md. scripts/validate-content.ts rejects files that these
 * patterns would silently skip (a misspelt folder or file name).
 *
 * Entry ids are the file path without its extension, e.g. "en/about", "vi/my-note",
 * "github-radar/en" or "github-radar/meta".
 */
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { locales } from './i18n/config.ts';
import {
  corePageNames,
  homeSchema,
  noteSchema,
  pageSchema,
  projectMetaSchema,
  projectSchema,
} from './lib/content-schemas.ts';

const localeGlob = `{${locales.join(',')}}`;

function files(directory: string, pattern: string) {
  return glob({
    base: `./src/content/${directory}`,
    pattern,
    generateId: ({ entry }) => entry.replace(/\.(?:md|ya?ml)$/, ''),
  });
}

export const collections = {
  home: defineCollection({ loader: files('home', `${localeGlob}.yaml`), schema: homeSchema }),
  pages: defineCollection({
    loader: files('pages', `${localeGlob}/{${corePageNames.join(',')}}.md`),
    schema: pageSchema,
  }),
  projectMeta: defineCollection({
    loader: files('projects', '*/meta.yaml'),
    schema: projectMetaSchema,
  }),
  projects: defineCollection({
    loader: files('projects', `*/${localeGlob}.md`),
    schema: projectSchema,
  }),
  notes: defineCollection({
    loader: files('notes', `${localeGlob}/*.md`),
    schema: noteSchema,
  }),
};
