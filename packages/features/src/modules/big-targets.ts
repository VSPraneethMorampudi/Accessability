import type { FeatureModule, HostContext } from '@a11yw/core';
import { classModule } from '../class-module';

/** On buttons that stand in the line like a word. Height means nothing there, so they get a box. */
const INLINE = 'data-a11yw-inline';
const BUTTONS =
  'a[class*="btn"],a[class*="button"],[role="button"],[role="tab"],[role="menuitem"],summary';
const classes = classModule('bigTargets', 'navigation', [false, true]);

function mark(roots: Element[], { win, isWidgetNode }: HostContext): void {
  for (const root of roots)
    for (const el of [root, ...root.querySelectorAll(BUTTONS)])
      if (el.matches(BUTTONS) && !isWidgetNode(el) && win.getComputedStyle(el).display === 'inline')
        el.setAttribute(INLINE, '');
}

/** Bigger buttons, fields and tick boxes. Links inside sentences are left alone. */
export const bigTargets: FeatureModule<boolean> = {
  ...classes,
  apply(value, ctx) {
    mark([ctx.doc.body], ctx);
    classes.apply(value, ctx);
  },
  onDomChange: mark,
  remove(ctx) {
    classes.remove(ctx);
    ctx.doc.querySelectorAll(`[${INLINE}]`).forEach((el) => el.removeAttribute(INLINE));
  },
};
