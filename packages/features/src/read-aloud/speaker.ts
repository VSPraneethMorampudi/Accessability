import { langForScript } from '@a11yw/core';
import type { HostContext } from '@a11yw/core';
import { BrowserTts, CloudTts } from './engines';
import type { TtsEngine } from './engines';
import { sentences } from './segment';
import { forSpeech, scriptRuns, withRegion } from './speech-text';
import { collectText, rangeFor } from './text-map';

/** Text the visitor has selected on the page. */
export interface Picked {
  text: string;
  range: Range;
}

export type SpeakerState = 'idle' | 'playing' | 'paused';

interface Chunk {
  /** What the voice says ("30 rupees"), which can differ from what is on the page ("₹30"). */
  text: string;
  lang: string;
  range: Range | null;
  /** Number of the sentence it belongs to: a sentence in two scripts is two chunks. */
  n: number;
}

const HIGHLIGHT = 'a11yw-reading';

/**
 * Plays text sentence by sentence and highlights the current sentence with the CSS Custom
 * Highlight API (no DOM changes). It only ever starts from an explicit user action:
 * a click on text with click-to-read on, or a "Read" button. It never auto-starts, so it can't
 * talk over a screen reader.
 */
export class Speaker {
  state: SpeakerState = 'idle';
  private engine: TtsEngine;
  private listeners = new Set<(s: SpeakerState) => void>();
  private token = 0;
  private chunks: Chunk[] = [];
  private at = 0;
  /** Set when something other than the end of a chunk decided what comes next. */
  private moved = false;
  private wake: (() => void) | null = null;

  constructor(private ctx: HostContext) {
    const cfg = ctx.config.readAloud;
    this.engine =
      cfg.engine === 'cloud' && cfg.endpoint
        ? new CloudTts(cfg.endpoint, ctx.win)
        : new BrowserTts(ctx.win, ctx.config.preset === 'gov');
  }

  get supported(): boolean {
    return !(this.engine instanceof BrowserTts) || this.engine.supported;
  }

