import { ALLOWED } from '@a11yw/core';
import type { FeatureKey } from '@a11yw/core';

export type Group = 'text' | 'colour' | 'reading' | 'audio' | 'navigation';

export interface ControlMeta {
  key: FeatureKey;
  group: Group;
  /** For on/off settings: [false, true]. For levelled settings: every value, default first. */
  levels: readonly unknown[];
  kind: 'toggle' | 'levels';
}

const levelsOf = (k: FeatureKey) => ALLOWED[k] as readonly unknown[];

const entry = (key: FeatureKey, group: Group): ControlMeta => {
  const levels = levelsOf(key);
  return {
    key,
    group,
    levels,
    kind: levels.length === 2 && levels[0] === false ? 'toggle' : 'levels',
  };
};

/**
 * Static description of every control, so the UI can render the panel without downloading
 * any lazy module. Order here is the order in the panel.
 */
export const CONTROLS: readonly ControlMeta[] = [
  entry('textSize', 'text'),
  entry('font', 'text'),
  entry('lineHeight', 'text'),
  entry('textSpacing', 'text'),
  entry('boldText', 'text'),
  entry('shortLines', 'text'),
  entry('textMagnifier', 'text'),
  entry('contrast', 'colour'),
  entry('saturation', 'colour'),
  entry('colourFilter', 'colour'),
  entry('colourStrength', 'colour'),
  entry('highlightLinks', 'colour'),
  entry('highlightHeadings', 'colour'),
  entry('readingGuide', 'reading'),
  entry('focusMode', 'reading'),
  entry('pauseAnimation', 'reading'),
  entry('hideImages', 'reading'),
  entry('readAloud', 'audio'),
  entry('captions', 'audio'),
  entry('captionsBelow', 'audio'),
  entry('muteSound', 'audio'),
  entry('soundAlerts', 'audio'),
  entry('bigTargets', 'navigation'),
  entry('bigCursor', 'navigation'),
  entry('focusOutline', 'navigation'),
  entry('voiceCommands', 'navigation'),
];

export const GROUPS: readonly Group[] = ['text', 'colour', 'reading', 'audio', 'navigation'];

/** Pairs that can't be on together (both dim the page). Turning one on turns the other off. */
export const CONFLICTS: Partial<Record<FeatureKey, FeatureKey[]>> = {
  focusMode: ['readingGuide'],
  readingGuide: ['focusMode'],
};
