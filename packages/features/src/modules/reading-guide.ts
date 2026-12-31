import type { FeatureModule, GuideMode, HostContext } from '@a11yw/core';
import { styleOverlay, trackPointer } from '../pointer';
import type { PointerAt, PointerTrack } from '../pointer';

interface State {
  els: HTMLElement[];
  track: PointerTrack;
}
const states = new WeakMap<HostContext, State>();
const WINDOW = 44; // half-height of the clear window in mask mode at normal text size, px

/**
 * The box of the text line under a point, so the ruler fits that line exactly, whatever its size
 * (a 60px headline or 14px small print). Null when the point is not over text.
 */
function lineAt(doc: Document, x: number, y: number): { top: number; height: number } | null {
  const d = doc as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  let node: Node | undefined;
  let offset = 0;
  if (d.caretPositionFromPoint) {
    const p = d.caretPositionFromPoint(x, y);
    node = p?.offsetNode;
    offset = p?.offset ?? 0;
  } else if (d.caretRangeFromPoint) {
    const r = d.caretRangeFromPoint(x, y);
    node = r?.startContainer;
    offset = r?.startOffset ?? 0;
  }
  const len = node?.nodeType === 3 ? (node.textContent ?? '').length : 0;
  if (!node || !len) return null;
  const range = doc.createRange();
  const o = Math.min(offset, len - 1);
  range.setStart(node, o);
  range.setEnd(node, o + 1);
  const box = range.getBoundingClientRect();
  if (!box.height || y < box.top - 6 || y > box.bottom + 6) return null;
  return { top: box.top, height: box.height };
}

/**
 * Reading guide: a ruler around the current line (bar) or a dimmed page with a clear window (mask) that
 * follows the pointer, or the focused element for keyboard users. On touch screens it stays at one
 * height and the text scrolls through it; a tap moves it. Lives entirely in the widget's overlay;
 * the page DOM is untouched.
 */
export const readingGuide: FeatureModule<GuideMode> = {
  id: 'readingGuide',
  group: 'reading',
  levels: ['off', 'bar', 'mask'],
  conflictsWith: ['focusMode'],
  apply(value, ctx) {
    readingGuide.remove(ctx);
    const base: Partial<CSSStyleDeclaration> = {
      position: 'fixed',
      left: '0',
      right: '0',
      pointerEvents: 'none',
    };
    let els: HTMLElement[];
    if (value === 'bar') {
      els = [
        styleOverlay(ctx.doc.createElement('div'), {
          ...base,
          height: '2.4em',
          // A ruler under the line, like a card held under the text. No fill over the words, so
          // their contrast never drops; the white halo keeps the lines visible on dark pages too.
          background: 'transparent',
          borderTop: '2px solid rgba(11, 95, 255, 0.55)',
          borderBottom: '4px solid #0b5fff',
          boxShadow: '0 0 0 1px rgba(255, 255, 255, 0.9)',
          top: '-100px',
        }),
      ];
    } else {
      const shade = { ...base, background: 'rgba(0, 0, 0, 0.6)' };
      els = [
        styleOverlay(ctx.doc.createElement('div'), { ...shade, top: '0', height: '0' }),
        styleOverlay(ctx.doc.createElement('div'), { ...shade, bottom: '0', height: '0' }),
      ];
    }
    els.forEach((e) => {
      e.setAttribute('data-part', `guide-${value}`);
      ctx.overlay.appendChild(e);
    });
    const move = ({ x, y, still }: PointerAt) => {
      const scale = ctx.settings().textSize / 100;
      if (value === 'bar') {
        // Standing still, it must not hop from line to line as the text scrolls through.
        const line = still ? null : lineAt(ctx.doc, x, y);
        const height = line ? line.height + 10 : 30 * scale + 10;
        const bar = els[0]!;
        bar.style.top = `${line ? line.top - 5 : y - height / 2}px`;
        bar.style.height = `${height}px`;
      } else {
        const half = WINDOW * scale;
        els[0]!.style.height = `${Math.max(0, y - half)}px`;
        els[1]!.style.height = `${Math.max(0, ctx.win.innerHeight - y - half)}px`;
      }
    };
    const track = trackPointer(ctx, move, true);
    states.set(ctx, { els, track });
  },
  remove(ctx) {
    const st = states.get(ctx);
    if (!st) return;
    st.track.stop();
    st.els.forEach((e) => e.remove());
    states.delete(ctx);
  },
};
