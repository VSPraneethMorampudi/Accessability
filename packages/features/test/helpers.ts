import {
  CssManager,
  I18n,
  SettingsStore,
  buildPageCss,
  createHostContext,
  memoryStorage,
  resolveConfig,
} from '@a11yw/core';
import type { HostContext, UserConfig } from '@a11yw/core';
import { LOCALES } from '@a11yw/locales';

export interface TestEnv {
  ctx: HostContext & { destroy(): void };
  store: SettingsStore;
  css: CssManager;
  overlay: HTMLElement;
  announced: string[];
  cleanup(): void;
}

/** A realistic host page: headings, landmarks, links, images, a video, a GIF and a Hindi paragraph. */
export function loadFixturePage(): void {
  document.documentElement.setAttribute('lang', 'en');
  document.body.replaceChildren();
  const main = document.createElement('main');
  const add = (
    tag: string,
    attrs: Record<string, string> = {},
    text?: string,
    parent: Element = main,
  ) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    if (text) el.textContent = text;
    parent.appendChild(el);
    return el;
  };
  const header = add('header', {}, undefined, document.body);
  add('nav', { 'aria-label': 'Primary' }, undefined, header).appendChild(
    Object.assign(document.createElement('a'), { href: '/home', textContent: 'Home' }),
  );
  document.body.appendChild(main);
  add('h1', {}, 'Ministry of Example Services');
  add(
    'p',
    {},
    'Apply for a certificate online. It takes about ten minutes. You need your Aadhaar number.',
  );
  add('p', { lang: 'hi' }, 'प्रमाणपत्र के लिए ऑनलाइन आवेदन करें। इसमें लगभग दस मिनट लगते हैं।');
  add('h2', {}, 'Documents');
  add('img', { src: '/photo.jpg', alt: 'Officer helping a citizen at a counter' });
  add('img', { src: '/divider.png', alt: '' });
  add('img', { src: '/spinner.gif', alt: 'Loading' });
  add('video', { src: '/intro.mp4' });
  add('a', { href: '/apply' }, 'Apply now');
  add('footer', {}, 'Footer text', document.body);
}

export function createTestEnv(config: UserConfig = {}): TestEnv {
  const resolved = resolveConfig(config, { doc: document, availableLocales: Object.keys(LOCALES) });
  const css = new CssManager(document);
  css.setPage(buildPageCss({ fontBase: '/fonts/' }));
  const store = new SettingsStore(memoryStorage());
  const host = document.createElement('a11yw-root');
  host.id = 'a11yw-host';
  const overlay = document.createElement('div');
  host.attachShadow({ mode: 'open' }).appendChild(overlay);
  document.body.appendChild(host);
  const announced: string[] = [];
  const ctx = createHostContext({
    doc: document,
    config: resolved,
    overlay,
    store,
    i18n: new I18n(LOCALES, {}, 'en'),
    css,
    announce: (m) => announced.push(m),
    alert: (m) => announced.push(m),
    actions: { open() {}, close() {}, readPage() {}, stopReading() {} },
  });
  return {
    ctx,
    store,
    css,
    overlay,
    announced,
    cleanup() {
      ctx.destroy();
      css.destroy();
      host.remove();
    },
  };
}

const own = [HTMLMediaElement.prototype.play, Element.prototype.animate] as const;
/** Whether functions of the browser that a setting may stand in for are its own. */
const patched = () =>
  [HTMLMediaElement.prototype.play === own[0], Element.prototype.animate === own[1]].join();

/** Snapshot of everything a module could touch outside the widget host. */
export function snapshot(): string {
  const clone = document.documentElement.cloneNode(true) as HTMLElement;
  clone.querySelector('#a11yw-host')?.remove();
  const vars = JSON.stringify(
    (window as unknown as { __a11yw_css__?: { values: Record<string, string> } }).__a11yw_css__
      ?.values ?? {},
  );
  return `${clone.outerHTML}\n${vars}\nmatchMedia:${window.matchMedia.name}\n${patched()}`;
}
