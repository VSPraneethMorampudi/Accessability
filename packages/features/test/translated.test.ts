import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { extractReadable } from '../src/modules/reader-view';
import { textSpacing } from '../src/modules/text-spacing';
import { createTestEnv, loadFixturePage, snapshot } from './helpers';
import type { TestEnv } from './helpers';

const TAMIL = 'ஆற்றின் நீர்மட்டம் அபாய அளவைத் தாண்டியுள்ளது. உயரமான இடத்திற்குச் செல்லுங்கள்.';

/** What the government's Bhashini plugin does: new text in the same place, and `lang` left alone. */
const translate = (text: string) =>
  document
    .querySelectorAll('main h1, main h2, main p, main a')
    .forEach((el) => (el.firstChild!.nodeValue = text));

describe('a page translated where it stands', () => {
  let env: TestEnv;
  const joined = () => document.documentElement.classList.contains('a11yw-joined');
  beforeEach(() => {
    loadFixturePage();
    env = createTestEnv();
  });
  afterEach(() => env.cleanup());

  it('letters that join are never pulled apart, although the page says it is English', () => {
    translate(TAMIL);
    const before = snapshot();
    textSpacing.apply(3, env.ctx);
    expect(document.documentElement.lang).toBe('en');
    expect(joined()).toBe(true);
    textSpacing.remove(env.ctx);
    expect(snapshot()).toBe(before);
  });

  it('notices a translation that comes later, and the way back', async () => {
    textSpacing.apply(2, env.ctx);
    expect(joined()).toBe(false);
    translate(TAMIL);
    await vi.waitFor(() => expect(joined()).toBe(true));
    translate('The river is above the danger mark. Please go to higher ground.');
    await vi.waitFor(() => expect(joined()).toBe(false));
    textSpacing.remove(env.ctx);
  });

  it('stops looking once the setting is off', async () => {
    textSpacing.apply(2, env.ctx);
    textSpacing.remove(env.ctx);
    translate(TAMIL);
    await new Promise((r) => setTimeout(r, 400));
    expect(joined()).toBe(false);
  });

  it('leaves pages alone that say the right language', () => {
    document.documentElement.lang = 'ta';
    translate(TAMIL);
    textSpacing.apply(3, env.ctx);
    expect(joined()).toBe(false); // the stylesheet knows it by :lang(ta)
    textSpacing.remove(env.ctx);
  });

  it('reader view says the real language, for its voice, its spacing and screen readers', () => {
    translate(TAMIL);
    const main = document.querySelector('main')!;
    const english = document.createElement('p');
    english.textContent = 'Published by the district control room.';
    main.append(english);
    const { lang, content } = extractReadable(env.ctx);
    expect(lang).toBe('ta');
    expect(content.querySelector('h1')!.closest('[lang]')).toBeNull(); // takes the language of the whole
    expect([...content.querySelectorAll('p')].at(-1)!.lang).toBe('en');
    // A paragraph marked as Hindi that is now Tamil.
    expect(content.querySelector('[lang="hi"]')).toBeNull();
  });
});
