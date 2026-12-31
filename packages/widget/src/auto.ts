/**
 * Script-tag entry (dist/a11yw.js, IIFE). Reads data-* attributes from the <script> tag on the page
 * and starts the widget once the DOM is ready. That tag is accessibility.js, which loads this file,
 * or this file itself:
 *
 *   <script src="/a11yw/a11yw.js" data-preset="gov" data-statement-url="/accessibility" defer></script>
 *
 * Add data-auto-init="false" to start it yourself with window.A11yWidget.init({...}).
 */
import { configFromDataset } from '@a11yw/core';
import { getInstance, init, version } from './index';

const api = { init, getInstance, version };
const w = window as unknown as { A11yWidget: typeof api; a11ywTag?: HTMLScriptElement };
const script = w.a11ywTag ?? (document.currentScript as HTMLScriptElement | null);
w.A11yWidget = api;

if (script && script.dataset.autoInit !== 'false') {
  // Only the ready-made folder is sure to have this page in it.
  const aboutUrl = w.a11ywTag && new URL('how-it-works.html', script.src).href;
  const go = () =>
    init(
      { nonce: script.nonce, aboutUrl, ...configFromDataset(script.dataset) },
      { scriptSrc: script.src },
    );
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', go, { once: true });
  else go();
}
