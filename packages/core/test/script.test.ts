import { describe, expect, it } from 'vitest';
import { JOINED, langForScript, scriptOf, scriptOfLang, textLang } from '../src/script';

/** "Government website" or the like, in the languages the Constitution lists and Bhashini offers. */
const SAMPLES: Record<string, string> = {
  hi: 'सरकारी वेबसाइट',
  bn: 'সরকারি ওয়েবসাইট',
  pa: 'ਸਰਕਾਰੀ ਵੈੱਬਸਾਈਟ',
  gu: 'સરકારી વેબસાઇટ',
  or: 'ସରକାରୀ ୱେବସାଇଟ୍',
  ta: 'அரசு இணையதளம்',
  te: 'ప్రభుత్వ వెబ్‌సైట్',
  kn: 'ಸರ್ಕಾರಿ ಜಾಲತಾಣ',
  ml: 'സർക്കാർ വെബ്സൈറ്റ്',
  ur: 'سرکاری ویب سائٹ',
  sat: 'ᱥᱚᱨᱠᱟᱨᱤ',
  mni: 'ꯁꯔꯀꯥꯔ',
};

describe('the script of a text', () => {
  for (const [lang, text] of Object.entries(SAMPLES)) {
    it(`knows ${lang} by its letters, whatever the page says`, () => {
      expect(textLang(text, 'en')).toBe(lang);
      expect(textLang(text, '')).toBe(lang);
      expect(textLang(text, `${lang}-IN`)).toBe(`${lang}-IN`);
      expect(scriptOfLang(`${lang}-IN`)).toBe(lang);
    });
  }

  it('keeps the language of the page where it fits the letters', () => {
    expect(textLang('नदी धोक्याच्या पातळीवर', 'mr')).toBe('mr');
    expect(textLang('নদীৰ পানী', 'as-IN')).toBe('as-IN');
    expect(textLang('Site officiel', 'fr')).toBe('fr');
    expect(textLang('政府网站', 'zh')).toBe('zh');
    expect(textLang('12-08-2026, 14:30', 'ta')).toBe('ta');
  });

  it('goes by most of the letters, not by the first or the last', () => {
    expect(textLang('PDF: নদীর জলস্তর বিপদসীমার উপরে', 'en')).toBe('bn');
    expect(textLang('Apply for a राशन कार्ड at any centre near you', 'en')).toBe('en');
  });

  it('gives Latin words inside Indian text to English', () => {
    expect(langForScript('latin', 'hi')).toBe('en');
    expect(langForScript('latin', 'ta-IN')).toBe('en');
    expect(langForScript('latin', 'fr')).toBe('fr');
    expect(langForScript('', 'ta')).toBe('ta');
  });

  it('counts digits, spaces and the shared full stop as no script', () => {
    for (const ch of '0 9.,।॥₹') expect(scriptOf(ch), ch).toBe('');
  });

  it('lists every language whose letters join for the stylesheet', () => {
    for (const l of ['hi', 'mr', 'brx', 'as', 'ta', 'ml', 'ur', 'ks'])
      expect(JOINED).toContain(`:lang(${l})`);
    expect(JOINED).not.toContain(':lang(en)');
  });
});
