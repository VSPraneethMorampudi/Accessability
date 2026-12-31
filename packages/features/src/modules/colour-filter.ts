import { ALLOWED, OWN_ATTR } from '@a11yw/core';
import type { ColourFilter, ColourStrength, FeatureModule, HostContext } from '@a11yw/core';
import { classModule } from '../class-module';

/**
 * Colour-vision correction ("daltonize"): C = I + E·(I − S), where S is the Machado et al. (2009)
 * full-severity simulation and E moves the lost difference into channels the person can see
 * (red stays red for protan and deutan; the red-green difference is added to green and blue).
 * The same three steps Android's system colour correction uses (simulate, take the error, spread it).
 *
 * Applied in linear RGB, the space the Machado matrices are defined in (and Android works in).
 * Done in gamma-encoded sRGB instead, it made the site's own red "error" and green "success" badges
 * slightly harder to tell apart for deuteranopes; in linear RGB the same pair is 47% more distinct.
 *
 * Two strengths, like the intensity sliders in iOS, Windows and Android: full for colour-blind
 * (dichromat) users and mild, half the correction, for the more common colour-weak (anomalous)
 * users, who need less shift and get more natural colours. C(s) = I + s·(C − I).
 * Approximate by nature: it helps many people tell colours apart; it does not restore colour.
 */
const FULL: Record<Exclude<ColourFilter, 'off'>, number[]> = {
  protanopia: [1, 0, 0, 0.479, 0.477, 0.044, 0.597, -0.689, 1.091],
  deuteranopia: [1, 0, 0, 0.163, 0.725, 0.112, 0.455, -0.645, 1.191],
  tritanopia: [0.799, 0.125, 0.075, 0.078, 1.069, -0.148, 0.055, 0.048, 0.897],
};
const ID = [1, 0, 0, 0, 1, 0, 0, 0, 1];
/** feColorMatrix values (4x5) for a 3x3 matrix scaled towards identity by strength s. */
export function matrixValues(m: number[], s: number): string {
  const r = m.map((v, i) => +(ID[i]! + s * (v - ID[i]!)).toFixed(4));
  // Each row must sum to exactly 1 so white and greys stay untouched (the published matrices are
  // rounded to 3 decimals, which would tint white by 0.1%): the diagonal absorbs the rounding.
  for (const d of [0, 4, 8]) {
    const row = Math.floor(d / 3) * 3;
    r[d] = +(1 - (r[row]! + r[row + 1]! + r[row + 2]! - r[d]!)).toFixed(4);
  }
  return [
    ...r.slice(0, 3),
    0,
    0,
    ...r.slice(3, 6),
    0,
    0,
    ...r.slice(6, 9),
    0,
    0,
    0,
    0,
    0,
    1,
    0,
  ].join(' ');
}
const NS = 'http://www.w3.org/2000/svg';
const classes = classModule(
  'colourFilter',
  'colour',
  ALLOWED.colourFilter as readonly ColourFilter[],
);
const defs = new WeakMap<HostContext, SVGSVGElement>();

/** The <filter> elements live in one hidden, zero-size SVG at the end of <body>. */
function ensureDefs(ctx: HostContext): void {
  if (defs.has(ctx)) return;
  const svg = ctx.doc.createElementNS(NS, 'svg');
  svg.setAttribute(OWN_ATTR, 'filters');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  Object.assign(svg.style, { position: 'absolute', width: '0', height: '0', overflow: 'hidden' });
  for (const [type, m] of Object.entries(FULL)) {
    for (const [suffix, strength] of [
      ['', 1],
      ['-mild', 0.5],
    ] as const) {
      const f = ctx.doc.createElementNS(NS, 'filter');
      f.setAttribute('id', `a11yw-${type}${suffix}`);
      f.setAttribute('color-interpolation-filters', 'linearRGB');
      const cm = ctx.doc.createElementNS(NS, 'feColorMatrix');
      cm.setAttribute('type', 'matrix');
      cm.setAttribute('values', matrixValues(m, strength));
      f.appendChild(cm);
      svg.appendChild(f);
    }
  }
  ctx.doc.body.appendChild(svg);
  defs.set(ctx, svg);
}

export const colourFilter: FeatureModule<ColourFilter> = {
  ...classes,
  apply(value, ctx) {
    ensureDefs(ctx);
    classes.apply(value, ctx);
  },
  remove(ctx) {
    classes.remove(ctx);
    defs.get(ctx)?.remove();
    defs.delete(ctx);
  },
};

/** Strength of the correction. Only classes: the filters for both strengths are always in the SVG. */
export const colourStrength = classModule(
  'colourStrength',
  'colour',
  ALLOWED.colourStrength as readonly ColourStrength[],
);
