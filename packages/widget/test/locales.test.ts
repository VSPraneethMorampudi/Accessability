import { PROFILES } from '@a11yw/core';
import { CONTROLS, GROUPS } from '@a11yw/features';
import { describe, expect, it } from 'vitest';
import en from '@a11yw/locales/en.json';
import hi from '@a11yw/locales/hi.json';

const EN = en as Record<string, string>;
const HI = hi as Record<string, string>;
const slots = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();

describe('texts of the widget', () => {
  it('has every text in both languages', () => {
    expect(Object.keys(HI).sort()).toEqual(Object.keys(EN).sort());
    for (const [key, text] of [...Object.entries(EN), ...Object.entries(HI)])
      expect(text.trim(), key).not.toBe('');
  });

  it('fills the same values into both languages', () => {
    for (const key of Object.keys(EN)) expect(slots(HI[key]!), key).toEqual(slots(EN[key]!));
  });

  it('is in Hindi where it says Hindi', () => {
    // Numbers and proper names look the same in both.
    const words = (s: string) => /[a-z]{3}/i.test(s.replace(/\{\w+\}/g, ''));
    const same = Object.keys(EN).filter((k) => HI[k] === EN[k] && words(EN[k]!));
    expect(same).toEqual(['opt.font.dyslexia']);
  });

  it('names every setting, choice, tab and ready-made set', () => {
    const wanted = [
      ...GROUPS.map((g) => `group.${g}`),
      ...CONTROLS.flatMap((c) => [
        `ctrl.${c.key}`,
        ...(c.kind === 'levels' ? c.levels.map((v) => `opt.${c.key}.${String(v)}`) : []),
      ]),
      ...PROFILES.flatMap((p) => [
        `profile.${p.id}`,
        `profile.${p.id}.desc`,
        ...(p.note ? [p.note] : []),
      ]),
    ];
    expect(wanted.filter((k) => !(k in EN))).toEqual([]);
  });
});
