import type { AstroIntegration } from 'astro';

/**
 * Adds the style guide at /styleguide/ in `astro dev` and in Workers Builds preview
 * builds (any branch other than main). Production builds, and the CI build that the
 * audit checks, never contain it.
 */
export function styleguide(): AstroIntegration {
  return {
    name: 'styleguide',
    hooks: {
      'astro:config:setup': ({ command, injectRoute, logger }) => {
        const isPreviewDeployment =
          process.env.WORKERS_CI === '1' && process.env.WORKERS_CI_BRANCH !== 'main';
        if (command !== 'dev' && !isPreviewDeployment) return;
        injectRoute({
          pattern: '/styleguide',
          entrypoint: new URL('../styleguide/StyleguidePage.astro', import.meta.url),
        });
        logger.info('style guide available at /styleguide/');
      },
    },
  };
}
