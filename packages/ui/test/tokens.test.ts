import { contrastRatio, resolveConfig } from '@a11yw/core';
import { describe, expect, it } from 'vitest';
import { buildUiCss, onColor, tokens } from '../src';

const configFor = (theme: 'default' | 'ux4g') =>
  resolveConfig({ theme }, { doc: document, availableLocales: ['en'] });

/** The panel wears the visitor's page colours, so every one of its colour schemes has to hold up. */
const SCHEMES = {
  light: [configFor('default').theme.accent, configFor('ux4g').theme.accent],
  dark: [tokens.accent.dark],
  contrastDark: [tokens.accent.contrastDark],
  contrastLight: [tokens.accent.contrastLight],
  peach: [tokens.accent.peach],
} as const;

/** Guards the widget's own colour contrast (WCAG 1.4.3 text 4.5:1, 1.4.11 controls and focus 3:1). */
describe('panel colours meet WCAG 2.2 AA', () => {
  for (const [name, accents] of Object.entries(SCHEMES) as [
    keyof typeof SCHEMES,
    readonly string[],
  ][]) {
    const s = tokens[name];
    const backgrounds = [s.surface, s.alt];

    it(`${name}: text and quiet text >= 4.5:1, also under the pointer`, () => {
      for (const bg of backgrounds) {
        expect(contrastRatio(s.text, bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(s.muted, bg)).toBeGreaterThanOrEqual(4.5);
      }
    });

    it(`${name}: edges of controls >= 3:1`, () => {
      for (const bg of backgrounds) expect(contrastRatio(s.line, bg)).toBeGreaterThanOrEqual(3);
    });

    it(`${name}: the accent works as a link, a focus frame and a button`, () => {
      for (const accent of accents) {
        expect(contrastRatio(accent, s.surface)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(accent, s.alt)).toBeGreaterThanOrEqual(3);
        expect(contrastRatio(accent, onColor(accent))).toBeGreaterThanOrEqual(4.5);
      }
    });
  }

  it('what is written on yellow can be read', () => {
    expect(contrastRatio(tokens.onSignal, tokens.signal)).toBeGreaterThanOrEqual(4.5);
  });

  it('a light brand colour is swapped for a readable one on the dark panel', () => {
    const css = buildUiCss(configFor('ux4g'));
    expect(contrastRatio(configFor('ux4g').theme.accent, tokens.dark.surface)).toBeLessThan(4.5);
    expect(css).toMatch(
      new RegExp(
        `color-scheme:dark;--surface:${tokens.dark.surface}[^}]*--accent:${tokens.accent.dark}`,
      ),
    );
  });
});

describe('panel stylesheet', () => {
  const css = buildUiCss(configFor('default'));

  it('has targets of at least 44px', () => {
    expect(tokens.size.target).toBeGreaterThanOrEqual(44);
  });

  it('supports forced colours and shows keyboard focus', () => {
    expect(css).toContain('@media (forced-colors:active)');
    expect(css).toContain(':focus-visible');
  });

  it('moves only for people who did not ask for less motion', () => {
    const calm = css.slice(0, css.indexOf('@media (prefers-reduced-motion:no-preference)'));
    expect(calm).not.toMatch(/transition|animation|@keyframes/);
  });

  it('never dims the page behind the panel, because the page is the preview', () => {
    expect(css).toContain('.panel::backdrop{background:none}');
  });
});
