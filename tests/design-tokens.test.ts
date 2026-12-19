import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { formatDate, isoDate } from '../src/i18n/format.ts';
import {
  contrastRatio,
  readAccentCandidates,
  readThemeColors,
  type ThemedColor,
} from '../src/lib/color.ts';

const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
const colors = readThemeColors(css);
const candidates = readAccentCandidates(css);
const themes = ['light', 'dark'] as const;

function token(name: string): ThemedColor {
  const color = colors[name];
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
  // [foreground, background, minimum ratio]. Text pairs need 4.5:1 (WCAG AA);
  // body text aims for 7:1 (AAA). The accent marks focus rings and small labels.
  const textPairs: [string, string, number][] = [
    ['ink', 'paper', 7],
    ['ink', 'paper-raised', 7],
    ['muted', 'paper', 4.5],
    ['muted', 'paper-raised', 4.5],
    ['accent', 'paper', 4.5],
    ['accent', 'paper-raised', 4.5],
  ];

  for (const theme of themes) {
    for (const [foreground, background, minimum] of textPairs) {
      it(`${foreground} on ${background} meets ${minimum}:1 in the ${theme} theme`, () => {
        const ratio = contrastRatio(token(foreground)[theme], token(background)[theme]);
        assert.ok(ratio >= minimum, `${ratio.toFixed(2)}:1 is below ${minimum}:1`);
      });
    }
  }

  it('declares at least one accent candidate, each meeting 4.5:1 on paper in both themes', () => {
    assert.ok(Object.keys(candidates).length > 0, 'no .accent-* candidates found');
    for (const [name, accent] of Object.entries(candidates)) {
      for (const theme of themes) {
        const ratio = contrastRatio(accent[theme], token('paper')[theme]);
        assert.ok(ratio >= 4.5, `${name} (${theme}) is ${ratio.toFixed(2)}:1`);
      }
    }
  });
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
