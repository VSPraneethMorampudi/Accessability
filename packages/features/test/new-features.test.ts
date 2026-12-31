import { DEFAULT_SETTINGS, syncDataAttrs } from '@a11yw/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { extractReadable } from '../src/modules/reader-view';
import { muteSound } from '../src/modules/sound';
import { parseCommand } from '../src/modules/voice-commands';
import { createTestEnv } from './helpers';
import type { TestEnv } from './helpers';

describe('voice commands', () => {
  it('takes the words after "click" and "type", keeping their case', () => {
    expect(parseCommand('click Apply now')?.arg).toBe('Apply now');
    expect(parseCommand('Type Ramesh Kumar')?.arg).toBe('Ramesh Kumar');
    expect(parseCommand('आवेदन करें क्लिक करो')?.arg).toBe('आवेदन करें');
    expect(parseCommand('लिखो रमेश')?.arg).toBe('रमेश');
  });
  it('matches fixed phrases and ignores chatter', () => {
    expect(parseCommand('please scroll down')).not.toBeNull();
    expect(parseCommand('open menu')).not.toBeNull();
    expect(parseCommand('what a lovely day')).toBeNull();
  });
  it('"click" presses the best-matching visible button; "type" writes into the focused field', () => {
    document.body.innerHTML =
      '<button id="a">Apply now</button><button id="b">Apply now for pension</button><input id="f" value="Hi">';
    for (const el of document.querySelectorAll('button,input'))
      el.getBoundingClientRect = () => ({ width: 10, height: 10 }) as DOMRect;
    const env = createTestEnv();
    const clicked = vi.fn();
    document.getElementById('a')!.addEventListener('click', clicked);
    const c = parseCommand('click apply now')!;
    c.action(env.ctx, c.arg);
    expect(clicked).toHaveBeenCalledOnce();
    const f = document.getElementById('f') as HTMLInputElement;
    f.focus();
    f.setSelectionRange(2, 2);
    const ty = parseCommand('type there')!;
    ty.action(env.ctx, ty.arg);
    expect(f.value).toBe('Hi there');
    env.cleanup();
  });
});

describe('reader view', () => {
  let env: TestEnv;
  beforeEach(() => {
    document.body.innerHTML = `
      <header><nav><a href="/">Home</a></nav></header>
      <main><h1>Pension scheme</h1><p onclick="alert(1)" style="color:red" class="x">Apply <a href="javascript:alert(1)">here</a> or <a href="/apply">online</a>.</p>
      <script>alert(1)</script><form><input></form><img src="/a.png" alt="Form sample"><img src="/b.png" alt="">
      <aside>Related links</aside><div hidden>Secret</div></main>`;
    env = createTestEnv();
  });
  afterEach(() => env.cleanup());

  it('keeps the content, drops chrome, scripts, forms and unsafe links, and copies no attributes', () => {
    const r = extractReadable(env.ctx);
    const box = document.createElement('div');
    box.append(r.content);
    expect(r.title).toBe('Pension scheme');
    expect(box.textContent).toContain('Apply here or online.');
    expect(box.textContent).not.toMatch(/Home|Related|Secret|alert/);
    expect(box.querySelector('script,form,input,nav,aside,[onclick],[style],[class]')).toBeNull();
    const links = [...box.querySelectorAll('a')];
    expect(links[0]!.hasAttribute('href')).toBe(false);
    expect(links[1]!.getAttribute('href')).toMatch(/\/apply$/);
    expect([...box.querySelectorAll('img')].map((i) => i.alt)).toEqual(['Form sample']);
  });
});

describe('mute sound', () => {
  it('mutes media and unmutes only what it muted', () => {
    document.body.innerHTML = '<video id="a"></video><audio id="b" muted></audio>';
    const env = createTestEnv();
    const a = document.getElementById('a') as HTMLVideoElement;
    const b = document.getElementById('b') as HTMLAudioElement;
    b.muted = true;
    muteSound.apply(true, env.ctx);
    expect(a.muted).toBe(true);
    muteSound.remove(env.ctx);
    expect(a.muted).toBe(false);
    expect(b.muted).toBe(true);
    env.cleanup();
  });
});

describe('data attributes for site CSS', () => {
  it('mirrors settings that are on, and clears them on reset', () => {
    const root = document.documentElement;
    syncDataAttrs(root, {
      ...DEFAULT_SETTINGS,
      contrast: 'dark',
      pauseAnimation: true,
      textSize: 150,
    });
    expect(root.getAttribute('data-a11y-contrast')).toBe('dark');
    expect(root.getAttribute('data-a11y-pause-animation')).toBe('true');
    expect(root.getAttribute('data-a11y-text-size')).toBe('150');
    syncDataAttrs(root, DEFAULT_SETTINGS);
    expect([...root.attributes].some((a) => a.name.startsWith('data-a11y-'))).toBe(false);
  });
});

describe('colour-blind filter matrices', () => {
  it('keep white and greys unchanged at every strength (each row sums to 1)', async () => {
    const { matrixValues } = await import('../src/modules/colour-filter');
    for (const s of [0.5, 1]) {
      const v = matrixValues([1, 0, 0, 0.163, 0.725, 0.112, 0.455, -0.645, 1.191], s)
        .split(' ')
        .map(Number);
      for (const row of [0, 5, 10]) expect(v[row]! + v[row + 1]! + v[row + 2]!).toBeCloseTo(1, 3);
    }
  });
  it('mild is exactly half way between no change and the full correction', async () => {
    const { matrixValues } = await import('../src/modules/colour-filter');
    const full = matrixValues([1, 0, 0, 0.163, 0.725, 0.112, 0.455, -0.645, 1.191], 1)
      .split(' ')
      .map(Number);
    const mild = matrixValues([1, 0, 0, 0.163, 0.725, 0.112, 0.455, -0.645, 1.191], 0.5)
      .split(' ')
      .map(Number);
    const id = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0];
    mild.forEach((v, i) => expect(v).toBeCloseTo((id[i]! + full[i]!) / 2, 3));
  });
});
