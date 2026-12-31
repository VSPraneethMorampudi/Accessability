import { textLang } from '@a11yw/core';
import type { HostContext } from '@a11yw/core';

/** Tags rebuilt as themselves. Anything else that holds content becomes a plain <div>. */
const KEEP = new Set(
  'p h1 h2 h3 h4 h5 h6 ul ol li dl dt dd blockquote table thead tbody tfoot tr th td caption figure figcaption img a strong em b i code pre br abbr time mark small sub sup hr q cite'.split(
    ' ',
  ),
);
/** Never part of the reading: navigation, chrome, forms, media, hidden and decorative parts. */
const DROP =
  'script,style,noscript,template,iframe,object,embed,canvas,video,audio,svg,form,input,button,select,textarea,nav,aside,header,footer,dialog,[role="navigation"],[role="complementary"],[role="search"],[role="banner"],[role="contentinfo"],[role="dialog"],[aria-hidden="true"],[hidden],.breadcrumb,[aria-label="Breadcrumb" i]';
const MAX_NODES = 6000;

export interface Readable {
  title: string;
  lang: string;
  content: DocumentFragment;
  /** Number of words, for an estimated reading time. */
  words: number;
}

/** Resolves a URL against the page; only http(s), mailto, tel and data images survive the checks. */
function absolute(url: string, doc: Document): string | null {
  try {
    return url ? new URL(url, doc.baseURI).href : null;
  } catch {
    return null;
  }
}

/** Picks the main content: <main>, then the largest <article>, then <body>. */
function pickRoot(doc: Document): Element {
  const main = doc.querySelector('main,[role="main"]');
  if (main) return main;
  const articles = [...doc.querySelectorAll('article')];
  if (articles.length)
    return articles.sort((a, b) => (b.textContent?.length ?? 0) - (a.textContent?.length ?? 0))[0]!;
  return doc.querySelector('#content,#main,.content') ?? doc.body;
}

/**
 * Builds a clean copy of the page's main content for reader view (like Edge's Immersive Reader).
 * Nothing is cloned: every element is created fresh from an allowlist, with only safe attributes,
 * so no script, inline handler or style can come along. Visible content only.
 */
export function extractReadable(ctx: HostContext): Readable {
  const { doc, win } = ctx;
  const root = pickRoot(doc);
  let count = 0;
  let words = 0;

  const visible = (el: Element) => {
    const cs = win.getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden';
  };

  const build = (src: Node, into: Node): void => {
    for (const child of src.childNodes) {
      if (++count > MAX_NODES) return;
      if (child.nodeType === 3) {
        const text = child.textContent ?? '';
        if (text.trim()) words += text.trim().split(/\s+/).length;
        into.appendChild(doc.createTextNode(text));
        continue;
      }
      if (
        !(child instanceof Element) ||
        ctx.isWidgetNode(child) ||
        child.matches(DROP) ||
        !visible(child)
      )
        continue;
      const tag = child.localName;
      if (tag === 'img') {
        const alt = child.getAttribute('alt')?.trim();
        const src = absolute(
          (child as HTMLImageElement).currentSrc || child.getAttribute('src') || '',
          doc,
        );
        if (!alt || !src || !/^(https?:|data:image\/)/i.test(src)) continue;
        const img = doc.createElement('img');
        img.src = src;
        img.alt = alt;
        img.loading = 'lazy';
        into.appendChild(img);
        continue;
      }
      const el = doc.createElement(KEEP.has(tag) ? tag : 'div');
      if (tag === 'a') {
        const href = absolute(child.getAttribute('href') ?? '', doc);
        if (href && /^(https?:|mailto:|tel:)/i.test(href)) el.setAttribute('href', href);
      }
      for (const a of ['lang', 'dir', 'colspan', 'rowspan', 'scope', 'datetime', 'title']) {
        const v = child.getAttribute(a);
        if (v !== null) el.setAttribute(a, v);
      }
      build(child, el);
      // Drop empty wrappers so the reading view has no gaps.
      if (el.localName === 'div' && !el.textContent?.trim() && !el.querySelector('img')) continue;
      into.appendChild(el);
    }
  };

  const content = doc.createDocumentFragment();
  build(root, content);
  const h1 = root.querySelector('h1')?.textContent?.trim();
  // The copy gets the language its letters show, for its spacing, its voice and screen readers: a page
  // translated where it stands still says it is English.
  const lang = textLang(
    content.textContent ?? '',
    root.closest('[lang]')?.getAttribute('lang') ?? doc.documentElement.lang,
  );
  for (const el of content.querySelectorAll('*')) {
    const own = [...el.childNodes].map((n) => (n.nodeType === 3 ? n.nodeValue : '')).join('');
    const now = el.closest('[lang]')?.getAttribute('lang') ?? lang;
    const real = textLang(own, now);
    if (real !== now) el.setAttribute('lang', real);
  }
  return { title: h1 || doc.title, lang, content, words };
}
