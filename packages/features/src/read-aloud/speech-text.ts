/**
 * Turning page text into something a voice can say clearly.
 *
 * 1. Language per run of script, not per page: Hindi words on an English page go to a Hindi
 *    voice, English words on a Tamil page to an English voice. An English voice cannot say
 *    Indian letters at all (it skips or mangles them), which made mixed pages unintelligible.
 *    It also gets pages right that were translated where they stand and still say `lang="en"`.
 * 2. Indian region by default on Indian sites (en-IN, hi-IN), so names, places and numbers are
 *    said the way listeners expect.
 * 3. Symbols and number formats said as words: ₹30, 02-12-2026, 1800-000-1234, &.
 */
import { scriptOf, scriptOfLang } from '@a11yw/core';
import type { Script } from '@a11yw/core';

const primary = (l: string) => l.toLowerCase().replace('_', '-').split('-')[0]!;

export interface Run {
  start: number;
  end: number;
  script: Script;
}

/**
 * Splits text into runs of one script. Digits, spaces and punctuation stay with the run they sit
 * in. A minority run of a single letter is merged into its neighbour (no voice switch for "a").
 */
export function scriptRuns(text: string): Run[] {
  // Letter runs: script, first and last letter index, letter count.
  const raw: { script: Script; first: number; last: number; n: number }[] = [];
  for (let i = 0; i < text.length; i++) {
    const s = scriptOf(text[i]!);
    if (!s) continue;
    const r = raw[raw.length - 1];
    if (r && (r.script === s || r.n < 2)) {
      if (r.n < 2) r.script = s; // a lone letter takes the script of what follows
      r.last = i;
      r.n++;
    } else raw.push({ script: s, first: i, last: i, n: 1 });
  }
  // A lone letter in the middle ("a", "I") stays with the run before it.
  const merged: typeof raw = [];
  for (const r of raw) {
    const p = merged[merged.length - 1];
    if (p && (r.n < 2 || p.script === r.script)) {
      p.last = r.last;
      p.n += r.n;
    } else merged.push({ ...r });
  }
  if (!merged.length) return [{ start: 0, end: text.length, script: '' }];
  const runs: Run[] = merged.map((r) => ({ start: 0, end: text.length, script: r.script }));
  // Cut at the last space before the next run, so digits and punctuation stay with their words.
  for (let i = 1; i < merged.length; i++) {
    const prevLast = merged[i - 1]!.last;
    let cut = merged[i]!.first;
    for (let j = cut; j > prevLast + 1; j--) {
      if (/\s/.test(text[j - 1]!)) {
        cut = j;
        break;
      }
    }
    runs[i - 1]!.end = cut;
    runs[i]!.start = cut;
  }
  return runs;
}

/** Adds the Indian region where none is given, on sites that are Indian (they offer Hindi). */
export function withRegion(lang: string, indian: boolean): string {
  if (lang.includes('-')) return lang;
  const p = primary(lang);
  const ofIndia = p === 'en' || (scriptOfLang(p) !== 'latin' && p !== 'ar' && p !== 'fa');
  return p === 'hi' || (indian && ofIndia) ? `${p}-IN` : lang;
}

/** An amount as the language says it: "30 rupees", "30 रुपये", "30 இந்திய ரூபாய்கள்". */
function rupees(n: string, lang: string): string {
  const p = primary(lang);
  if (p === 'en' || p === 'hi') return `${n} ${p === 'en' ? 'rupees' : 'रुपये'}`;
  try {
    return new Intl.NumberFormat(lang, {
      style: 'currency',
      currency: 'INR',
      currencyDisplay: 'name',
      minimumFractionDigits: 0,
    }).format(Number(n.replace(/,/g, '')));
  } catch {
    return `${n} rupees`;
  }
}

/** Text as it should be said: currency, dates, phone numbers and "&" as words. */
export function forSpeech(text: string, lang: string): string {
  const and = { en: ' and ', hi: ' और ' }[primary(lang)];
  return (
    text
      .replace(/₹\s?(\d[\d,]*(?:\.\d+)?)/g, (_, n: string) => rupees(n, lang))
      .replace(
        /\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\b/g,
        (m, d: string, mo: string, y: string) => {
          // Indian order: day, month, year.
          const date = new Date(Number(y), Number(mo) - 1, Number(d));
          if (date.getMonth() !== Number(mo) - 1 || date.getDate() !== Number(d)) return m;
          try {
            return new Intl.DateTimeFormat(lang, {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            }).format(date);
          } catch {
            return m;
          }
        },
      )
      // Phone and helpline numbers: digit by digit, with a pause between groups.
      .replace(/\b(\d{3,5})[- ](\d{3})[- ](\d{3,4})\b/g, (_, a: string, b: string, c: string) =>
        [a, b, c].map((g) => g.split('').join(' ')).join(', '),
      )
      .replace(/\s&\s/g, and ?? ' & ')
  );
}
