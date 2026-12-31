import {
  CssManager,
  STORAGE_KEY,
  TEXT_MODE_KEY,
  buildPageCss,
  classesFor,
  fontFolder,
  invertedCanvasColor,
  measureBaseFontSize,
  parseStored,
  safeSelector,
  syncDataAttrs,
} from '@a11yw/core';

/**
 * Re-applies the visitor's saved settings before the page is painted, so there is no flash of the
 * unadjusted page. It never throws, makes no network requests, and only adds classes plus one
 * constructed stylesheet. If anything goes wrong the full widget applies the settings when it loads.
 */
export function paint(script: HTMLScriptElement | null): void {
  try {
    const doc = document;
    const root = doc.documentElement;
    const ds = script?.dataset ?? {};
    const settings = parseStored(localStorage.getItem(STORAGE_KEY));
    if (!settings) return;

    let mode = ds.textSizeMode;
    if (mode !== 'rem' && mode !== 'zoom')
      mode = localStorage.getItem(TEXT_MODE_KEY) === 'zoom' ? 'zoom' : 'rem';

    const css = new CssManager(doc, ds.nonce ?? script?.nonce);
    const fontBase = fontFolder(ds.fontBase, script?.src, doc.baseURI);
    css.setPage(buildPageCss({ fontBase, exclude: safeSelector(ds.exclude, doc) }));
    if (settings.textSize !== 100) css.setVar('--a11yw-base-fs', measureBaseFontSize(doc));
    if (settings.contrast === 'invert') css.setVar('--a11yw-inv-bg', invertedCanvasColor(doc));
    root.classList.add(...classesFor(settings, mode as 'rem' | 'zoom'));
    syncDataAttrs(root, settings);
  } catch {
    /* storage blocked, or a very old browser */
  }
}
