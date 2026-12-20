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

const declaration = /--color-([\w-]+):\s*(#[0-9a-f]{3,6})\s*;/gi;

function collect(block: string): Record<string, string> {
  const colors: Record<string, string> = {};
  for (const [, name, value] of block.matchAll(declaration)) {
    if (name && value) colors[name] = value;
  }
  return colors;
}

function block(css: string, opening: RegExp, label: string): string {
  const body = new RegExp(`${opening.source}\\s*\\{([\\s\\S]*?)\\n\\}`).exec(css)?.[1];
  if (!body) throw new Error(`No ${label} block found`);
  return body;
}

export interface ColorTokens {
  /** The `--color-*` tokens of the `@theme` block: the dark page. */
  base: Record<string, string>;
  /** The same tokens as redefined by the off-white `surface-sheet` band. */
  sheet: Record<string, string>;
}

/** Reads the colour tokens of both surfaces from src/styles/global.css. */
export function readColorTokens(css: string): ColorTokens {
  return {
    base: collect(block(css, /@theme/, '@theme')),
    sheet: collect(block(css, /@utility surface-sheet/, '@utility surface-sheet')),
  };
}
