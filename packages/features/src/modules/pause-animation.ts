import { OWN_ATTR } from '@a11yw/core';
import type { FeatureModule, HostContext } from '@a11yw/core';
import { setClasses } from '../class-module';
import { watchPresses } from '../play';
import type { Presses } from '../play';
import { stopSliders } from './sliders';
import type { Sliders } from './sliders';

const CLASS = 'a11yw-pause';
const PAUSED_ATTR = 'data-a11yw-paused';
const MOTION_QUERY =
  /\(\s*prefers-reduced-motion\s*:\s*(reduce|no-preference)\s*\)|\(\s*prefers-reduced-motion\s*\)/gi;

interface State {
  videos: HTMLVideoElement[];
  svgs: SVGSVGElement[];
  animations: Animation[];
  gifs: Map<HTMLImageElement, HTMLCanvasElement>;
  marquees: MarqueeLike[];
  sliders: Sliders;
  stops: (() => void)[];
  originalMatchMedia?: typeof window.matchMedia;
  shim?: typeof window.matchMedia;
}

const states = new WeakMap<HostContext, State>();

/** The obsolete <marquee> element, still common on older government sites. */
interface MarqueeLike extends HTMLElement {
  stop(): void;
  start(): void;
}

/**
 * Stops moving content (WCAG 2.2.2):
 * - CSS animations jump to their end state and transitions are instant (page stylesheet).
 * - Videos that play by themselves and SVG (SMIL) animations are paused, and resumed on undo, also
 *   those that start later. A film the visitor starts plays.
 * - Animations from scripts (Web Animations) go to their end; endless ones are paused.
 * - Picture sliders of the usual scripts stand still, see sliders.ts.
 * - Animated GIFs are swapped for a still frame; the <img> stays in the accessibility tree.
 * - Legacy <marquee> tickers are stopped (they ignore CSS animation rules).
 * - `prefers-reduced-motion` is reported as `reduce` to scripts that ask after this point, so
 *   carousels and JS animations that honour it stop too.
 */
export const pauseAnimation: FeatureModule<boolean> = {
  id: 'pauseAnimation',
  group: 'reading',
  levels: [false, true],
  apply(_value, ctx) {
    if (states.has(ctx)) return;
    const presses = watchPresses(ctx);
    const st: State = {
      videos: [],
      svgs: [],
      animations: [],
      gifs: new Map(),
      marquees: [],
      sliders: stopSliders(ctx, presses),
      stops: [presses.stop, holdVideos(ctx, presses), holdAnimate(ctx)],
    };
    states.set(ctx, st);
    setClasses(ctx.root, [CLASS], [CLASS]);
    pauseWithin(ctx.doc.body ? [ctx.doc.body] : [], ctx, st);
    try {
      for (const a of ctx.doc.getAnimations?.() ?? []) {
        const isCss = 'animationName' in a || 'transitionProperty' in a;
        if (!isCss && a.playState === 'running') endOrPause(a, st);
      }
    } catch {
      /* getAnimations unsupported */
    }
    shimMatchMedia(ctx, st);
  },
  onDomChange(added, ctx) {
    const st = states.get(ctx);
    if (!st) return;
    pauseWithin(added, ctx, st);
    st.sliders.look();
  },
  remove(ctx) {
    const st = states.get(ctx);
    setClasses(ctx.root, [CLASS], []);
    if (!st) return;
    st.stops.forEach((stop) => stop());
    st.sliders.stop();
    st.videos.forEach((v) => v.play().catch(() => undefined));
    st.svgs.forEach((s) => s.unpauseAnimations?.());
    st.animations.forEach((a) => a.play());
    st.marquees.forEach((m) => m.start());
    st.gifs.forEach((canvas, img) => {
      canvas.remove();
      img.removeAttribute(PAUSED_ATTR);
    });
    if (st.originalMatchMedia && ctx.win.matchMedia === st.shim)
      ctx.win.matchMedia = st.originalMatchMedia;
    states.delete(ctx);
  },
};

/** A fade-in ends up visible, as in the style sheet. What has no end is paused, to go on on undo. */
function endOrPause(a: Animation, st: State): void {
  try {
    a.finish();
  } catch {
    a.pause();
    st.animations.push(a);
  }
}

