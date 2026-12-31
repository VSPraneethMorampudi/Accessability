import { ALLOWED } from '@a11yw/core';
import type { FeatureModule, Settings } from '@a11yw/core';
import { classModule } from '../class-module';

const lv = <K extends keyof Settings>(k: K) =>
  ALLOWED[k as Exclude<K, 'v'>] as readonly Settings[K][];

export const lineHeight = classModule('lineHeight', 'text', lv('lineHeight'));
export const font = classModule('font', 'text', lv('font'));
export const boldText = classModule('boldText', 'text', lv('boldText'));
export const shortLines = classModule('shortLines', 'text', lv('shortLines'));
export const saturation = classModule('saturation', 'colour', lv('saturation'));
export const highlightLinks = classModule('highlightLinks', 'colour', lv('highlightLinks'));
export const highlightHeadings = classModule(
  'highlightHeadings',
  'colour',
  lv('highlightHeadings'),
);
export const bigCursor = classModule('bigCursor', 'reading', lv('bigCursor'));
export const focusOutline = classModule('focusOutline', 'navigation', lv('focusOutline'));

export const SIMPLE_MODULES: FeatureModule<any>[] = [
  lineHeight,
  font,
  boldText,
  shortLines,
  saturation,
  highlightLinks,
  highlightHeadings,
  bigCursor,
  focusOutline,
];
