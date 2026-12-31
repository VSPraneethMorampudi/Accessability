import type { HostContext } from '@a11yw/core';

interface Piece {
  node: Text;
  start: number;
  end: number;
}

export interface TextMap {
  text: string;
  pieces: Piece[];
}

const SKIP =
  'script, style, noscript, template, [hidden], [aria-hidden="true"], textarea, select, svg';
const SKIP_PAGE_CHROME =
  'nav, header, footer, aside, [role="navigation"], [role="banner"], [role="contentinfo"]';
const BLOCKS = new Set([
  'P',
  'DIV',
  'LI',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'TD',
  'TH',
  'TR',
  'BLOCKQUOTE',
  'SECTION',
  'ARTICLE',
  'FIGCAPTION',
  'DD',
  'DT',
  'PRE',
  'BR',
  'LABEL',
  'CAPTION',
  'TABLE',
  'UL',
  'OL',
  'MAIN',
]);

/**
 * Controls a listener operates rather than reads: on a whole-page read they were said as content
 * ("Search", "Submit application", "Full name"), between real sentences.
 */
const SKIP_CONTROLS =
  'button, [role="button"], label, [role="tab"], [role="switch"], [role="menuitem"]';

/**
 * The element that lays out a text node's line: a block tag, or anything the page styles as a
 * box (flex and grid items, inline-block chips and badges). Text in different boxes must not run
 * together: "₹30" and "7 days" in two stat boxes were read as "₹307 days".
 */
function blockOf(node: Node, win: Window, cache: Map<Element, boolean>): Element | null {
  let el = node.parentElement;
  while (el) {
    let box = cache.get(el);
    if (box === undefined) {
      const display = BLOCKS.has(el.tagName)
        ? 'block'
        : win.getComputedStyle?.(el).display || 'inline';
      box = display !== 'inline' && display !== 'contents';
      cache.set(el, box);
    }
    if (box) return el;
    el = el.parentElement;
  }
  return null;
}

/**
 * Collects the visible text under `root` together with each text node's offset, so a
 * sentence found in the string can be turned back into a DOM Range for highlighting.
 * A newline is inserted between different boxes so headings, cards and chips don't run together,
 * and a space between inline elements that touch ("<b>12</b>services").
 * `chrome` skips site navigation, header and footer; `controls` skips buttons and labels.
 * The widget's own text is skipped, unless `root` is inside the widget (the reader view).
 */
export function collectText(
  root: Element,
  ctx: HostContext,
  skip: { chrome?: boolean; controls?: boolean } = {},
): TextMap {
  const skipSel = [skip.chrome && SKIP_PAGE_CHROME, skip.controls && SKIP_CONTROLS]
    .filter(Boolean)
    .join(', ');
  const pieces: Piece[] = [];
  let text = '';
  let lastBlock: Element | null = null;
  let lastParent: Element | null = null;
  const boxes = new Map<Element, boolean>();
  const own = ctx.isWidgetNode(root);
  const win = ctx.win;
  const walker = ctx.doc.createTreeWalker(root, win.NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent || !node.nodeValue?.trim()) return win.NodeFilter.FILTER_REJECT;
      if (parent.closest(SKIP) || (!own && ctx.isWidgetNode(parent)))
        return win.NodeFilter.FILTER_REJECT;
      if (skipSel && parent.closest(skipSel)) return win.NodeFilter.FILTER_REJECT;
      const visible = (
        parent as HTMLElement & { checkVisibility?: () => boolean }
      ).checkVisibility?.();
      if (visible === false) return win.NodeFilter.FILTER_REJECT;
      return win.NodeFilter.FILTER_ACCEPT;
    },
  });
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const node = n as Text;
    const block = blockOf(node, win, boxes);
    const value = node.nodeValue ?? '';
    if (text && block !== lastBlock) text += '\n';
    else if (
      text &&
      node.parentElement !== lastParent &&
      /[\p{L}\p{N}]$/u.test(text) &&
      /^[\p{L}\p{N}₹]/u.test(value)
    )
      text += ' ';
    lastBlock = block;
    lastParent = node.parentElement;
    pieces.push({ node, start: text.length, end: text.length + value.length });
    text += value;
  }
  return { text, pieces };
}

/** DOM Range covering [start, end) of the collected string, or null if it can't be mapped. */
export function rangeFor(map: TextMap, start: number, end: number, doc: Document): Range | null {
  const first = map.pieces.find((p) => p.end > start);
  const last = [...map.pieces].reverse().find((p) => p.start < end);
  if (!first || !last) return null;
  const range = doc.createRange();
  range.setStart(first.node, Math.max(0, start - first.start));
  range.setEnd(last.node, Math.min(last.node.length, end - last.start));
  return range;
}
