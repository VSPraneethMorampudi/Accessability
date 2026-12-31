import type { FeatureModule, HostContext } from '@a11yw/core';
import { blockAt, styleOverlay, trackPointer } from '../pointer';
import type { PointerAt, PointerTrack } from '../pointer';

interface State {
  spot: HTMLElement;
  track: PointerTrack;
}
const states = new WeakMap<HostContext, State>();
const PAD = 8;

/**
 * Focus mode: dims the whole page except the block under the pointer or keyboard focus. On touch
 * screens it is the block a little above the middle of the screen, or the one last tapped.
 * A single overlay element with a huge box-shadow makes the "hole", so nothing in the page
 * is restyled and pointer events pass straight through.
 */
export const focusMode: FeatureModule<boolean> = {
  id: 'focusMode',
  group: 'reading',
  levels: [false, true],
  conflictsWith: ['readingGuide'],
  apply(_v, ctx) {
    if (states.has(ctx)) return;
    const spot = styleOverlay(ctx.doc.createElement('div'), {
      position: 'fixed',
      pointerEvents: 'none',
      borderRadius: '6px',
      boxShadow: '0 0 0 200vmax rgba(0, 0, 0, 0.6)',
      outline: '3px solid #ffeb3b',
      left: '0',
      top: '0',
      width: '100vw',
      height: '0',
    });
    spot.setAttribute('data-part', 'focus-spot');
    ctx.overlay.appendChild(spot);
    let current: Element | null = null;
    const show = ({ target }: PointerAt) => {
      const block = blockAt(ctx, target) ?? current;
      current = block;
      if (!block) return;
      const r = block.getBoundingClientRect();
      Object.assign(spot.style, {
        left: `${r.left - PAD}px`,
        top: `${r.top - PAD}px`,
        width: `${r.width + PAD * 2}px`,
        height: `${r.height + PAD * 2}px`,
      });
    };
    const track = trackPointer(ctx, show, true);
    states.set(ctx, { spot, track });
  },
  remove(ctx) {
    const st = states.get(ctx);
    if (!st) return;
    st.track.stop();
    st.spot.remove();
    states.delete(ctx);
  },
};
