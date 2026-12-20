import type { SatteriProcessorOptions } from '@astrojs/markdown-satteri';

type HastPlugin = NonNullable<SatteriProcessorOptions['hastPlugins']>[number];

/**
 * Makes every Markdown code block a keyboard stop. Long lines scroll sideways
 * instead of wrapping, and a scrolling region must be focusable so keyboard
 * users can scroll it (WCAG 2.1.1; axe rule `scrollable-region-focusable`).
 */
export const focusableCodeBlocks = {
  name: 'focusable-code-blocks',
  element: {
    filter: ['pre'],
    visit(node, ctx) {
      ctx.setProperty(node, 'tabIndex', 0);
    },
  },
} satisfies HastPlugin;
