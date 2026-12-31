import {
  CssManager,
  Emitter,
  Engine,
  I18n,
  SettingsStore,
  WIDGET_PAGE_CSS,
  bhashini,
  buildPageCss,
  createHostContext,
  matchesShortcut,
  pageLang,
  pickLang,
  resolveConfig,
  resolveStorage,
  stripWidgetClasses,
  syncDataAttrs,
  OWN_ATTR,
} from '@a11yw/core';
import type {
  ResolvedConfig,
  SettingKey,
  Settings,
  UserConfig,
  WidgetEvents,
  WidgetInstance,
} from '@a11yw/core';
import {
  CONFLICTS,
  CONTROLS,
  GROUPS,
  MODULES,
  loadPageStructure,
  loadReader,
  loadSpeaker,
} from '@a11yw/features';
import { LOCALES } from '@a11yw/locales';
import { createUI } from '@a11yw/ui';
import { createAnalytics } from './analytics';

export type {
  Settings,
  SettingKey,
  UserConfig,
  WidgetConfig,
  WidgetInstance,
  WidgetEvents,
  ChangeEvent,
  ProfileId,
  FeatureId,
  StorageAdapter,
  ResolvedConfig,
} from '@a11yw/core';
export { configFromDataset } from '@a11yw/core';

export const version = __A11YW_VERSION__;

let current: (WidgetInstance & { ready: Promise<void> }) | null = null;

export interface InitEnv {
  /** src of the <script> that loaded the widget; used to find self-hosted fonts. */
  scriptSrc?: string | null;
}

const instanceListeners = new Set<(i: WidgetInstance | null) => void>();
function setCurrent(i: (WidgetInstance & { ready: Promise<void> }) | null): void {
  current = i;
  instanceListeners.forEach((fn) => fn(i));
}

/** The live instance, if any. Used by framework wrappers and hooks. */
export function getInstance(): WidgetInstance | null {
  return current;
}

/**
 * Notifies when the widget starts or is destroyed. Framework hooks use this because a child
 * component can subscribe before the root component's effect has created the instance.
 */
export function onInstanceChange(fn: (i: WidgetInstance | null) => void): () => void {
  instanceListeners.add(fn);
  return () => instanceListeners.delete(fn);
}

/**
 * Starts the widget. Safe to call more than once (returns the running instance) and safe on the
 * server (returns an inert instance), so frameworks can call it from shared code.
 */
