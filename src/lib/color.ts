/**
 * Colour helpers for the design tokens: WCAG 2 contrast ratios, and reading the tokens
 * out of src/styles/global.css so tests and the style guide check the real values
 * rather than a copy.
 */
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

export type Theme = 'light' | 'dark';
export type Palette = Record<Theme, Record<string, string>>;

const hex = '#[0-9a-f]{3,6}';
const declaration = new RegExp(
  `--color-([\\w-]+):\\s*(?:(${hex})|light-dark\\(\\s*(${hex})\\s*,\\s*(${hex})\\s*\\))\\s*;`,
  'gi',
);

function collect(block: string): Palette {
  const palette: Palette = { light: {}, dark: {} };
  for (const [, name, both, light, dark] of block.matchAll(declaration)) {
    if (!name) continue;
    const values = both ? [both, both] : [light, dark];
    if (values[0] && values[1]) {
      palette.light[name] = values[0];
      palette.dark[name] = values[1];
    }
  }
  return palette;
}

function block(css: string, opening: RegExp, label: string): string {
  const body = new RegExp(`${opening.source}\\s*\\{([\\s\\S]*?)\\n\\}`).exec(css)?.[1];
  if (!body) throw new Error(`No ${label} block found`);
  return body;
}

export interface ColorTokens {
  /** The `--color-*` tokens of the `@theme` block: the page, per theme. */
  base: Palette;
  /** The tokens the off-white `surface-sheet` band redefines, per theme. */
  sheet: Palette;
}

/**
 * Reads the colour tokens from src/styles/global.css. Values are either one hex colour or
 * `light-dark(light, dark)`.
 */
export function readColorTokens(css: string): ColorTokens {
  return {
    base: collect(block(css, /@theme/, '@theme')),
    sheet: collect(block(css, /@utility surface-sheet/, '@utility surface-sheet')),
  };
}
