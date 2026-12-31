import { h, svg } from '@a11yw/core';
import { ICONS } from './icon-paths';

/** An icon by name (see icon-paths.ts). Always decorative: the text beside it, or the button's label, is the name. */
export function icon(name: string): SVGElement {
  const [outline, tone] = ICONS[name] ?? ICONS.main!;
  return svg(
    'svg',
    {
      class: 'i',
      viewBox: '0 0 256 256',
      fill: 'currentColor',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    tone && svg('path', { class: 'tone', d: tone }),
    svg('path', { d: outline }),
  );
}

/** The same font stacks the page uses, so samples and the reader show the real font. */
export const FONT_STACK: Record<string, string> = {
  readable: '"A11yW Atkinson","Atkinson Hyperlegible",Verdana,sans-serif',
  dyslexia: '"A11yW OpenDyslexic",OpenDyslexic,"Comic Sans MS",Verdana,sans-serif',
};

/** Distance of the outer lines from the middle one, per line-height step. */
const LINE_GAP: Record<string, number> = { 0: 3, 1.5: 4.5, 1.8: 6, 2: 7.5 };
const CURSOR = 'M7 3v15l4-4 3 7 3-1.3-3-6.7h6z';
const PICTURE = 'M4 6h16v12H4zM4 16l5-5 4 4 2.5-2.5L20 17';

/**
 * A small sample of what a choice does, shown above its label: a letter at its real size, a swatch
 * in the real colours, the real font. Decorative: the label text is the name.
 */
export function optionArt(key: string, v: string, letter: string): HTMLElement | null {
  const box = (cls: string, ...kids: (Node | string)[]) =>
    h('span', { class: `art ${cls}`, 'aria-hidden': 'true' }, ...kids);
  const draw = (d: string, cls = '') =>
    box(
      'art-svg',
      svg(
        'svg',
        {
          viewBox: '0 0 24 24',
          class: cls,
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': '1.8',
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        },
        svg('path', { d }),
      ),
    );
  const dots = (cls: string, n: number) => box(cls, ...Array.from({ length: n }, () => h('i', {})));
  switch (key) {
    case 'textSize': {
      // The letter sits on the baseline of a 34px line, so all five stand on the same line.
      const a = h('b', {}, letter);
      a.style.fontSize = `${(16 * Number(v)) / 100}px`;
      return box('art-size', a);
    }
    case 'lineHeight': {
      const g = LINE_GAP[v] ?? 3;
      return draw(`M5 ${12 - g}h14M5 12h14M5 ${12 + g}h9`);
    }
    case 'textSpacing': {
      const a = box('art-word', 'abc');
      a.style.letterSpacing = `${Number(v) * 0.12}em`;
      return a;
    }
    case 'font': {
      const a = box('art-word', 'Aa');
      a.style.fontFamily = FONT_STACK[v] ?? 'inherit';
      return a;
    }
    case 'contrast':
      return box(`sw sw-${v}`, h('span', {}, letter), h('span', {}, letter));
    case 'saturation':
      return dots(`sat sat-${v}`, 3);
    case 'colourFilter':
      return dots(`cv cv-${v}`, 2);
    case 'captions':
      return box(`cc cc-${v}`, 'CC');
    case 'bigCursor':
      return draw(CURSOR, `cur-${v}`);
    case 'readingGuide':
      return draw(
        v === 'bar'
          ? 'M5 6h14M5 18h14M3 9.5h18v5H3z'
          : v === 'mask'
            ? 'M5 12h14M3 3h18v5.5H3zM3 15.5h18V21H3z'
            : 'M5 6h14M5 12h14M5 18h14',
      );
    case 'hideImages':
      return draw(v === 'off' ? PICTURE : v === 'all' ? `${PICTURE}M3 3l18 18` : 'M4 6h16v12H4z');
    default:
      return null;
  }
}
