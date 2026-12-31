import { ALLOWED, DEFAULT_SETTINGS } from '@a11yw/core';
import type { FeatureModule } from '@a11yw/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bigTargets } from '../src/modules/big-targets';
import { captions, captionsBelow } from '../src/modules/captions';
import { colourFilter, colourStrength } from '../src/modules/colour-filter';
import { contrast } from '../src/modules/contrast';
import { focusMode } from '../src/modules/focus-mode';
import { hideImages } from '../src/modules/hide-images';
import { pauseAnimation } from '../src/modules/pause-animation';
import { readAloud } from '../src/modules/read-aloud';
import { readingGuide } from '../src/modules/reading-guide';
import { SIMPLE_MODULES } from '../src/modules/simple';
import { muteSound, soundAlerts } from '../src/modules/sound';
import { textMagnifier } from '../src/modules/text-magnifier';
import { textSize } from '../src/modules/text-size';
import { textSpacing } from '../src/modules/text-spacing';
import { voiceCommands } from '../src/modules/voice-commands';
import { createTestEnv, loadFixturePage, snapshot } from './helpers';
import type { TestEnv } from './helpers';

const ALL_MODULES: FeatureModule<any>[] = [
  bigTargets,
  textSize,
  textSpacing,
  contrast,
  pauseAnimation,
  hideImages,
  readingGuide,
  focusMode,
  textMagnifier,
  readAloud,
  voiceCommands,
  colourFilter,
  colourStrength,
  captions,
  captionsBelow,
  muteSound,
  soundAlerts,
  ...SIMPLE_MODULES,
];

/**
 * The core promise of the widget: every control can be undone exactly.
 * For every module and every non-default level: apply, then remove, and the page
 * (DOM, attributes, classes, CSS variables, patched globals, overlay) must be identical.
 */
describe('apply() then remove() returns the original page', () => {
  let env: TestEnv;
  beforeEach(() => {
    loadFixturePage();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    env = createTestEnv();
  });
  afterEach(() => env.cleanup());

  it('covers every feature key', () => {
    const ids = ALL_MODULES.map((m) => m.id).sort();
    const keys = Object.keys(ALLOWED)
      .filter((k) => !['profile', 'lang', 'hidden', 'side', 'ttsRate'].includes(k))
      .sort();
    expect(ids).toEqual(keys);
  });

  for (const mod of ALL_MODULES) {
    const levels = (mod.levels ?? [true]).filter((v) => v !== DEFAULT_SETTINGS[mod.id]);
    for (const level of levels) {
      it(`${mod.id} = ${String(level)}`, () => {
        const before = snapshot();
        env.store.set({ [mod.id]: level });
        mod.apply(level, env.ctx);
        mod.onDomChange?.([document.body], env.ctx);
        mod.remove(env.ctx);
        expect(snapshot()).toBe(before);
        expect(env.overlay.childElementCount).toBe(0);
      });
    }

    it(`${mod.id}: switching levels then removing is also clean`, () => {
      const before = snapshot();
      for (const level of levels) mod.apply(level, env.ctx);
      mod.remove(env.ctx);
      expect(snapshot()).toBe(before);
    });
  }
});

describe('module behaviour', () => {
  let env: TestEnv;
  beforeEach(() => {
    loadFixturePage();
    env = createTestEnv();
  });
  afterEach(() => env.cleanup());

  it('hide images keeps images in the accessibility tree and shows their description', () => {
    hideImages.apply('all', env.ctx);
    const img = document.querySelector('img[alt^="Officer"]')!;
    expect(img.isConnected).toBe(true);
    expect(img.getAttribute('alt')).toBe('Officer helping a citizen at a counter');
    const box = img.previousElementSibling!;
    expect(box.getAttribute('data-a11yw')).toBe('alt');
    expect(box.getAttribute('aria-hidden')).toBe('true');
    expect(box.textContent).toBe('Officer helping a citizen at a counter');
    // Decorative images get no box.
    expect(
      document.querySelector('img[alt=""]')!.previousElementSibling?.getAttribute('data-a11yw'),
    ).not.toBe('alt');
    hideImages.remove(env.ctx);
  });

  it('pause animation reports reduced motion to page scripts, then restores matchMedia', () => {
    const original = window.matchMedia;
    pauseAnimation.apply(true, env.ctx);
    expect(window.matchMedia).not.toBe(original);
    pauseAnimation.remove(env.ctx);
    expect(window.matchMedia).toBe(original);
  });

  it('never adds ARIA or changes semantics of the host page', () => {
    const semantics = () =>
      [...document.querySelectorAll('*:not([data-a11yw])')]
        .filter((e) => !e.closest('#a11yw-host,[data-a11yw]'))
        .map((e) =>
          [...e.attributes]
            .filter((a) => a.name.startsWith('aria-') || a.name === 'role')
            .map((a) => `${a.name}=${a.value}`)
            .join(','),
        );
    const ariaBefore = semantics();
    for (const mod of ALL_MODULES.filter((m) => m.id !== 'hideImages')) {
      const level = (mod.levels ?? [true]).find((v) => v !== DEFAULT_SETTINGS[mod.id]);
      mod.apply(level, env.ctx);
    }
    expect(semantics()).toEqual(ariaBefore);
    for (const mod of ALL_MODULES) mod.remove(env.ctx);
  });
});
