/**
 * One-line start (accessibility.js). The only file a site links to when it copies the ready-made
 * accessibility-widget folder:
 *
 *   <script src="/accessibility-widget/accessibility.js"></script>
 *
 * It re-applies saved settings at once, then loads a11yw.js from its own folder without holding up
 * the page. Settings for the widget are data-* attributes on this one tag.
 */
import { paint } from './paint';

(() => {
  const w = window as unknown as { a11ywTag?: HTMLScriptElement; A11yWidget?: unknown };
  // Pasted twice, for example in the header and in the footer: the first one wins.
  if (w.a11ywTag || w.A11yWidget) return;
  const doc = document;
  // currentScript is empty when the tag has type="module".
  const tag = (doc.currentScript ??
    doc.querySelector('script[src*="accessibility.js"]')) as HTMLScriptElement | null;
  if (!tag?.src) return;
  // a11yw.js reads its settings and finds its fonts from this tag, not from its own.
  w.a11ywTag = tag;
  paint(tag);

  // The version makes browsers fetch the new file after the folder was replaced.
  const src = new URL('a11yw.js?v=__BUILD__', tag.src).href;
  const inject = () => {
    const js = doc.createElement('script');
    js.nonce = tag.nonce;
    js.src = src;
    (doc.head ?? doc.documentElement).append(js);
  };
  // import() also works on sites that enforce Trusted Types, where setting src from a string is blocked
  // and reported. It can't load files from a disk, or from another server without CORS. A tag can.
  if (location.protocol === 'file:') inject();
  else import(/* @vite-ignore */ src).catch(inject);
})();
