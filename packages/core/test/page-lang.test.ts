import { afterEach, describe, expect, it } from 'vitest';
import { languageSwitch, pageLang } from '../src/page-lang';

const plugin = () => {
  const el = document.createElement('div');
  el.className = 'bhashini-plugin-container';
  document.body.append(el);
};
afterEach(() => {
  document.body.replaceChildren();
  document.documentElement.lang = '';
  localStorage.clear();
});

describe('the language a page is read in', () => {
  it('is the one chosen in Bhashini, where its plugin is and the panel speaks it', () => {
    document.documentElement.lang = 'en';
    localStorage.setItem('preferredLanguage', 'hi');
    expect(pageLang(document, ['en', 'hi'])).toBe('en');
    plugin();
    expect(pageLang(document, ['en', 'hi'])).toBe('hi');
    localStorage.setItem('preferredLanguage', 'ta');
    expect(pageLang(document, ['en', 'hi'])).toBe('en');
  });
});

describe('the language switch of the page', () => {
  it('is what the site names, if it can be seen, and never one when that is switched off', () => {
    const add = (cls: string, seen: boolean) => {
      const el = document.createElement('button');
      el.className = cls;
      el.getClientRects = () => (seen ? [{}] : []) as unknown as DOMRectList;
      document.body.append(el);
      return el;
    };
    add('lang', false);
    const shown = add('lang', true);
    const theirs = add('bhashini-dropdown-btn', true);
    expect(languageSwitch(document, '.lang')).toBe(shown);
    expect(languageSwitch(document, undefined)).toBe(theirs);
    expect(languageSwitch(document, false)).toBeUndefined();
  });
});