  onState(fn: (s: SpeakerState) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** Reads the page's main content (main > article > body without nav/header/footer). */
  readPage(): Promise<void> {
    const doc = this.ctx.doc;
    const main = doc.querySelector('main, [role="main"]') ?? doc.querySelector('article');
    return this.read(main ?? doc.body, { chrome: !main, controls: true });
  }

  /** Reads what was selected when the panel opened. By now a press on it has undone the selection. */
  readSelection(picked: Picked | null): Promise<void> {
    const text = picked?.text.trim();
    if (!text) {
      this.ctx.alert(this.ctx.t('read.noSelection'));
      return Promise.resolve();
    }
    const lang = langOf(picked!.range.startContainer.parentElement, this.ctx);
    return this.play(
      sentences(text, lang).flatMap((s, n) => this.chunksOf(s.text, lang, () => null, n)),
    );
  }

  /** Reads one element, e.g. the paragraph clicked with click-to-read on. */
  readElement(el: Element): Promise<void> {
    return this.read(el, {});
  }

  private read(el: Element, skip: { chrome?: boolean; controls?: boolean }): Promise<void> {
    const map = collectText(el, this.ctx, skip);
    const doc = this.ctx.doc;
    const chunks = sentences(map.text, langOf(el, this.ctx)).flatMap((s, n) => {
      const range = rangeFor(map, s.start, s.end, doc);
      const from = range?.startContainer.parentElement ?? el;
      const rangeOf = (a: number, b: number) => rangeFor(map, s.start + a, s.start + b, doc);
      return this.chunksOf(s.text, langOf(from, this.ctx), rangeOf, n);
    });
    if (!chunks.length) {
      this.ctx.alert(this.ctx.t('read.nothing'));
      return Promise.resolve();
    }
    return this.play(chunks);
  }

  /**
   * Stops speaking and remembers the sentence. The browsers' own pause is not used: on Android it
   * ends the speech for good, and Chrome drops some voices after a few seconds of it.
   */
  pause(): void {
    if (this.state !== 'playing') return;
    this.moved = true;
    this.setState('paused');
    this.engine.cancel();
  }

  /** Carries on with the words it was saying. */
  resume(): void {
    if (this.state !== 'paused') return;
    this.setState('playing');
    this.wake?.();
  }

  /** Goes to the next (1) or previous (-1) sentence, or says this one again (0). */
  skip(step: -1 | 0 | 1): void {
    if (this.state === 'idle') return;
    const c = this.chunks;
    const startOf = (i: number) => {
      while (i > 0 && c[i - 1]!.n === c[i]!.n) i--;
      return i;
    };
    let i = startOf(this.at);
    if (step < 0 && i > 0) i = startOf(i - 1);
    if (step > 0) while (i < c.length && c[i]!.n === c[this.at]!.n) i++;
    this.at = i;
    this.moved = true;
    this.engine.cancel();
    this.resume();
  }

  stop(): void {
    this.token++;
    this.engine.cancel();
    this.wake?.();
    this.clearHighlight();
    this.setState('idle');
  }

  /**
   * One sentence as chunks a voice can say: split where the script changes (Hindi words go to a
   * Hindi voice), each in its region's voice, with symbols and numbers written out as words.
   */
  private chunksOf(
    text: string,
    elLang: string,
    rangeOf: (a: number, b: number) => Range | null,
    n: number,
  ): Chunk[] {
    const indian = /-in$/i.test(elLang) || this.ctx.config.languages.includes('hi');
    return scriptRuns(text).flatMap((r) => {
      const raw = text.slice(r.start, r.end);
      const lead = raw.length - raw.trimStart().length;
      const said = raw.trim();
      if (!/[\p{L}\p{N}]/u.test(said)) return [];
      const lang = withRegion(langForScript(r.script, elLang), indian);
      return [
        {
          text: forSpeech(said, lang),
          lang,
          range: rangeOf(r.start + lead, r.start + lead + said.length),
          n,
        },
      ];
    });
  }

  private async play(all: Chunk[]): Promise<void> {
    this.stop();
    if (!this.supported) {
      this.ctx.alert(this.ctx.t('read.unsupported'));
      return;
    }
    // Leave out what no installed voice can say (an English voice reading Hindi is noise), and
    // say once which language was left out.
    const langs = [...new Set(all.map((c) => c.lang))];
    const ok = new Set<string>();
    for (const l of langs) if (await this.engine.hasVoice(l)) ok.add(l);
    const chunks = all.filter((c) => ok.has(c.lang));
    const missing = langs.find((l) => !ok.has(l));
    const lang = missing ?? chunks[0]?.lang ?? 'en';
    if (missing) {
      const key = chunks.length ? 'read.skipped' : 'read.noVoice';
      this.ctx.alert(this.ctx.t(key, { lang: languageName(missing, this.ctx) }));
    }
    if (!chunks.length) return;
    const token = ++this.token;
    this.chunks = chunks;
    this.at = 0;
    this.setState('playing');
    try {
      while (this.at < chunks.length) {
        if (this.state === 'paused') {
          await new Promise<void>((go) => (this.wake = go));
          if (token !== this.token) return;
          continue; // a skip while paused may have gone past the end
        }
        const c = chunks[this.at]!;
        const next = chunks[this.at + 1];
        // Read every time, so a new speed takes effect from the next thing said.
        const rate = this.ctx.settings().ttsRate;
        if (next) this.engine.prefetch?.(next.text, next.lang, rate);
        this.highlight(c.range);
        this.moved = false;
        await this.engine.speak(c.text, c.lang, rate).catch((err) => {
          if (!this.moved) throw err; // cut short on purpose (a download stopped by a skip) is no error
        });
        if (token !== this.token) return;
        if (!this.moved) this.at++;
      }
    } catch (err) {
      if (token === this.token) {
        const msg = (err as Error).message === 'no-voice' ? 'read.noVoice' : 'read.error';
        this.ctx.alert(this.ctx.t(msg, { lang: languageName(lang, this.ctx) }));
      }
    } finally {
      if (token === this.token) {
        this.clearHighlight();
        this.setState('idle');
      }
    }
  }

  private highlight(range: Range | null): void {
    const w = this.ctx.win as unknown as {
      CSS?: { highlights?: Map<string, unknown> };
      Highlight?: new (...r: Range[]) => unknown;
    };
    if (!range || !w.CSS?.highlights || !w.Highlight) return;
    w.CSS.highlights.set(HIGHLIGHT, new w.Highlight(range));
    const rect = range.getBoundingClientRect?.();
    // Clear of a sticky header at the top and of the player at the bottom.
    if (rect && (rect.top < 80 || rect.bottom > this.ctx.win.innerHeight - 130)) {
      range.startContainer.parentElement?.scrollIntoView({ block: 'center', behavior: 'auto' });
    }
  }

  private clearHighlight(): void {
    (
      this.ctx.win as unknown as { CSS?: { highlights?: Map<string, unknown> } }
    ).CSS?.highlights?.delete(HIGHLIGHT);
  }

  private setState(s: SpeakerState): void {
    if (this.state === s) return;
    this.state = s;
    this.listeners.forEach((fn) => fn(s));
  }
}

/** What the page says the language is. The letters have the last word (see langForScript). */
function langOf(el: Element | null, ctx: HostContext): string {
  return (
    el?.closest('[lang]')?.getAttribute('lang') ||
    ctx.doc.documentElement.lang ||
    ctx.lang() ||
    'en'
  );
}

/** "Hindi", not "Hindi (India)": the region is our choice of voice, nothing people need to know. */
function languageName(lang: string, ctx: HostContext): string {
  const code = lang.split('-')[0]!;
  if (code === 'sat') return ctx.t('lang.sat'); // the one Chrome has no name for
  try {
    return new Intl.DisplayNames([ctx.lang()], { type: 'language' }).of(code) ?? code;
  } catch {
    return code;
  }
}

const speakers = new WeakMap<HostContext, Speaker>();

export function getSpeaker(ctx: HostContext): Speaker {
  let s = speakers.get(ctx);
  if (!s) speakers.set(ctx, (s = new Speaker(ctx)));
  return s;
}
