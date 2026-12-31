/**
 * Which script a text is written in, seen from its letters.
 *
 * The page's `lang` can't be trusted for this. A page translated where it stands keeps its old `lang`
 * (the government's Bhashini plugin works that way), and many pages never had the right one. But an
 * English voice can't say Tamil, and letter spacing pulls joined letters apart.
 */

/**
 * Languages by script. The first of each group names the script: 'hi' is Devanagari, 'bn' Bengali.
 * The first nine are in the order of their Unicode blocks (U+0900 on, 128 characters each).
 */
const GROUPS =
  'hi mr ne sa kok gom mai bho doi brx,bn as,pa,gu,or,ta,te,kn,ml,ur ar fa ks sd,sat,mni'
    .split(',')
    .map((g) => g.split(' '));

/** The main language of a script, 'latin', or '' for what belongs to none (digits, punctuation). */
export type Script = string;

/** Matches elements in a language whose letters join, so letter spacing would break the words. */
export const JOINED = GROUPS.flat()
  .map((l) => `:lang(${l})`)
  .join();

export function scriptOf(ch: string): Script {
  const c = ch.charCodeAt(0);
  if (c === 0x964 || c === 0x965) return ''; // "।" and "॥" end a sentence in most of these scripts
  if (c >= 0x900 && c < 0xd80) return GROUPS[(c - 0x900) >> 7]![0]!;
  if (c >= 0xa8e0 && c < 0xa900) return 'hi';
  if (c >= 0x1c50 && c < 0x1c80) return 'sat';
  if (c >= 0xabc0 && c < 0xac00) return 'mni';
  if (/[A-Za-zÀ-ɏ]/.test(ch)) return 'latin';
  return /\p{Script=Arabic}/u.test(ch) ? 'ur' : '';
}

/** The script a language is written in. Every language not listed above counts as 'latin'. */
export function scriptOfLang(lang: string): Script {
  const p = lang.toLowerCase().split(/[-_]/)[0]!;
  return GROUPS.find((g) => g.includes(p))?.[0] ?? 'latin';
}

/** The language of letters in a script, inside text marked as `lang`. */
export function langForScript(script: Script, lang: string): string {
  if (!script || script === scriptOfLang(lang)) return lang;
  return script === 'latin' ? 'en' : script;
}

/** The language of a text as far as its letters tell: `lang` where it fits most of them. */
export function textLang(text: string, lang: string): string {
  const count: Record<Script, number> = {};
  let most = '';
  for (const ch of text.slice(0, 1000)) {
    const s = scriptOf(ch);
    if (!s) continue;
    count[s] = (count[s] ?? 0) + 1;
    if (count[s] > (count[most] ?? 0)) most = s;
  }
  return langForScript(most, lang);
}
