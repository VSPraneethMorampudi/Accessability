import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bigTargets } from '../src/modules/big-targets';
import { pauseAnimation } from '../src/modules/pause-animation';
import { muteSound, soundAlerts } from '../src/modules/sound';
import { voiceCommands } from '../src/modules/voice-commands';
import { createTestEnv, loadFixturePage } from './helpers';
import type { TestEnv } from './helpers';

/** What scripts on real websites do. The effects themselves are measured in e2e/effects.spec.ts. */
let env: TestEnv;
beforeEach(() => {
  loadFixturePage();
  env = createTestEnv();
});
afterEach(() => {
  env.cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('sounds that scripts play without putting them on the page', () => {
  it('are muted and named, and play() is the browser’s own again when both settings are off', () => {
    const own = HTMLMediaElement.prototype.play;
    env.store.set({ muteSound: true, soundAlerts: true });
    muteSound.apply(true, env.ctx);
    soundAlerts.apply(true, env.ctx);
    const beep = document.createElement('audio');
    beep.src = '/horn.mp3';
    void beep.play();
    expect(beep.muted).toBe(true);
    expect(env.announced).toEqual(['Sound muted: horn.mp3']);
    // In either order.
    muteSound.remove(env.ctx);
    expect(beep.muted).toBe(false);
    expect(HTMLMediaElement.prototype.play).not.toBe(own);
    soundAlerts.remove(env.ctx);
    expect(HTMLMediaElement.prototype.play).toBe(own);
  });

  it('a silent player is no sound', () => {
    soundAlerts.apply(true, env.ctx);
    const quiet = document.createElement('audio');
    quiet.muted = true;
    void quiet.play();
    expect(env.announced).toEqual([]);
    soundAlerts.remove(env.ctx);
  });
});

describe('sliders', () => {
  it('Bootstrap may move only when the visitor presses something on the page', () => {
    vi.useFakeTimers();
    pauseAnimation.apply(true, env.ctx);
    const moves = () =>
      document
        .querySelector('main')!
        .dispatchEvent(new Event('slide.bs.carousel', { bubbles: true, cancelable: true }));
    expect(moves()).toBe(false);
    document.querySelector('h1')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(moves()).toBe(true);
    vi.advanceTimersByTime(1500);
    expect(moves()).toBe(false);
    // A press on our own panel asks for nothing on the page.
    document
      .getElementById('a11yw-host')!
      .dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(moves()).toBe(false);
    pauseAnimation.remove(env.ctx);
    expect(moves()).toBe(true);
  });

  it('Swiper is stopped, also one that starts later, and only a running one starts again', () => {
    const swiper = (running: boolean) => {
      const el = document.createElement('div');
      el.className = 'swiper';
      const autoplay = { running, stop: vi.fn(), start: vi.fn() };
      Object.assign(el, { swiper: { autoplay } });
      document.body.append(el);
      return { el, autoplay };
    };
    const [runs, stands] = [swiper(true), swiper(false)];
    pauseAnimation.apply(true, env.ctx);
    const later = swiper(true);
    pauseAnimation.onDomChange!([later.el], env.ctx);
    pauseAnimation.remove(env.ctx);
    for (const s of [runs, later]) {
      expect(s.autoplay.stop).toHaveBeenCalledOnce();
      expect(s.autoplay.start).toHaveBeenCalledOnce();
    }
    expect(stands.autoplay.start).not.toHaveBeenCalled();
  });
});

describe('bigger buttons', () => {
  it('gives buttons that stand in the line a box, also later ones, and takes it away again', () => {
    const add = () => {
      const el = document.createElement('span');
      el.setAttribute('role', 'button');
      el.style.display = 'inline'; // what a browser makes of it by itself
      document.querySelector('main')!.append(el);
      return el;
    };
    const first = add();
    bigTargets.apply(true, env.ctx);
    const later = add();
    bigTargets.onDomChange!([later], env.ctx);
    expect([first, later].every((el) => el.hasAttribute('data-a11yw-inline'))).toBe(true);
    bigTargets.remove(env.ctx);
    expect(document.querySelector('[data-a11yw-inline]')).toBeNull();
  });
});

describe('voice commands', () => {
  function fake() {
    const rec = {
      start: vi.fn(),
      abort: vi.fn(),
      onend: null as null | (() => void),
    };
    vi.stubGlobal('SpeechRecognition', function () {
      return rec;
    });
    return rec;
  }
  afterEach(() => vi.unstubAllGlobals());

  it('go on listening after any number of silences', () => {
    vi.useFakeTimers();
    const rec = fake();
    voiceCommands.apply(true, env.ctx);
    for (let i = 0; i < 100; i++) {
      vi.advanceTimersByTime(8000);
      rec.onend!();
      vi.advanceTimersByTime(300);
    }
    expect(rec.start).toHaveBeenCalledTimes(101);
    voiceCommands.remove(env.ctx);
    rec.onend!();
    vi.advanceTimersByTime(300);
    expect(rec.start).toHaveBeenCalledTimes(101);
  });

  it('say so when listening ends at once every time, instead of trying for ever', () => {
    vi.useFakeTimers();
    const rec = fake();
    voiceCommands.apply(true, env.ctx);
    for (let i = 0; i < 10; i++) {
      rec.onend!();
      vi.advanceTimersByTime(300);
    }
    expect(rec.start).toHaveBeenCalledTimes(5);
    expect(env.announced.at(-1)).toMatch(/^Voice commands stopped/);
    voiceCommands.remove(env.ctx);
  });
});
