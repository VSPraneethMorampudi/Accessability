/**
 * Design tokens for the widget UI.
 *
 * Two ideas hold the design together:
 * - The page is the preview. The panel never dims the page, and it takes on the visitor's own page
 *   colours, text size and font.
 * - Yellow means "you changed this", and nothing else is yellow. It is the black on yellow of Indian
 *   railway station boards and tactile paving. It never carries meaning alone: a changed option also
 *   gets a black frame, a word (On) or a number.
 *
 * packages/ui/test/tokens.test.ts asserts the contrast of every pair below (4.5:1 text, 3:1 lines),
 * so a change that breaks contrast fails CI.
 */
export interface Scheme {
  surface: string;
  /** Hover and quiet notes. */
  alt: string;
  text: string;
  muted: string;
  /** Boundaries of controls (3:1). */
  line: string;
  /** Decorative rules only. */
  hair: string;
}

const schemes = {
  light: {
    surface: '#ffffff',
    alt: '#f3f3f3',
    text: '#1b1b1b',
    muted: '#4d4d4d',
    line: '#6f6f6f',
    hair: '#d9d9d9',
  },
  dark: {
    surface: '#1e1e1e',
    alt: '#2b2b2b',
    text: '#f2f2f2',
    muted: '#c6c6c6',
    line: '#929292',
    hair: '#454545',
  },
  /** The next three match the page colours in core/page-css.ts. */
  contrastDark: {
    surface: '#000000',
    alt: '#222222',
    text: '#ffffff',
    muted: '#e6e6e6',
    line: '#ffffff',
    hair: '#6b6b6b',
  },
  contrastLight: {
    surface: '#ffffff',
    alt: '#ececec',
    text: '#000000',
    muted: '#333333',
    line: '#000000',
    hair: '#8a8a8a',
  },
  peach: {
    surface: '#edd1b0',
    alt: '#f7e6d1',
    text: '#000000',
    muted: '#333333',
    line: '#4a3420',
    hair: '#b28d64',
  },
} satisfies Record<string, Scheme>;

export const tokens = {
  ...schemes,
  /** Used instead of the site's accent where that would be too dark, or where the page has its own link colour. */
  accent: { dark: '#8ab4ff', contrastDark: '#ffffff', contrastLight: '#0000cc', peach: '#0000aa' },
  signal: '#ffc629',
  onSignal: '#000000',
  /** Atkinson Hyperlegible (Braille Institute) for Latin text; the system's own font for Indian scripts. */
  font: '"A11yW Atkinson",system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans","Noto Sans Devanagari","Nirmala UI",Mangal,sans-serif',
  /** For what sits on the page before anyone opens the panel, so visitors who never do download no font. */
  systemFont:
    'system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans","Noto Sans Devanagari","Nirmala UI",Mangal,sans-serif',
  size: {
    /** Smallest target. WCAG 2.2 SC 2.5.8 needs 24px; people with tremor or on phones need more. */
    target: 48,
    trigger: 56,
    panelWidth: 420,
    mobileBreakpoint: 640,
  },
  z: 2147483000,
} as const;
