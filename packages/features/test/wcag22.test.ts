import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { pauseAnimation } from '../src/modules/pause-animation';
import { textMagnifier } from '../src/modules/text-magnifier';
import { createTestEnv, loadFixturePage } from './helpers';
import type { TestEnv } from './helpers';

const nextFrame = () => new Promise((r) => setTimeout(r, 40));

describe('text magnifier: WCAG 1.4.13 Content on Hover or Focus', () => {
  let env: TestEnv;
  beforeEach(() => {
    loadFixturePage();
    env = createTestEnv();
  });
  afterEach(() => env.cleanup());

  const tip = () => env.overlay.querySelector<HTMLElement>('[data-part="magnifier"]')!;
  const focus = (el: HTMLElement) => {
    el.tabIndex = 0;
    el.getBoundingClientRect = () =>
      ({
        left: 10,
        top: 10,
        width: 200,
        height: 20,
        right: 210,
        bottom: 30,
        x: 10,
        y: 10,
        toJSON() {},
      }) as DOMRect;
    el.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
  };

  it('Esc dismisses the tooltip without moving focus, and it stays hidden for that block', async () => {
    textMagnifier.apply(true, env.ctx);
    const para = document.querySelector('p')!;
    focus(para);
    await nextFrame();
    expect(tip().style.display).toBe('block');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(tip().style.display).toBe('none');

    // Same block again (e.g. a scroll refresh): still dismissed.
    focus(para);
    await nextFrame();
    expect(tip().style.display).toBe('none');

    // A different block brings it back.
    focus(document.querySelector('h1')!);
    await nextFrame();
    expect(tip().style.display).toBe('block');
    textMagnifier.remove(env.ctx);
  });

  it('removes its key listener on undo', async () => {
    textMagnifier.apply(true, env.ctx);
    textMagnifier.remove(env.ctx);
    expect(() =>
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })),
    ).not.toThrow();
    expect(env.overlay.querySelector('[data-part="magnifier"]')).toBeNull();
  });
});

describe('pause animation: legacy <marquee> (WCAG 2.2.2)', () => {
  let env: TestEnv;
  beforeEach(() => {
    loadFixturePage();
    env = createTestEnv();
  });
  afterEach(() => env.cleanup());

  it('stops marquee tickers and restarts them on undo', () => {
    const m = document.createElement('marquee') as HTMLElement & {
      stop: () => void;
      start: () => void;
    };
    const calls: string[] = [];
    m.stop = () => calls.push('stop');
    m.start = () => calls.push('start');
    m.textContent = 'Last date extended';
    document.body.appendChild(m);

    pauseAnimation.apply(true, env.ctx);
    expect(calls).toEqual(['stop']);
    pauseAnimation.remove(env.ctx);
    expect(calls).toEqual(['stop', 'start']);
  });
});
