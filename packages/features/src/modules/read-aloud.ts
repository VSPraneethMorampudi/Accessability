import { CLASS_FNS } from '@a11yw/core';
import type { FeatureModule, HostContext } from '@a11yw/core';
import { setClasses } from '../class-module';
import { getSpeaker } from '../read-aloud/speaker';

const CLASSES = CLASS_FNS.readAloud!(true, 'rem');
const INTERACTIVE =
  'a[href], button, input, select, textarea, label, summary, video, audio, [role="button"], [role="link"], [role="tab"], [role="menuitem"], [contenteditable=""], [contenteditable="true"]';
const READABLE = 'p, li, h1, h2, h3, h4, h5, h6, td, th, blockquote, figcaption, dd, dt, caption';

const handlers = new WeakMap<HostContext, (e: MouseEvent) => void>();

/**
 * Click-to-read. With it on, clicking a paragraph, heading, list item or table cell reads it.
 * Clicks on links, buttons and form fields behave exactly as normal.
 */
export const readAloud: FeatureModule<boolean> = {
  id: 'readAloud',
  group: 'audio',
  levels: [false, true],
  apply(_v, ctx) {
    if (handlers.has(ctx)) return;
    setClasses(ctx.root, CLASSES, CLASSES);
    const onClick = (e: MouseEvent) => {
      const t = e.target instanceof ctx.win.Element ? e.target : null;
      if (!t || ctx.isWidgetNode(t) || t.closest(INTERACTIVE)) return;
      const block = t.closest(READABLE);
      if (block) void getSpeaker(ctx).readElement(block);
    };
    ctx.doc.addEventListener('click', onClick);
    handlers.set(ctx, onClick);
  },
  remove(ctx) {
    setClasses(ctx.root, CLASSES, []);
    const h = handlers.get(ctx);
    if (h) ctx.doc.removeEventListener('click', h);
    handlers.delete(ctx);
    getSpeaker(ctx).stop();
  },
};
