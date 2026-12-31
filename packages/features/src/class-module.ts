import { CLASS_FNS, allClassesOf } from '@a11yw/core';
import type { FeatureKey, FeatureModule, Settings, TextMode } from '@a11yw/core';

type Group = FeatureModule['group'];

export function setClasses(root: HTMLElement, all: string[], wanted: string[]): void {
  for (const c of all) if (!wanted.includes(c)) root.classList.remove(c);
  for (const c of wanted) root.classList.add(c);
  if (root.getAttribute('class') === '') root.removeAttribute('class');
}

/**
 * A control that is pure CSS: it only toggles classes on <html>; the rules live in the page
 * stylesheet. Undo is exact because the module removes every class it could ever have added.
 */
export function classModule<K extends FeatureKey>(
  id: K,
  group: Group,
  levels: readonly Settings[K][],
  mode: () => TextMode = () => 'rem',
): FeatureModule<Settings[K]> {
  const all = allClassesOf(id, levels);
  const fn = CLASS_FNS[id] as (v: Settings[K], m: TextMode) => string[];
  return {
    id,
    group,
    levels,
    apply(value, ctx) {
      setClasses(ctx.root, all, fn(value, mode()));
    },
    remove(ctx) {
      setClasses(ctx.root, all, []);
    },
  };
}
