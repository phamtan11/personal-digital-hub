import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { formatDate, isoDate } from '../src/i18n/format.ts';
import { contrastRatio, readColorTokens } from '../src/lib/color.ts';

const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
const tokens = readColorTokens(css);
const surfaces = ['base', 'sheet'] as const;
const themes = ['light', 'dark'] as const;

function token(
  surface: (typeof surfaces)[number],
  theme: (typeof themes)[number],
  name: string,
): string {
  // The sheet redefines the tokens it needs; anything else falls back to the page's value.
  const color = tokens[surface][theme][name] ?? tokens.base[theme][name];
  assert.ok(color, `missing --color-${name}`);
  return color;
}

describe('contrast ratio', () => {
  it('matches the WCAG reference values', () => {
    assert.equal(contrastRatio('#000000', '#ffffff'), 21);
    assert.equal(contrastRatio('#777777', '#777777'), 1);
    assert.equal(Math.round(contrastRatio('#767676', '#ffffff') * 100) / 100, 4.54);
  });
});

describe('design tokens', () => {
  it('the sheet redefines every colour that carries text or marks a boundary', () => {
    for (const name of ['paper', 'paper-raised', 'ink', 'ink-soft', 'muted', 'rule', 'accent']) {
      assert.ok(tokens.sheet.light[name], `surface-sheet does not set --color-${name}`);
    }
  });

  // [foreground, background, minimum ratio]. Text pairs need 4.5:1 (WCAG AA); body text
  // aims for 7:1 (AAA). Control borders and the focus ring need 3:1 (WCAG 1.4.11).
  const pairs: [string, string, number][] = [
    ['ink', 'paper', 7],
    ['ink', 'paper-raised', 7],
    ['ink-soft', 'paper', 7],
    ['ink-soft', 'paper-raised', 7],
    ['muted', 'paper', 4.5],
    ['muted', 'paper-raised', 4.5],
    ['accent', 'paper', 4.5],
    ['accent', 'paper-raised', 4.5],
    ['on-mark', 'mark', 4.5],
    ['rule-strong', 'paper', 3],
    ['rule-strong', 'paper-raised', 3],
  ];

  for (const theme of themes) {
    for (const surface of surfaces) {
      for (const [foreground, background, minimum] of pairs) {
        it(`${foreground} on ${background} meets ${minimum}:1 (${theme} theme, ${surface})`, () => {
          const ratio = contrastRatio(
            token(surface, theme, foreground),
            token(surface, theme, background),
          );
          assert.ok(ratio >= minimum, `${ratio.toFixed(2)}:1 is below ${minimum}:1`);
        });
      }
    }
  }
});

describe('date formatting', () => {
  // 2026-12-19 18:30 UTC is already 20 December in Vietnam (UTC+7).
  const date = new Date('2026-12-19T18:30:00Z');

  it('uses Vietnam time for both the label and the machine-readable value', () => {
    assert.equal(isoDate(date), '2026-12-20');
    assert.match(formatDate(date, 'en'), /^20 Dec 2026$/);
    assert.match(formatDate(date, 'vi'), /20.*12.*2026/);
  });
});
