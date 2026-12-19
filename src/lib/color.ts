/**
 * Colour helpers for the design tokens: WCAG 2 contrast ratios, and reading the
 * `light-dark()` tokens out of src/styles/global.css so tests and the style guide
 * check the real values rather than a copy.
 */
export interface ThemedColor {
  light: string;
  dark: string;
}

type Rgb = readonly [number, number, number];

function parseHex(hex: string): Rgb {
  const digits = hex.replace(/^#/, '');
  const full = digits.length === 3 ? [...digits].map((digit) => digit + digit).join('') : digits;
  if (!/^[0-9a-f]{6}$/i.test(full)) throw new Error(`Not a hex colour: ${hex}`);
  return [0, 2, 4].map((offset) => parseInt(full.slice(offset, offset + 2), 16)) as unknown as Rgb;
}

/** WCAG 2 relative luminance. */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }) as unknown as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 contrast ratio between two colours, from 1 to 21. */
export function contrastRatio(foreground: string, background: string): number {
  const [lighter, darker] = [relativeLuminance(foreground), relativeLuminance(background)].sort(
    (a, b) => b - a,
  ) as [number, number];
  return (lighter + 0.05) / (darker + 0.05);
}

const themedDeclaration =
  /--color-([\w-]+):\s*light-dark\(\s*(#[0-9a-f]{3,6})\s*,\s*(#[0-9a-f]{3,6})\s*\)/gi;

function collect(block: string): Record<string, ThemedColor> {
  const colors: Record<string, ThemedColor> = {};
  for (const [, name, light, dark] of block.matchAll(themedDeclaration)) {
    if (name && light && dark) colors[name] = { light, dark };
  }
  return colors;
}

/** The `--color-*` tokens declared in the stylesheet's `@theme` block. */
export function readThemeColors(css: string): Record<string, ThemedColor> {
  const theme = /@theme\s*\{([\s\S]*?)\n\}/.exec(css)?.[1];
  if (!theme) throw new Error('No @theme block found');
  return collect(theme);
}

/** Accent candidates declared as `.accent-<name> { --color-accent: light-dark(…) }`. */
export function readAccentCandidates(css: string): Record<string, ThemedColor> {
  const candidates: Record<string, ThemedColor> = {};
  for (const [, name, body] of css.matchAll(/\.accent-([\w-]+)\s*\{([^}]*)\}/g)) {
    const accent = name && body ? collect(body).accent : undefined;
    if (name && accent) candidates[name] = accent;
  }
  return candidates;
}
