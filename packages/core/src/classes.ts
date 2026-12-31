import { CLASS_PREFIX, DEFAULT_SETTINGS, FEATURE_KEYS } from './defaults';
import type { FeatureKey, Settings } from './types';

export type TextMode = 'rem' | 'zoom';

const P = CLASS_PREFIX;

/**
 * Class names per feature and value. Shared by the head loader (first paint) and the feature
 * modules (runtime), so both always produce exactly the same <html> classes.
 */
export const CLASS_FNS: { [K in FeatureKey]?: (v: Settings[K], mode: TextMode) => string[] } = {
  textSize: (v, mode) =>
    v === 100 ? [] : [mode === 'zoom' ? `${P}zoom` : `${P}text`, `${P}text-${v}`],
  lineHeight: (v) => (v ? [`${P}lh-${String(v).replace('.', '')}`] : []),
  textSpacing: (v) => (v ? [`${P}ts-${v}`] : []),
  font: (v) => (v === 'off' ? [] : [`${P}font-${v}`]),
  boldText: (v) => (v ? [`${P}bold`] : []),
  shortLines: (v) => (v ? [`${P}short-lines`] : []),
  contrast: (v) => (v === 'off' ? [] : [`${P}contrast-${v}`]),
  saturation: (v) => (v === 'off' ? [] : [`${P}sat-${v}`]),
  colourFilter: (v) => (v === 'off' ? [] : [`${P}cvd-${v}`]),
  colourStrength: (v) => (v === 'mild' ? [`${P}cvd-mild`] : []),
  captions: (v) => (v === 'off' ? [] : [`${P}cc`, `${P}cc-${v}`]),
  highlightLinks: (v) => (v ? [`${P}links`] : []),
  highlightHeadings: (v) => (v ? [`${P}headings`] : []),
  bigCursor: (v) => (v === 'off' ? [] : [`${P}cursor-${v}`]),
  pauseAnimation: (v) => (v ? [`${P}pause`] : []),
  hideImages: (v) => (v === 'off' ? [] : [`${P}hide-img-${v}`]),
  bigTargets: (v) => (v ? [`${P}big-targets`] : []),
  focusOutline: (v) => (v ? [`${P}focus-outline`] : []),
  readAloud: (v) => (v ? [`${P}read-aloud`] : []),
};

export function classesFor(s: Readonly<Settings>, mode: TextMode): string[] {
  const out: string[] = [];
  for (const key of Object.keys(CLASS_FNS) as FeatureKey[]) {
    const fn = CLASS_FNS[key] as ((v: unknown, m: TextMode) => string[]) | undefined;
    if (fn && s[key] !== DEFAULT_SETTINGS[key]) out.push(...fn(s[key], mode));
  }
  return out;
}

/** Every class a feature could ever add, across all its levels and both text modes. */
export function allClassesOf(key: FeatureKey, levels: readonly unknown[]): string[] {
  const fn = CLASS_FNS[key] as ((v: unknown, m: TextMode) => string[]) | undefined;
  if (!fn) return [];
  const set = new Set<string>();
  for (const v of levels)
    for (const m of ['rem', 'zoom'] as const) fn(v, m).forEach((c) => set.add(c));
  return [...set];
}

/** Removes every widget class from <html>. Used by reset paths and destroy(). */
export function stripWidgetClasses(root: Element): void {
  [...root.classList].filter((c) => c.startsWith(P)).forEach((c) => root.classList.remove(c));
  if (root.getAttribute('class') === '') root.removeAttribute('class');
  syncDataAttrs(root, DEFAULT_SETTINGS);
}

const DATA = 'data-a11y-';
const kebab = (k: string) => k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);

/**
 * Public hooks for a site's own CSS and scripts: every setting that is on is mirrored as a
 * data attribute on <html>, e.g. data-a11y-contrast="dark", data-a11y-pause-animation="true".
 * The widget's own rules use classes; these attributes are a stable API that never changes shape.
 */
export function syncDataAttrs(root: Element, s: Readonly<Settings>): void {
  for (const a of [...root.attributes]) if (a.name.startsWith(DATA)) root.removeAttribute(a.name);
  for (const k of FEATURE_KEYS)
    if (s[k] !== DEFAULT_SETTINGS[k]) root.setAttribute(DATA + kebab(k), String(s[k]));
}
