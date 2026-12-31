import type { HostContext } from '@a11yw/core';

export interface PointerTrack {
  stop(): void;
}

export interface PointerAt {
  x: number;
  y: number;
  target: Element | null;
  /** Moved by keyboard focus, not by a pointer. */
  focus: boolean;
  /** Touch: the point stays where it is and the page scrolls under it. */
  still: boolean;
}

/** Height a reading aid waits at on a touch screen: a little above the middle. */
const REST = 0.4;
/** A touch that moves less than this is a tap, not the start of a scroll. */
const TAP = 10;

/**
 * Follows the pointer and keyboard focus, throttled to one update per animation frame.
 * Keyboard users get the same aid as mouse users: focus moves are reported with the
 * focused element's rectangle.
 *
 * A finger can't hover. With `rest`, the point waits at one height on touch screens, the text
 * scrolls through it, and a tap moves it. Without `rest`, a tap reports what was tapped.
 */
export function trackPointer(
  ctx: HostContext,
  onMove: (at: PointerAt) => void,
  rest = false,
): PointerTrack {
  let frame = 0;
  let last: PointerAt | null = null;
  let down: PointerEvent | null = null;
  const raf =
    ctx.win.requestAnimationFrame?.bind(ctx.win) ??
    ((cb: FrameRequestCallback) => setTimeout(cb, 16));

  const schedule = () => {
    if (frame) return;
    frame = raf(() => {
      frame = 0;
      if (last) onMove(last);
    }) as number;
  };
  const under = (x: number, y: number) => ctx.doc.elementFromPoint?.(x, y) ?? null;
  const restAt = (y: number) => {
    const x = ctx.win.innerWidth / 2;
    last = { x, y, target: under(x, y), focus: false, still: true };
    schedule();
  };

  const move = (e: PointerEvent) => {
    const t = e.target instanceof ctx.win.Element ? e.target : null;
    // Touch moves arrive only until the browser starts scrolling, so they say nothing useful.
    if (e.pointerType === 'touch' || ctx.isWidgetNode(t)) return;
    last = { x: e.clientX, y: e.clientY, target: t, focus: false, still: false };
    schedule();
  };
  const press = (e: PointerEvent) => (down = e.pointerType === 'touch' ? e : null);
  const lift = (e: PointerEvent) => {
    const t = e.target instanceof ctx.win.Element ? e.target : null;
    if (
      !down ||
      ctx.isWidgetNode(t) ||
      Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) > TAP
    )
      return;
    if (rest) return restAt(e.clientY);
    last = { x: e.clientX, y: e.clientY, target: t, focus: false, still: false };
    schedule();
  };
  const focus = (e: FocusEvent) => {
    const t = e.target instanceof ctx.win.Element ? e.target : null;
    if (!t || ctx.isWidgetNode(t)) return;
    const r = t.getBoundingClientRect();
    last = {
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
      target: t,
      focus: true,
      still: false,
    };
    schedule();
  };
  const refresh = () => {
    if (last?.still) last.target = under(last.x, last.y);
    if (last) schedule();
  };
  if (rest && ctx.win.matchMedia?.('(pointer: coarse)').matches) restAt(ctx.win.innerHeight * REST);

  ctx.doc.addEventListener('pointermove', move, { passive: true });
  ctx.doc.addEventListener('pointerdown', press, { passive: true });
  ctx.doc.addEventListener('pointerup', lift, { passive: true });
  ctx.doc.addEventListener('focusin', focus);
  ctx.win.addEventListener('scroll', refresh, { passive: true });
  ctx.win.addEventListener('resize', refresh, { passive: true });

  return {
    stop() {
      ctx.doc.removeEventListener('pointermove', move);
      ctx.doc.removeEventListener('pointerdown', press);
      ctx.doc.removeEventListener('pointerup', lift);
      ctx.doc.removeEventListener('focusin', focus);
      ctx.win.removeEventListener('scroll', refresh);
      ctx.win.removeEventListener('resize', refresh);
      if (frame) (ctx.win.cancelAnimationFrame ?? clearTimeout)(frame);
    },
  };
}

export const BLOCK_SELECTOR =
  'p, li, h1, h2, h3, h4, h5, h6, blockquote, figure, figcaption, td, th, dd, dt, label, pre, button, a, input, select, textarea, summary, legend, caption';

/** The readable block under a point, skipping the widget and oversized wrappers. */
export function blockAt(ctx: HostContext, target: Element | null): Element | null {
  const el = target?.closest(BLOCK_SELECTOR) ?? null;
  if (!el || ctx.isWidgetNode(el)) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return el;
}

export function styleOverlay(el: HTMLElement, css: Partial<CSSStyleDeclaration>): HTMLElement {
  Object.assign(el.style, css);
  return el;
}
