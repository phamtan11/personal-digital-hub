/**
 * Primary navigation. An item appears in the header only once its page exists in the
 * current language, so the site never links to a page that is not built. Which pages exist
 * is decided by the content (src/data/content.ts), not by a flag.
 */
import type { UiKey } from '../i18n/ui.ts';

export interface NavItem {
  /** Key in src/i18n/ui.ts for the link text. */
  labelKey: UiKey;
  /** Locale-neutral path. */
  path: string;
}

export const navItems: readonly NavItem[] = [
  { labelKey: 'nav.about', path: '/about/' },
  { labelKey: 'nav.projects', path: '/projects/' },
  { labelKey: 'nav.notes', path: '/notes/' },
  { labelKey: 'nav.now', path: '/now/' },
  { labelKey: 'nav.contact', path: '/contact/' },
];

/** The nav items whose pages exist, in navigation order. */
export function visibleNavItems(existingPaths: ReadonlySet<string>): NavItem[] {
  return navItems.filter((item) => existingPaths.has(item.path));
}

/** How a nav item relates to the current page: the page itself, a page inside its section, or neither. */
export function navState(itemPath: string, currentPath: string): 'page' | 'section' | 'none' {
  if (currentPath === itemPath) return 'page';
  if (currentPath.startsWith(itemPath)) return 'section';
  return 'none';
}
