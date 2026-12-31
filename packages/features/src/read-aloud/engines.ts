export interface TtsEngine {
  /** Resolves when the chunk finishes (or is cancelled). Rejects only on a real failure. */
  speak(text: string, lang: string, rate: number): Promise<void>;
  cancel(): void;
  /** Whether a voice for this language exists. Browser engine checks installed voices. */
  hasVoice(lang: string): Promise<boolean>;
  prefetch?(text: string, lang: string, rate: number): void;
}

const norm = (l: string) => l.toLowerCase().replace('_', '-');
const primary = (l: string) => norm(l).split('-')[0]!;

/**
 * How well a voice suits a language; -Infinity if it can't speak it at all. The first matching
 * voice is often the worst one (on Windows, "Microsoft David", a US voice from 2012, for any
 * English): an Indian voice for Indian English and natural or neural voices win.
 */
export function scoreVoice(
  v: Pick<SpeechSynthesisVoice, 'name' | 'lang' | 'localService' | 'default'>,
  lang: string,
  localOnly = false,
): number {
  if (primary(v.lang) !== primary(lang)) return -Infinity;
  let s = 0;
  if (norm(v.lang) === norm(lang)) s += 4; // en-IN for en-IN
  if (/natural|neural|enhanced|premium|online/i.test(v.name)) s += 3;
  else if (/google/i.test(v.name)) s += 2;
  if (v.default) s += 0.5;
  if (!v.localService && localOnly) s -= 10; // still used when it's the only voice for the language
  return s;
}

/**
 * Web Speech API engine: free, offline where the OS has voices, and private (text stays on the
 * device on most platforms). Never used to read Hindi with an English voice: if no voice
 * matches, hasVoice() says so and the speaker tells the user instead.
 */
export class BrowserTts implements TtsEngine {
  private synth: SpeechSynthesis | null;
  private finish: (() => void) | null = null;

  /** `localOnly`: prefer voices that run on the device, so page text isn't sent to a voice service. */
  constructor(
    private win: Window & typeof globalThis,
    private localOnly = false,
  ) {
    this.synth = 'speechSynthesis' in win ? win.speechSynthesis : null;
  }

  get supported(): boolean {
    return Boolean(this.synth && 'SpeechSynthesisUtterance' in this.win);
  }

  private async voices(): Promise<SpeechSynthesisVoice[]> {
    if (!this.synth) return [];
    const now = this.synth.getVoices();
    if (now.length) return now;
    // Chrome loads voices asynchronously.
    return new Promise((resolve) => {
      const done = () => resolve(this.synth!.getVoices());
      this.synth!.addEventListener('voiceschanged', done, { once: true });
      setTimeout(done, 1500);
    });
  }

  private async voiceFor(lang: string): Promise<SpeechSynthesisVoice | null> {
    const list = await this.voices();
    let best: SpeechSynthesisVoice | null = null;
    let bestScore = -Infinity;
    for (const v of list) {
      const s = scoreVoice(v, lang, this.localOnly);
      if (s > bestScore) [best, bestScore] = [v, s];
    }
    return best;
  }

  async hasVoice(lang: string): Promise<boolean> {
    return Boolean(await this.voiceFor(lang));
  }

  async speak(text: string, lang: string, rate: number): Promise<void> {
    if (!this.synth) throw new Error('unsupported');
    const voice = await this.voiceFor(lang);
    if (!voice) throw new Error('no-voice');
    return new Promise((resolve, reject) => {
      const u = new this.win.SpeechSynthesisUtterance(text);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = rate;
      this.finish = resolve;
      u.onend = () => resolve();
      u.onerror = (e) =>
        e.error === 'interrupted' || e.error === 'canceled'
          ? resolve()
          : reject(new Error(e.error));
      this.synth!.speak(u);
    });
  }

  cancel(): void {
    this.synth?.cancel();
    this.finish?.();
    this.finish = null;
  }
}

/**
 * Cloud engine. Calls the SITE OWNER'S proxy (packages/tts-proxy), which holds the Google or
 * Azure key; no key ever reaches the browser. Audio is cached per sentence for the visit.
 * Requires CSP `connect-src` for the proxy and `media-src blob:`.
 */
export class CloudTts implements TtsEngine {
  private audio: HTMLAudioElement;
  private cache = new Map<string, Promise<string>>();
  private finish: (() => void) | null = null;
  private controller: AbortController | null = null;
  private static MAX_CACHE = 40;

  constructor(
    private endpoint: string,
    private win: Window & typeof globalThis,
  ) {
    this.audio = new win.Audio();
  }

  async hasVoice(): Promise<boolean> {
    return true; // the proxy answers 422 for unsupported languages; handled as an error
  }

  private key(text: string, lang: string, rate: number) {
    return `${lang}|${rate}|${text}`;
  }

  private fetchAudio(text: string, lang: string, rate: number): Promise<string> {
    const k = this.key(text, lang, rate);
    const hit = this.cache.get(k);
    if (hit) return hit;
    this.controller ??= new AbortController();
    const p = this.win
      .fetch(this.endpoint, {
        method: 'POST',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, lang, rate }),
        signal: this.controller.signal,
      })
      .then((res) => {
        if (!res.ok) throw new Error(`tts ${res.status}`);
        return res.blob();
      })
      .then((blob) => this.win.URL.createObjectURL(blob));
    p.catch(() => this.cache.delete(k));
    this.cache.set(k, p);
    if (this.cache.size > CloudTts.MAX_CACHE) {
      const [oldest] = this.cache.entries().next().value as [string, Promise<string>];
      this.cache
        .get(oldest)
        ?.then((u) => this.win.URL.revokeObjectURL(u))
        .catch(() => undefined);
      this.cache.delete(oldest);
    }
    return p;
  }

  prefetch(text: string, lang: string, rate: number): void {
    void this.fetchAudio(text, lang, rate).catch(() => undefined);
  }

  async speak(text: string, lang: string, rate: number): Promise<void> {
    const url = await this.fetchAudio(text, lang, rate);
    return new Promise((resolve, reject) => {
      this.finish = resolve;
      this.audio.onended = () => resolve();
      this.audio.onerror = () => reject(new Error('playback'));
      this.audio.src = url;
      this.audio.play().catch(reject);
    });
  }

  cancel(): void {
    this.audio.pause();
    this.controller?.abort();
    this.controller = null;
    this.finish?.();
    this.finish = null;
  }
}
