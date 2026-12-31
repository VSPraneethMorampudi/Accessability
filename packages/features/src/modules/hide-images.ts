import { ALLOWED, CLASS_FNS, OWN_ATTR, allClassesOf } from '@a11yw/core';
import type { FeatureModule, HideImagesMode, HostContext } from '@a11yw/core';
import { setClasses } from '../class-module';

const LEVELS = ALLOWED.hideImages as readonly HideImagesMode[];
const ALL = allClassesOf('hideImages', LEVELS);
const ALT_SELECTOR = `[${OWN_ATTR}="alt"]`;

const boxes = new WeakMap<HostContext, Set<Element>>();

/**
 * Hides images. Images are hidden *visually only* (stylesheet), so they stay in the
 * accessibility tree and screen-reader output doesn't change. In 'all' mode a box with the
 * image's own description is shown in its place; the box is aria-hidden because assistive
 * tech already reads the image's alt text.
 */
export const hideImages: FeatureModule<HideImagesMode> = {
  id: 'hideImages',
  group: 'reading',
  levels: LEVELS,
  apply(value, ctx) {
    setClasses(ctx.root, ALL, CLASS_FNS.hideImages!(value, 'rem'));
    clearBoxes(ctx);
    if (value === 'all' && ctx.doc.body) addBoxes([ctx.doc.body], ctx);
  },
  onDomChange(added, ctx) {
    if (ctx.settings().hideImages === 'all') addBoxes(added, ctx);
  },
  remove(ctx) {
    setClasses(ctx.root, ALL, []);
    clearBoxes(ctx);
  },
};

function describe(el: Element): string {
  if (el instanceof HTMLImageElement) return (el.getAttribute('alt') ?? '').trim();
  return (el.getAttribute('aria-label') ?? '').trim();
}

function addBoxes(roots: Element[], ctx: HostContext): void {
  let set = boxes.get(ctx);
  if (!set) boxes.set(ctx, (set = new Set()));
  const exclude = ctx.config.exclude;
  const sel = 'img, [role="img"]';
  for (const root of roots) {
    const targets = [...(root.matches(sel) ? [root] : []), ...root.querySelectorAll(sel)];
    for (const el of targets) {
      if (ctx.isWidgetNode(el) || (exclude && el.closest(exclude))) continue;
      const prev = el.previousElementSibling;
      if (prev?.matches(ALT_SELECTOR)) continue;
      const text = describe(el);
      if (!text) continue;
      const box = ctx.doc.createElement('span');
      box.setAttribute(OWN_ATTR, 'alt');
      box.setAttribute('aria-hidden', 'true');
      box.textContent = text;
      el.before(box);
      set.add(box);
    }
  }
}

function clearBoxes(ctx: HostContext): void {
  boxes.get(ctx)?.forEach((b) => b.remove());
  boxes.delete(ctx);
  // Also catch boxes created by an earlier instance (e.g. after a hot reload).
  ctx.doc.querySelectorAll(ALT_SELECTOR).forEach((b) => b.remove());
}
