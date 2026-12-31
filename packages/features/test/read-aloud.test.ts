import { describe, expect, it } from 'vitest';
import { MAX_CHUNK, sentences } from '../src/read-aloud/segment';
import { scoreVoice } from '../src/read-aloud/engines';
import { forSpeech, scriptRuns, withRegion } from '../src/read-aloud/speech-text';
import { collectText, rangeFor } from '../src/read-aloud/text-map';
import { createTestEnv, loadFixturePage } from './helpers';

describe('sentences', () => {
  it('splits English sentences', () => {
    const s = sentences('Apply online. It takes ten minutes! Ready?', 'en');
    expect(s.map((x) => x.text)).toEqual(['Apply online.', 'It takes ten minutes!', 'Ready?']);
  });

  it('splits Hindi on the danda', () => {
    const s = sentences('ऑनलाइन आवेदन करें। इसमें दस मिनट लगते हैं।', 'hi');
    expect(s).toHaveLength(2);
    expect(s[0]!.text).toBe('ऑनलाइन आवेदन करें।');
  });

  it('keeps every chunk under the Chrome cut-off', () => {
    const long =
      Array.from({ length: 80 }, (_, i) => `word${i}`).join(' ') +
      ', ' +
      'more words here '.repeat(20);
    for (const c of sentences(long, 'en')) expect(c.text.length).toBeLessThanOrEqual(MAX_CHUNK);
  });

  it('offsets point back into the source text', () => {
    const text = '  First one.   Second one.';
    for (const s of sentences(text, 'en')) expect(text.slice(s.start, s.end)).toBe(s.text);
  });
});

describe('collectText / rangeFor', () => {
  it('maps sentences back to DOM ranges and skips the widget', () => {
    loadFixturePage();
    const env = createTestEnv();
    const main = document.querySelector('main')!;
    const map = collectText(main, env.ctx);
    expect(map.text).toContain('Ministry of Example Services\nApply for a certificate');
    const start = map.text.indexOf('It takes');
    const range = rangeFor(map, start, start + 'It takes about ten minutes.'.length, document)!;
    expect(range.toString()).toBe('It takes about ten minutes.');
    env.cleanup();
  });
});

describe('speech text', () => {
  it('splits mixed English and Hindi into runs a voice can say', () => {
    const text = 'Type “income certificate” or “राशन कार्ड”. Fine.';
    const runs = scriptRuns(text);
    expect(runs.map((r) => r.script)).toEqual(['latin', 'hi', 'latin']);
    expect(text.slice(runs[1]!.start, runs[1]!.end).trim()).toBe('“राशन कार्ड”.');
    // Runs cover the text with no gaps.
    expect(runs[0]!.start).toBe(0);
    expect(runs.at(-1)!.end).toBe(text.length);
  });

  it('does not switch voice for one stray letter', () => {
    expect(scriptRuns('फ़ॉर्म A भरें').map((r) => r.script)).toEqual(['hi']);
  });

  it('takes the full stop "।" for no letter: Bengali, Odia and Punjabi end sentences with it too', () => {
    expect(scriptRuns('নদীর জলস্তর বিপদসীমার উপরে।').map((r) => r.script)).toEqual(['bn']);
    expect(scriptRuns('ନଦୀର ଜଳସ୍ତର ବଢ଼ୁଛି।').map((r) => r.script)).toEqual(['or']);
    expect(scriptRuns('ਨਦੀ ਦਾ ਪਾਣੀ ਵਧ ਰਿਹਾ ਹੈ।').map((r) => r.script)).toEqual(['pa']);
  });

  it('adds the Indian region on Indian sites', () => {
    expect(withRegion('en', true)).toBe('en-IN');
    expect(withRegion('en', false)).toBe('en');
    expect(withRegion('hi', false)).toBe('hi-IN');
    expect(withRegion('en-GB', true)).toBe('en-GB');
    expect(withRegion('ta', true)).toBe('ta-IN');
    expect(withRegion('ur', true)).toBe('ur-IN');
    expect(withRegion('ar', true)).toBe('ar');
    expect(withRegion('fr', true)).toBe('fr');
  });

  it('says money, dates, phone numbers and "&" as words', () => {
    expect(forSpeech('Fee ₹30 & ₹1,200', 'en-IN')).toBe('Fee 30 rupees and 1,200 rupees');
    expect(forSpeech('शुल्क ₹30', 'hi-IN')).toBe('शुल्क 30 रुपये');
    // No English words for a Tamil voice.
    expect(forSpeech('கட்டணம் ₹1,200', 'ta-IN')).toMatch(/^கட்டணம் 1,200 .*ரூபாய்/);
    expect(forSpeech('அரிசி & பருப்பு', 'ta-IN')).toBe('அரிசி & பருப்பு');
    expect(forSpeech('On 02-12-2026', 'en-IN')).toBe('On 2 December 2026');
    expect(forSpeech('Not a date 31-02-2026', 'en-IN')).toBe('Not a date 31-02-2026');
    expect(forSpeech('Call 1800-180-1551', 'en-IN')).toBe('Call 1 8 0 0, 1 8 0, 1 5 5 1');
  });
});

describe('voice choice', () => {
  const v = (name: string, lang: string, localService = true) => ({
    name,
    lang,
    localService,
    default: false,
  });
  const best = (lang: string, list: ReturnType<typeof v>[], localOnly = false) =>
    list.reduce((a, b) => (scoreVoice(b, lang, localOnly) > scoreVoice(a, lang, localOnly) ? b : a))
      .name;
  const windows = [
    v('Microsoft David - English (United States)', 'en-US'),
    v('Microsoft Heera - English (India)', 'en-IN'),
    v('Microsoft Kalpana - Hindi (India)', 'hi-IN'),
    v('Google US English', 'en-US', false),
    v('Google हिन्दी', 'hi-IN', false),
  ];

  it('prefers the Indian voice over the first English one', () => {
    expect(best('en-IN', windows)).toBe('Microsoft Heera - English (India)');
  });

  it('prefers natural voices, but keeps text on the device when asked', () => {
    expect(best('hi-IN', windows)).toBe('Google हिन्दी');
    expect(best('hi-IN', windows, true)).toBe('Microsoft Kalpana - Hindi (India)');
  });

  it('never uses a voice of another language', () => {
    expect(scoreVoice(v('Microsoft David', 'en-US'), 'hi-IN')).toBe(-Infinity);
  });
});

describe('collectText separators', () => {
  it('keeps boxes and touching inline elements apart, and skips controls on a page read', () => {
    const env = createTestEnv();
    const root = document.createElement('div');
    root.innerHTML =
      '<p><b>12</b>services online</p><ul><li><a href="#">Income certificate</a></li><li><a href="#">New ration card</a></li></ul>' +
      '<form><label for="n">Full name</label><input id="n"><button>Submit application</button></form>';
    document.body.appendChild(root);
    const page = collectText(root, env.ctx, { controls: true }).text;
    expect(page).toBe('12 services online\nIncome certificate\nNew ration card');
    expect(collectText(root, env.ctx).text).toContain('Full name');
    root.remove();
    env.cleanup();
  });
});
