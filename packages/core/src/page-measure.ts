/**
 * Measurements the loader and the modules both need before changing anything.
 * They read computed styles only; they never write to the page.
 */

/** Root font-size as the site set it (e.g. '10px' on 62.5% sites), measured with our class off. */
export function measureBaseFontSize(doc: Document): string {
  const fs = doc.defaultView?.getComputedStyle(doc.documentElement).fontSize;
  return fs && /^\d+(\.\d+)?px$/.test(fs) ? fs : '16px';
}

/** The canvas colour inverted, so invert mode doesn't leave white text on the white body background. */
export function invertedCanvasColor(doc: Document): string {
  const win = doc.defaultView;
  const pick = (el: Element | null) => (el && win ? win.getComputedStyle(el).backgroundColor : '');
  const parse = (c: string) =>
    c
      .match(/rgba?\(([^)]+)\)/)?.[1]
      ?.split(',')
      .map((n) => parseFloat(n));
  let rgb = parse(pick(doc.body));
  if (!rgb || rgb[3] === 0) rgb = parse(pick(doc.documentElement));
  if (!rgb || rgb[3] === 0 || rgb.length < 3) rgb = [255, 255, 255];
  const [r = 255, g = 255, b = 255] = rgb;
  return `rgb(${255 - r},${255 - g},${255 - b})`;
}
