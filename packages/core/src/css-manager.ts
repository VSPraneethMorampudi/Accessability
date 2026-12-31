import { OWN_ATTR } from './defaults';

/**
 * Adds the page stylesheet without inline <style> where possible.
 *
 * Constructable stylesheets (document.adoptedStyleSheets) are CSSOM, which CSP `style-src` does not
 * govern, so the widget works under `style-src 'self'` with no 'unsafe-inline' and no nonce.
 * Older browsers fall back to a <style> element carrying the configured nonce.
 *
 * The head loader and the core share one instance through a window slot, so the sheet is never
 * added twice.
 */
const SLOT = '__a11yw_css__';

interface Slot {
  page: CSSStyleSheet | HTMLStyleElement;
  vars: CSSStyleSheet | HTMLStyleElement;
  values: Record<string, string>;
}

export class CssManager {
  private slot: Slot;

  constructor(
    private doc: Document,
    nonce?: string,
  ) {
    const win = doc.defaultView as unknown as Record<string, Slot | undefined>;
    const existing = win[SLOT];
    if (existing) {
      this.slot = existing;
      return;
    }
    const constructable =
      typeof CSSStyleSheet !== 'undefined' &&
      'replaceSync' in CSSStyleSheet.prototype &&
      'adoptedStyleSheets' in doc;
    const make = (role: string): CSSStyleSheet | HTMLStyleElement => {
      if (constructable) {
        const sheet = new CSSStyleSheet();
        doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
        return sheet;
      }
      const el = doc.createElement('style');
      el.setAttribute(OWN_ATTR, role);
      if (nonce) el.nonce = nonce;
      (doc.head || doc.documentElement).appendChild(el);
      return el;
    };
    this.slot = { page: make('css'), vars: make('vars'), values: {} };
    win[SLOT] = this.slot;
  }

  setPage(css: string): void {
    write(this.slot.page, css);
  }

  setVar(name: string, value: string | null): void {
    if (value === null) delete this.slot.values[name];
    else this.slot.values[name] = value;
    const body = Object.entries(this.slot.values)
      .map(([k, v]) => `${k}:${v}`)
      .join(';');
    write(this.slot.vars, body ? `:root{${body}}` : '');
  }

  destroy(): void {
    for (const s of [this.slot.page, this.slot.vars]) {
      if (s instanceof CSSStyleSheet) {
        this.doc.adoptedStyleSheets = this.doc.adoptedStyleSheets.filter((x) => x !== s);
      } else {
        s.remove();
      }
    }
    delete (this.doc.defaultView as unknown as Record<string, unknown>)[SLOT];
  }
}

function write(target: CSSStyleSheet | HTMLStyleElement, css: string): void {
  if (target instanceof CSSStyleSheet) target.replaceSync(css);
  else target.textContent = css;
}