/** Pauses videos that start by themselves from now on, for example when they scroll into view. */
function holdVideos(ctx: HostContext, presses: Presses): () => void {
  const wanted = new WeakSet<HTMLVideoElement>();
  const onPlay = (e: Event) => {
    const st = states.get(ctx);
    const v = e.target;
    if (!st || !(v instanceof ctx.win.HTMLVideoElement) || wanted.has(v)) return;
    const known = st.videos.indexOf(v);
    // An autoplaying film that a press only brought into view was not asked for.
    if (presses.recent() && !(v.autoplay && known < 0)) {
      wanted.add(v);
      if (known >= 0) st.videos.splice(known, 1);
      return;
    }
    v.pause();
    if (known < 0) st.videos.push(v);
  };
  ctx.doc.addEventListener('play', onPlay, true);
  return () => ctx.doc.removeEventListener('play', onPlay, true);
}

/** Animations that scripts start from now on. There is no event for them. */
function holdAnimate(ctx: HostContext): () => void {
  const proto = ctx.win.Element.prototype;
  const own = proto.animate;
  if (typeof own !== 'function') return () => undefined;
  const held = function (this: Element, ...args: Parameters<Element['animate']>) {
    const a = own.apply(this, args);
    const st = states.get(ctx);
    if (st && !ctx.isWidgetNode(this)) endOrPause(a, st);
    return a;
  };
  proto.animate = held;
  return () => {
    if (proto.animate === held) proto.animate = own;
  };
}

function pauseWithin(roots: Element[], ctx: HostContext, st: State): void {
  for (const root of roots) {
    if (ctx.isWidgetNode(root)) continue;
    const pick = <T extends Element>(sel: string) =>
      [...(root.matches(sel) ? [root] : []), ...root.querySelectorAll(sel)] as T[];

    for (const v of pick<HTMLVideoElement>('video')) {
      if (!v.paused && !st.videos.includes(v)) {
        v.pause();
        st.videos.push(v);
      }
    }
    for (const s of pick<SVGSVGElement>('svg')) {
      if (typeof s.pauseAnimations === 'function' && !s.animationsPaused?.()) {
        s.pauseAnimations();
        st.svgs.push(s);
      }
    }
    for (const img of pick<HTMLImageElement>('img')) freezeGif(img, ctx, st);
    for (const m of pick<MarqueeLike>('marquee')) {
      if (typeof m.stop === 'function' && !st.marquees.includes(m)) {
        m.stop();
        st.marquees.push(m);
      }
    }
  }
}

function isGif(img: HTMLImageElement): boolean {
  const src = img.currentSrc || img.src || '';
  return /\.gif($|[?#])/i.test(src) || src.startsWith('data:image/gif');
}

function freezeGif(img: HTMLImageElement, ctx: HostContext, st: State): void {
  if (st.gifs.has(img) || !isGif(img) || ctx.isWidgetNode(img)) return;
  if (!img.complete || !img.naturalWidth) {
    img.addEventListener('load', () => states.get(ctx) === st && freezeGif(img, ctx, st), {
      once: true,
    });
    return;
  }
  const rect = img.getBoundingClientRect();
  const canvas = ctx.doc.createElement('canvas');
  const g = canvas.getContext?.('2d');
  if (!g) return;
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  try {
    g.drawImage(img, 0, 0);
  } catch {
    return;
  }
  canvas.setAttribute(OWN_ATTR, 'gif');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.width = `${rect.width || img.width}px`;
  canvas.style.height = `${rect.height || img.height}px`;
  img.after(canvas);
  img.setAttribute(PAUSED_ATTR, '');
  st.gifs.set(img, canvas);
}

function shimMatchMedia(ctx: HostContext, st: State): void {
  const original = ctx.win.matchMedia;
  if (typeof original !== 'function') return;
  const shim = function (this: Window, query: string) {
    const rewritten = query.replace(MOTION_QUERY, (_m, v?: string) =>
      v?.toLowerCase() === 'no-preference' ? 'not all' : 'all',
    );
    return original.call(ctx.win, rewritten);
  } as typeof window.matchMedia;
  st.originalMatchMedia = original;
  st.shim = shim;
  ctx.win.matchMedia = shim;
}
