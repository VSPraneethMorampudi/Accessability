import type { HostContext } from '@a11yw/core';

type Media = HTMLMediaElement;
const listeners = new WeakMap<Window, Set<(m: Media) => void>>();
const undo = new WeakMap<Window, () => unknown>();

/**
 * Tells when an audio or video starts, also one that is not on the page. That is how scripts usually
 * make a sound (`new Audio(url).play()`), and its events reach nobody else, so play() itself is watched
 * for as long as somebody listens.
 */
export function onPlay(ctx: HostContext, fn: (m: Media) => void): () => void {
  const { doc, win } = ctx;
  const heard = (e: Event) => e.target instanceof win.HTMLMediaElement && fn(e.target);
  doc.addEventListener('play', heard, true);

  const proto = win.HTMLMediaElement.prototype;
  let all = listeners.get(win);
  if (!all) {
    listeners.set(win, (all = new Set()));
    const now = all;
    const own = proto.play;
    const watched = function (this: Media) {
      if (!this.isConnected) now.forEach((f) => f(this));
      return own.call(this);
    };
    proto.play = watched;
    undo.set(win, () => proto.play === watched && (proto.play = own));
  }
  all.add(fn);
  return () => {
    doc.removeEventListener('play', heard, true);
    all.delete(fn);
    if (all.size) return;
    undo.get(win)?.();
    listeners.delete(win);
  };
}
export interface Presses {
  /** Whether what happens now follows from something the visitor has just pressed on the page. */
  recent(): boolean;
  stop(): void;
}

/**
 * Follows what is pressed on the page. The browser's own userActivation says yes for five seconds and
 * also after a press on our panel: slides would run on after "stop" was pressed.
 */
export function watchPresses(ctx: HostContext): Presses {
  let at = -Infinity;
  const press = (e: Event) => {
    if (!ctx.isWidgetNode(e.target as Node)) at = Date.now();
  };
  const kinds = ['pointerdown', 'keydown', 'click'];
  kinds.forEach((k) => ctx.doc.addEventListener(k, press, true));
  return {
    recent: () => Date.now() - at < 1000,
    stop: () => kinds.forEach((k) => ctx.doc.removeEventListener(k, press, true)),
  };
}
