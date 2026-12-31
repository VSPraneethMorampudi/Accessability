import type { CssManager } from './css-manager';
import { HOST_ID, OWN_ATTR } from './defaults';
import type { I18n } from './i18n';
import type { SettingsStore } from './store';
import type { HostContext, ResolvedConfig, WidgetActions } from './types';

export interface ContextDeps {
  doc: Document;
  config: ResolvedConfig;
  overlay: HTMLElement;
  store: SettingsStore;
  i18n: I18n;
  css: CssManager;
  announce(msg: string): void;
  alert(msg: string): void;
  actions: WidgetActions;
}

export function isWidgetNode(node: Node | null): boolean {
  let n: Node | null = node;
  while (n) {
    if (n instanceof Element && (n.id === HOST_ID || n.hasAttribute(OWN_ATTR))) return true;
    n = n.parentNode ?? (n instanceof ShadowRoot ? n.host : null);
  }
  return false;
}

/**
 * Builds the HostContext given to feature modules, including the one shared MutationObserver.
 * The observer only runs while a module needs it (hide images, pause GIFs...), and batches
 * added nodes once per animation frame so busy SPAs don't pay per mutation.
 */
export function createHostContext(d: ContextDeps): HostContext & { destroy(): void } {
  const win = d.doc.defaultView as Window & typeof globalThis;
  const subscribers = new Set<(added: Element[]) => void>();
  let observer: MutationObserver | null = null;
  let pending: Element[] = [];
  let frame = 0;

  const flush = () => {
    frame = 0;
    const batch = pending;
    pending = [];
    if (!batch.length) return;
    subscribers.forEach((cb) => {
      try {
        cb(batch);
      } catch (err) {
        console.error('[a11yw] observer subscriber failed', err);
      }
    });
  };

  const start = () => {
    if (observer || !d.doc.body) return;
    observer = new win.MutationObserver((records) => {
      for (const r of records) {
        r.addedNodes.forEach((n) => {
          if (n instanceof win.Element && !isWidgetNode(n)) pending.push(n);
        });
      }
      if (pending.length && !frame) {
        frame = win.requestAnimationFrame
          ? win.requestAnimationFrame(flush)
          : (setTimeout(flush, 16) as unknown as number);
      }
    });
    observer.observe(d.doc.body, { childList: true, subtree: true });
  };

  const stop = () => {
    observer?.disconnect();
    observer = null;
    pending = [];
  };

  return {
    doc: d.doc,
    win,
    root: d.doc.documentElement,
    config: d.config,
    overlay: d.overlay,
    settings: () => d.store.get(),
    t: (k, v) => d.i18n.t(k, v),
    lang: () => d.i18n.lang,
    announce: d.announce,
    alert: d.alert,
    isWidgetNode,
    setVar: (n, v) => d.css.setVar(n, v),
    actions: d.actions,
    observe(cb) {
      subscribers.add(cb);
      start();
      return () => {
        subscribers.delete(cb);
        if (!subscribers.size) stop();
      };
    },
    destroy() {
      subscribers.clear();
      stop();
    },
  };
}
