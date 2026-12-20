import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import astro from 'eslint-plugin-astro';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores(['dist/', '.astro/', 'node_modules/', 'drafts/']),
  js.configs.recommended,
  tseslint.configs.strict,
  tseslint.configs.stylistic,
  astro.configs.recommended,
  // Accessibility rules for .astro templates (eslint-plugin-jsx-a11y-x, ESLint 10 compatible).
  astro.configs['jsx-a11y-strict'],
  {
    rules: {
      // Code blocks scroll horizontally, and keyboard users can only scroll what they can
      // focus (WCAG 2.1.1), so <pre tabindex="0"> is allowed, as Astro's highlighter emits.
      'astro/jsx-a11y/no-noninteractive-tabindex': [
        'error',
        { tags: ['pre'], roles: ['tabpanel'], allowExpressionValues: true },
      ],
    },
  },
  {
    // The theme toggle (ADR 0007): plain browser JavaScript, served as is from public/.
    files: ['public/theme.js'],
    languageOptions: {
      sourceType: 'script',
      globals: {
        window: 'readonly',
        document: 'readonly',
        localStorage: 'readonly',
        Element: 'readonly',
      },
    },
  },
]);