export function init(
  userConfig: UserConfig = {},
  env: InitEnv = {},
): WidgetInstance & { ready: Promise<void> } {
  if (typeof window === 'undefined' || typeof document === 'undefined') return inert();
  if (current) {
    console.warn('[a11yw] already initialised; returning the existing instance');
    return current;
  }

  const doc = document;
  const win = window;
  const config = resolveConfig(userConfig, {
    doc,
    scriptSrc: env.scriptSrc,
    availableLocales: Object.keys(LOCALES),
  });
  const css = new CssManager(doc, config.nonce);
  css.setPage(
    buildPageCss({ fontBase: config.fontBase!, exclude: config.exclude }) + WIDGET_PAGE_CSS,
  );

  const store = new SettingsStore(resolveStorage(config.storage, win));
  /** What the visitor picked in the panel, else the language the page is read in. */
  const lang = () =>
    pickLang(store.get().lang, config.lang, pageLang(doc, config.languages), config.languages);
  const i18n = new I18n(LOCALES, config.strings, lang());
  let skipLink: HTMLElement | null = null;
  const setLang = (next: string) => {
    if (next === i18n.lang) return;
    i18n.setLang(next);
    ui.relabel();
    if (skipLink) skipLink.textContent = i18n.t('skipLink');
  };
  const events = new Emitter<WidgetEvents>();
  const controls = CONTROLS.filter((c) => config.features[c.key]);

  let speakerPromise: ReturnType<typeof loadSpeakerFor> | null = null;
  const loadSpeakerFor = () => loadSpeaker().then((m) => m.getSpeaker(ctx));
  const speaker = () => (speakerPromise ??= loadSpeakerFor());

  const ui = createUI({
    doc,
    config,
    store,
    i18n,
    controls,
    groups: GROUPS,
    readAloudEnabled: config.features.readAloud,
    pageStructureEnabled: config.features.pageStructure,
    loadSpeaker: speaker,
    loadStructure: loadPageStructure,
    readerViewEnabled: config.features.readerView,
    loadReader,
    onOpenChange: (open) => events.emit(open ? 'open' : 'close', undefined),
    setLang,
    followPage: () => setLang(lang()),
  });

  const ctx = createHostContext({
    doc,
    config,
    overlay: ui.overlay,
    store,
    i18n,
    css,
    announce: ui.announce,
    alert: ui.alert,
    actions: {
      open: () => ui.open(),
      close: () => ui.close(),
      readPage: () => ui.read('page'),
      stopReading: () => ui.read('stop'),
    },
  });

  const engine = new Engine(ctx, store, MODULES, config.features, CONFLICTS);
  const analytics = config.analytics ? createAnalytics(config.analytics.endpoint, win) : null;
  const unsubStore = store.on((e) => {
    syncDataAttrs(doc.documentElement, store.get());
    events.emit('change', e);
    analytics?.track(e);
  });

  const onKey = (e: KeyboardEvent) => {
    if (config.shortcutSpec && matchesShortcut(e, config.shortcutSpec)) {
      e.preventDefault();
      ui.toggle();
    }
  };

  // Follow the page when it changes its language, or Bhashini's plugin translates it where it stands.
  const langObserver = new MutationObserver(() => setLang(lang()));

  let destroyed = false;
  const start = async () => {
    if (destroyed) return;
    ui.mount(ctx);
    // The head loader may have painted classes already; the engine re-applies them from the store.
    stripWidgetClasses(doc.documentElement);
    await engine.start();
    syncDataAttrs(doc.documentElement, store.get());
    if (config.features.skipLink) skipLink = addSkipLink(doc, () => i18n.t('skipLink'));
    if (config.shortcutSpec) doc.addEventListener('keydown', onKey);
    langObserver.observe(doc.documentElement, { attributeFilter: ['lang'] });
    const plugin = bhashini(doc);
    if (plugin) langObserver.observe(plugin, { subtree: true, attributeFilter: ['aria-selected'] });
  };

  const ready = doc.body
    ? start()
    : new Promise<void>((resolve) =>
        doc.addEventListener('DOMContentLoaded', () => void start().then(resolve), { once: true }),
      );

  const instance: WidgetInstance & { ready: Promise<void> } = {
    ready,
    config: config as Readonly<ResolvedConfig>,
    open: (tab) => ui.open(tab),
    close: () => ui.close(),
    get: () => store.get(),
    set<K extends SettingKey>(key: K, value: Settings[K]) {
      store.set({ [key]: value } as Partial<Settings>, 'api');
    },
    reset: () => store.reset(),
    on: (event, fn) => events.on(event, fn),
    destroy() {
      if (destroyed) return;
      destroyed = true;
      events.emit('destroy', undefined);
      doc.removeEventListener('keydown', onKey);
      langObserver.disconnect();
      unsubStore();
      analytics?.destroy();
      engine.destroy();
      ctx.destroy();
      ui.destroy();
      store.destroy();
      css.destroy();
      stripWidgetClasses(doc.documentElement);
      skipLink?.remove();
      events.clear();
      if (current === instance) setCurrent(null);
    },
  };
  setCurrent(instance);
  return instance;
}

/**
 * Adds a "Skip to main content" link as the first thing on pages that have none (common on older
 * sites). It moves focus to the main content without changing the URL, so hash routers are safe.
 */
function addSkipLink(doc: Document, label: () => string): HTMLElement | null {
  const first = [...doc.querySelectorAll<HTMLAnchorElement>('body a[href^="#"]')].slice(0, 5);
  if (first.some((a) => /skip|main|content|मुख्य|सामग्री/i.test(a.textContent ?? ''))) return null;
  const target = doc.querySelector<HTMLElement>(
    'main,[role="main"],#main,#main-content,#content,.content,article,h1',
  );
  if (!target) return null;
  const a = doc.createElement('a');
  a.href = '#';
  a.setAttribute(OWN_ATTR, 'skip');
  a.textContent = label();
  a.addEventListener('click', (e) => {
    e.preventDefault();
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus();
    target.scrollIntoView({ block: 'start' });
  });
  doc.body.prepend(a);
  return a;
}

function inert(): WidgetInstance & { ready: Promise<void> } {
  const noop = () => undefined;
  return {
    ready: Promise.resolve(),
    config: {} as ResolvedConfig,
    open: noop,
    close: noop,
    get: () => ({}) as Settings,
    set: noop,
    reset: noop,
    on: () => noop,
    destroy: noop,
  };
}
