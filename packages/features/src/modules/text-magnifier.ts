import type { FeatureModule, HostContext } from '@a11yw/core';
import { blockAt, styleOverlay, trackPointer } from '../pointer';
import type { PointerTrack } from '../pointer';

interface State {
  tip: HTMLElement;
  track: PointerTrack;
  onKey: (e: KeyboardEvent) => void;
}
const states = new WeakMap<HostContext, State>();
const MAX_CHARS = 280;

/**
 * Text magnifier: shows the text under the pointer (or the focused or tapped element) in a large tooltip.
 * The tooltip is aria-hidden: screen-reader users already get the text, and repeating it
 * would be noise.
 *
 * WCAG 1.4.13: Esc dismisses the tooltip without moving the pointer or focus. It stays hidden
 * until the pointer or focus reaches a different block, and it never takes pointer events,
 * so it can't block what is underneath.
 */
export const textMagnifier: FeatureModule<boolean> = {
  id: 'textMagnifier',
  group: 'text',
  levels: [false, true],
  apply(_v, ctx) {
    if (states.has(ctx)) return;
    const tip = styleOverlay(ctx.doc.createElement('div'), {
      position: 'fixed',
      pointerEvents: 'none',
      maxWidth: 'min(520px, calc(100vw - 32px))',
      padding: '12px 16px',
      background: '#111',
      color: '#fff',
      border: '2px solid #fff',
      borderRadius: '8px',
      font: '600 28px/1.35 system-ui, "Noto Sans", "Noto Sans Devanagari", sans-serif',
      boxShadow: '0 6px 24px rgba(0,0,0,.4)',
      display: 'none',
      whiteSpace: 'pre-wrap',
      overflowWrap: 'anywhere',
    });
    tip.setAttribute('data-part', 'magnifier');
    ctx.overlay.appendChild(tip);

    let shown: Element | null = null;
    let dismissed: Element | null = null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || tip.style.display === 'none') return;
      tip.style.display = 'none';
      dismissed = shown;
    };
    ctx.doc.addEventListener('keydown', onKey, true);

    const track = trackPointer(ctx, ({ x, y, target, focus }) => {
      const block = blockAt(ctx, target);
      shown = block;
      if (block && block === dismissed) return;
      dismissed = null;
      const raw = block ? textOf(block) : '';
      if (!raw) {
        tip.style.display = 'none';
        return;
      }
      tip.textContent = raw.length > MAX_CHARS ? `${raw.slice(0, MAX_CHARS)}…` : raw;
      tip.style.display = 'block';
      const vw = ctx.win.innerWidth;
      const vh = ctx.win.innerHeight;
      const tw = tip.offsetWidth || 400;
      const th = tip.offsetHeight || 60;
      const left = Math.min(Math.max(16, x - tw / 2), vw - tw - 16);
      const below = y + (focus ? 40 : 28);
      const top = below + th > vh - 8 ? Math.max(8, y - th - 28) : below;
      tip.style.left = `${left}px`;
      tip.style.top = `${top}px`;
    });
    states.set(ctx, { tip, track, onKey });
  },
  remove(ctx) {
    const st = states.get(ctx);
    if (!st) return;
    st.track.stop();
    ctx.doc.removeEventListener('keydown', st.onKey, true);
    st.tip.remove();
    states.delete(ctx);
  },
};

function textOf(el: Element): string {
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    return (el.value || el.placeholder || el.getAttribute('aria-label') || '').trim();
  }
  if (el instanceof HTMLImageElement) return (el.alt || '').trim();
  return (el.textContent ?? '').replace(/\s+/g, ' ').trim();
}
