/**
 * Minimal DOM builder. The widget never parses HTML strings: every node is created with
 * createElement/createElementNS and text goes in as text nodes. That is what keeps it
 * Trusted-Types and strict-CSP safe.
 */
type Child = Node | string | number | null | undefined | false;
type AttrValue = string | number | boolean | null | undefined | EventListener;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs?: Record<string, AttrValue>,
  ...children: Child[]
): HTMLElementTagNameMap[K];
export function h(
  tag: string,
  attrs?: Record<string, AttrValue>,
  ...children: Child[]
): HTMLElement;
export function h(
  tag: string,
  attrs: Record<string, AttrValue> = {},
  ...children: Child[]
): HTMLElement {
  return build(document.createElement(tag), attrs, children);
}

const SVG_NS = 'http://www.w3.org/2000/svg';

export function svg(
  tag: string,
  attrs: Record<string, AttrValue> = {},
  ...children: Child[]
): SVGElement {
  return build(document.createElementNS(SVG_NS, tag), attrs, children);
}

function build<E extends Element>(el: E, attrs: Record<string, AttrValue>, children: Child[]): E {
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.toLowerCase().startsWith('on')) {
      // Only real functions become listeners. A string would create an inline handler attribute.
      if (typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      continue;
    }
    if (v === true) {
      el.setAttribute(k, '');
    } else {
      el.setAttribute(k, String(v));
    }
  }
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    el.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
  }
  return el;
}

/** Replace all children with text, safely. */
export function setText(el: Element, text: string): void {
  el.textContent = text;
}

export function clear(el: Element): void {
  while (el.firstChild) el.removeChild(el.firstChild);
}
