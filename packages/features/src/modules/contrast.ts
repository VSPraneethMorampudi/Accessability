import { ALLOWED, allClassesOf, CLASS_FNS, invertedCanvasColor } from '@a11yw/core';
import type { ContrastMode, FeatureModule } from '@a11yw/core';
import { setClasses } from '../class-module';

const LEVELS = ALLOWED.contrast as readonly ContrastMode[];
const ALL = allClassesOf('contrast', LEVELS);

/**
 * Dark, light-high and inverted contrast. Invert filters the page's top-level blocks and
 * re-inverts media so photos look normal; the canvas colour is inverted separately so text
 * isn't left white-on-white where the body background shows through.
 */
export const contrast: FeatureModule<ContrastMode> = {
  id: 'contrast',
  group: 'colour',
  levels: LEVELS,
  apply(value, ctx) {
    setClasses(ctx.root, ALL, []);
    if (value === 'invert') ctx.setVar('--a11yw-inv-bg', invertedCanvasColor(ctx.doc));
    else ctx.setVar('--a11yw-inv-bg', null);
    setClasses(ctx.root, ALL, CLASS_FNS.contrast!(value, 'rem'));
  },
  remove(ctx) {
    setClasses(ctx.root, ALL, []);
    ctx.setVar('--a11yw-inv-bg', null);
  },
};
