import type { FeatureKey, ModuleSource } from '@a11yw/core';
import { bigTargets } from './modules/big-targets';
import { colourFilter, colourStrength } from './modules/colour-filter';
import { contrast } from './modules/contrast';
import { hideImages } from './modules/hide-images';
import { pauseAnimation } from './modules/pause-animation';
import {
  bigCursor,
  boldText,
  focusOutline,
  font,
  highlightHeadings,
  highlightLinks,
  lineHeight,
  saturation,
  shortLines,
} from './modules/simple';
import { textSize } from './modules/text-size';
import { textSpacing } from './modules/text-spacing';

/**
 * Module sources for the engine. The CSS-class controls are tiny and loaded eagerly (they must
 * match what the head loader already painted). Pointer-driven and audio modules are dynamic
 * imports, so in the ES-module build a site that never uses them never downloads them.
 */
export const MODULES: Partial<Record<FeatureKey, ModuleSource>> = {
  textSize,
  lineHeight,
  textSpacing,
  font,
  boldText,
  shortLines,
  contrast,
  saturation,
  colourFilter,
  colourStrength,
  highlightLinks,
  highlightHeadings,
  bigCursor,
  bigTargets,
  focusOutline,
  pauseAnimation,
  hideImages,
  readingGuide: () => import('./modules/reading-guide').then((m) => m.readingGuide),
  focusMode: () => import('./modules/focus-mode').then((m) => m.focusMode),
  textMagnifier: () => import('./modules/text-magnifier').then((m) => m.textMagnifier),
  readAloud: () => import('./modules/read-aloud').then((m) => m.readAloud),
  voiceCommands: () => import('./modules/voice-commands').then((m) => m.voiceCommands),
  captions: () => import('./modules/captions').then((m) => m.captions),
  captionsBelow: () => import('./modules/captions').then((m) => m.captionsBelow),
  muteSound: () => import('./modules/sound').then((m) => m.muteSound),
  soundAlerts: () => import('./modules/sound').then((m) => m.soundAlerts),
};

export const loadSpeaker = () => import('./read-aloud/speaker');
export const loadPageStructure = () => import('./modules/page-structure');
export const loadReader = () => import('./modules/reader-view');
