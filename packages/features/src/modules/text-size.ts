import { ALLOWED, CLASS_FNS, TEXT_MODE_KEY, allClassesOf, measureBaseFontSize } from '@a11yw/core';
import type { FeatureModule, HostContext, TextMode, TextSize } from '@a11yw/core';
import { setClasses } from '../class-module';

const LEVELS = ALLOWED.textSize as readonly TextSize[];
const ALL = allClassesOf('textSize', LEVELS);
const fn = CLASS_FNS.textSize!;
/** What was measured on this page. */
const measured = new WeakMap<HostContext, TextMode>();

/**
 * Text size.
 * - rem mode: scales the root font-size, which resizes rem/em-based sites cleanly.
 * - zoom mode: for px-based sites where root scaling changes nothing; zooms body children instead.
 * - auto: tries rem, measures a sample of body text, and falls back to zoom if it didn't grow.
 *   Measured on every page, because many websites mix new pages in rem with old ones in px. The last
 *   result is remembered so the head loader can start with it, which avoids a flash on most pages.
 */
export const textSize: FeatureModule<TextSize> = {
  id: 'textSize',
  group: 'text',
  levels: LEVELS,
  apply(value, ctx) {
    setClasses(ctx.root, ALL, []);
    ctx.setVar('--a11yw-base-fs', measureBaseFontSize(ctx.doc));
    const mode = resolveMode(ctx);
    setClasses(ctx.root, ALL, fn(value, mode));
  },
  remove(ctx) {
    setClasses(ctx.root, ALL, []);
    ctx.setVar('--a11yw-base-fs', null);
  },
};

function resolveMode(ctx: HostContext): TextMode {
  const configured = ctx.config.textSizeMode;
  if (configured !== 'auto') return configured;
  const known = measured.get(ctx);
  if (known) return known;

  const sample = findSample(ctx);
  if (!sample) return readMode(ctx.win);
  const before = parseFloat(ctx.win.getComputedStyle(sample).fontSize);
  setClasses(ctx.root, ALL, fn(150, 'rem'));
  const after = parseFloat(ctx.win.getComputedStyle(sample).fontSize);
  setClasses(ctx.root, ALL, []);
  const mode: TextMode = before > 0 && after / before < 1.1 ? 'zoom' : 'rem';
  measured.set(ctx, mode);
  writeMode(ctx.win, mode);
  return mode;
}

function findSample(ctx: HostContext): Element | null {
  for (const el of ctx.doc.querySelectorAll('main p, article p, p, li, td')) {
    if (!ctx.isWidgetNode(el) && (el.textContent ?? '').trim().length > 20) return el;
  }
  return null;
}

function readMode(win: Window): TextMode {
  try {
    return win.localStorage.getItem(TEXT_MODE_KEY) === 'zoom' ? 'zoom' : 'rem';
  } catch {
    return 'rem';
  }
}

function writeMode(win: Window, mode: TextMode): void {
  try {
    win.localStorage.setItem(TEXT_MODE_KEY, mode);
  } catch {
    /* storage blocked: the loader starts with rem */
  }
}
