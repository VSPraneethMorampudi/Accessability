import type { HostContext } from '@a11yw/core';

export interface StructureItem {
  kind: 'heading' | 'landmark' | 'link';
  label: string;
  /** Heading level 1–6, or the landmark role. */
  detail: string;
  level?: number;
  el: Element;
}

export interface PageStructure {
  headings: StructureItem[];
  landmarks: StructureItem[];
  links: StructureItem[];
}

const MAX_LINKS = 200;

const visible = (el: Element) =>
  !(el as HTMLElement).hidden &&
  !el.closest('[hidden],[aria-hidden="true"]') &&
  el.getClientRects().length > 0;

const clean = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();

function accessibleName(el: Element): string {
  const label = el.getAttribute('aria-label');
  if (label) return clean(label);
  const by = el.getAttribute('aria-labelledby');
  if (by) {
    const text = by
      .split(/\s+/)
      .map((id) => el.ownerDocument.getElementById(id)?.textContent)
      .join(' ');
    if (clean(text)) return clean(text);
  }
  return clean(el.textContent || (el as HTMLElement).title);
}

const IMPLICIT: Record<string, string> = {
  HEADER: 'banner',
  NAV: 'navigation',
  MAIN: 'main',
  ASIDE: 'complementary',
  FOOTER: 'contentinfo',
  FORM: 'form',
  SECTION: 'region',
  SEARCH: 'search',
};
const SECTIONING = 'article, aside, main, nav, section';

function landmarkRole(el: Element): string | null {
  const explicit = el.getAttribute('role');
  if (explicit) {
    return [
      'banner',
      'navigation',
      'main',
      'complementary',
      'contentinfo',
      'search',
      'form',
      'region',
    ].includes(explicit)
      ? explicit
      : null;
  }
  const role = IMPLICIT[el.tagName];
  if (!role) return null;
  // header/footer are landmarks only at page level; form/section only when they have a name.
  if ((role === 'banner' || role === 'contentinfo') && el.parentElement?.closest(SECTIONING))
    return null;
  if (
    (role === 'form' || role === 'region') &&
    !el.getAttribute('aria-label') &&
    !el.getAttribute('aria-labelledby')
  )
    return null;
  return role;
}

/**
 * Lists headings, landmarks and links for the "Page structure" dialog. Read-only: it describes
 * the page as the site built it, and never adds or changes ARIA.
 */
export function collectStructure(ctx: HostContext): PageStructure {
  const doc = ctx.doc;
  const ok = (el: Element) => !ctx.isWidgetNode(el) && visible(el);

  const headings = [...doc.querySelectorAll('h1, h2, h3, h4, h5, h6, [role="heading"]')]
    .filter(ok)
    .map((el) => {
      const level = /^H[1-6]$/.test(el.tagName)
        ? +el.tagName[1]!
        : +(el.getAttribute('aria-level') ?? 2);
      return {
        kind: 'heading' as const,
        label: accessibleName(el),
        detail: `h${level}`,
        level,
        el,
      };
    });

  const landmarks = [
    ...doc.querySelectorAll(
      'header, nav, main, aside, footer, form, section, search, [role="banner"], [role="navigation"], [role="main"], [role="complementary"], [role="contentinfo"], [role="search"], [role="form"], [role="region"]',
    ),
  ]
    .filter(ok)
    .flatMap((el) => {
      const role = landmarkRole(el);
      if (!role) return [];
      const name =
        el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')
          ? accessibleName(el)
          : '';
      return [{ kind: 'landmark' as const, label: name, detail: role, el }];
    });

  const seen = new Set<string>();
  const links: StructureItem[] = [];
  for (const el of doc.querySelectorAll('a[href]')) {
    if (links.length >= MAX_LINKS) break;
    if (!ok(el)) continue;
    const label = accessibleName(el) || clean(el.querySelector('img')?.getAttribute('alt'));
    const key = `${label}|${(el as HTMLAnchorElement).href}`;
    if (!label || seen.has(key)) continue;
    seen.add(key);
    links.push({ kind: 'link', label, detail: (el as HTMLAnchorElement).href, el });
  }

  return { headings: headings.filter((h) => h.label), landmarks, links };
}

/**
 * Moves focus to a chosen item, at the user's request. Elements that aren't focusable get a
 * temporary tabindex="-1", which is removed again as soon as focus leaves them.
 */
export function jumpTo(el: Element): void {
  const target = el as HTMLElement;
  const focusable = target.tabIndex >= 0 || target.hasAttribute('tabindex');
  if (!focusable) {
    target.setAttribute('tabindex', '-1');
    target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
  }
  target.scrollIntoView({ block: 'start' });
  target.focus({ preventScroll: true });
}
