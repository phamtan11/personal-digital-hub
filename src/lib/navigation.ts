/**
 * Primary navigation. An item appears in the header only once its page exists
 * (`ready: true`), so the site never links to a page that is not built yet.
 * Flip `ready` in the phase that ships the page (docs/plan-v1.md, section 6).
 */
import type { UiKey } from '../i18n/ui.ts';

export interface NavItem {
  /** Key in src/i18n/ui.ts for the link text. */
  labelKey: UiKey;
  /** Locale-neutral path. */
  path: string;
  ready: boolean;
}

export const navItems: readonly NavItem[] = [
  { labelKey: 'nav.about', path: '/about/', ready: false },
  { labelKey: 'nav.projects', path: '/projects/', ready: false },
  { labelKey: 'nav.notes', path: '/notes/', ready: false },
  { labelKey: 'nav.now', path: '/now/', ready: false },
  { labelKey: 'nav.contact', path: '/contact/', ready: false },
];

/** How a nav item relates to the current page: the page itself, a page inside its section, or neither. */
export function navState(itemPath: string, currentPath: string): 'page' | 'section' | 'none' {
  if (currentPath === itemPath) return 'page';
  if (currentPath.startsWith(itemPath)) return 'section';
  return 'none';
}
