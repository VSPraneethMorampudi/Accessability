import type { FeatureModule, HostContext } from '@a11yw/core';

type Action = (ctx: HostContext, arg: string) => void;

const FOCUSABLE =
  'a[href],button,input:not([type="hidden"]),select,textarea,summary,[tabindex]:not([tabindex="-1"]),[contenteditable="true"]';
const CLICKABLE =
  'a[href],button,summary,label,input:not([type="hidden"]),select,textarea,[role="button"],[role="link"],[role="tab"],[role="menuitem"],[role="checkbox"],[role="radio"],[role="switch"]';
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Visible, usable page elements (never the widget's own). */
function candidates(ctx: HostContext, sel: string): HTMLElement[] {
  return [...ctx.doc.querySelectorAll<HTMLElement>(sel)].filter((el) => {
    if (ctx.isWidgetNode(el) || (el as HTMLButtonElement).disabled) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
}

/** The name people see or hear: aria-label, the text or label, a picture's description, a hint or a title. */
function nameOf(el: HTMLElement): string {
  return norm(
    el.getAttribute('aria-label') ||
      ((el as HTMLInputElement).labels?.[0] ?? el).textContent?.trim() ||
      el.querySelector('img')?.alt ||
      (el as HTMLInputElement).placeholder ||
      (el as HTMLInputElement).value ||
      el.title ||
      '',
  );
}

/** "click Apply now": an exact name match wins, then the shortest name that contains the words. */
function clickByName(ctx: HostContext, name: string): void {
  const want = norm(name);
  if (!want) return;
  const list = candidates(ctx, CLICKABLE).map((el) => [el, nameOf(el)] as const);
  const hit =
    list.find(([, n]) => n === want) ??
    list.filter(([, n]) => n.includes(want)).sort((a, b) => a[1].length - b[1].length)[0];
  if (!hit) {
    ctx.alert(ctx.t('voice.notFound', { name }));
    return;
  }
  hit[0].focus();
  hit[0].click();
}

/** "open menu": the page's own collapsed menu button (aria-expanded="false"). */
function openPageMenu(ctx: HostContext): void {
  const btns = candidates(ctx, '[aria-expanded="false"]');
  const menu =
    btns.find((b) => /menu|मेनू|navigation|nav/.test(nameOf(b))) ??
    btns.find((b) => b.closest('header,nav,[role="banner"]'));
  if (menu) menu.click();
  else ctx.alert(ctx.t('voice.notFound', { name: 'menu' }));
}

type Field = HTMLInputElement | HTMLTextAreaElement;
const isField = (el: Element | null): el is Field =>
  el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;

/** As typing does it: past the value setter that React puts on a field to notice its own changes. */
function write(el: Field, value: string): void {
  const proto = el instanceof HTMLInputElement ? HTMLInputElement : HTMLTextAreaElement;
  Object.getOwnPropertyDescriptor(proto.prototype, 'value')!.set!.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

/** "type hello": dictation into the focused text field, at the cursor. */
function typeText(ctx: HostContext, text: string): void {
  const el = ctx.doc.activeElement;
  if (isField(el)) {
    // Fields for an email address or a number don't say where the cursor is.
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? start;
    const before = el.value.slice(0, start);
    const insert = (before && !/\s$/.test(before) ? ' ' : '') + text;
    const known = el.selectionStart !== null;
    write(el, before + insert + el.value.slice(end));
    if (known) el.setSelectionRange(start + insert.length, start + insert.length);
  } else if (el instanceof HTMLElement && el.isContentEditable) {
    el.append(` ${text}`);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  } else {
    ctx.alert(ctx.t('voice.noField'));
  }
}

function clearField(ctx: HostContext): void {
  const el = ctx.doc.activeElement;
  if (isField(el)) write(el, '');
}

/** "next" / "previous": move keyboard focus, like Tab and Shift+Tab. */
function moveFocus(ctx: HostContext, step: 1 | -1): void {
  const list = candidates(ctx, FOCUSABLE);
  const i = list.indexOf(ctx.doc.activeElement as HTMLElement);
  const next = list[(i + step + list.length) % list.length] ?? list[0];
  next?.focus();
}

/** Fixed phrases. Longest first, so "scroll down" wins over "down". English and Hindi. */
const COMMANDS: [string[], Action][] = [
  [
    ['scroll down', 'page down', 'नीचे जाओ', 'नीचे करो', 'नीचे'],
    (c) => c.win.scrollBy({ top: c.win.innerHeight * 0.8 }),
  ],
  [
    ['scroll up', 'page up', 'ऊपर जाओ', 'ऊपर करो', 'ऊपर'],
    (c) => c.win.scrollBy({ top: -c.win.innerHeight * 0.8 }),
  ],
  [['go to top', 'top of page', 'सबसे ऊपर'], (c) => c.win.scrollTo({ top: 0 })],
  [
    ['go to bottom', 'bottom of page', 'सबसे नीचे'],
    (c) => c.win.scrollTo({ top: c.doc.documentElement.scrollHeight }),
  ],
  [['go back', 'पीछे जाओ', 'वापस जाओ'], (c) => c.win.history.back()],
  [['next', 'आगे'], (c) => moveFocus(c, 1)],
  [['previous', 'पिछला'], (c) => moveFocus(c, -1)],
  [['clear field', 'clear', 'मिटाओ'], (c) => clearField(c)],
  [['read page', 'read this page', 'पेज पढ़ो', 'पढ़ो'], (c) => c.actions.readPage()],
  [['stop reading', 'stop', 'रुको', 'बंद करो पढ़ना'], (c) => c.actions.stopReading()],
  [['open menu', 'show menu', 'मेनू खोलो'], (c) => openPageMenu(c)],
  [
    ['open accessibility', 'accessibility options', 'सुलभता विकल्प', 'विकल्प खोलो'],
    (c) => c.actions.open(),
  ],
  [['close menu', 'close', 'मेनू बंद करो', 'बंद करो'], (c) => c.actions.close()],
];
const SORTED = COMMANDS.flatMap(([phrases, action]) =>
  phrases.map((p) => [p, action] as const),
).sort((a, b) => b[0].length - a[0].length);
/** Commands that take words after them: "click Apply now", "type my name". */
const PREFIXED: [RegExp, Action][] = [
  [/^(?:click|press|tap|select|open link)\s+(.+)$/i, (c, a) => clickByName(c, a)],
  [/^(.+?)\s+(?:क्लिक करो|क्लिक करें|दबाओ|दबाएँ)$/i, (c, a) => clickByName(c, a)],
  [/^(?:type|write|dictate)\s+(.+)$/i, (c, a) => typeText(c, a)],
  [/^(?:लिखो|लिखें)\s+(.+)$/i, (c, a) => typeText(c, a)],
  [/^(.+?)\s+(?:लिखो|लिखें)$/i, (c, a) => typeText(c, a)],
];

/** Finds the command for a heard phrase. Exported for tests. */
export function parseCommand(phrase: string): { action: Action; arg: string } | null {
  const raw = phrase.trim();
  const p = raw.toLowerCase();
  for (const [re, action] of PREFIXED) {
    const m = re.exec(raw);
    if (m) return { action, arg: m[1]!.trim() };
  }
  const hit = SORTED.find(([w]) => p === w || p.includes(w));
  return hit ? { action: hit[1], arg: '' } : null;
}

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  abort(): void;
  onresult:
    | ((e: {
        results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
        resultIndex: number;
      }) => void)
    | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
}

const active = new WeakMap<HostContext, { rec: Recognition; on: boolean }>();

/**
 * EXPERIMENTAL, opt-in twice (site owner enables the feature, user turns it on).
 * Uses the browser's speech recognition. In Chrome that sends audio to Google's servers, which is
 * a third-party data flow: that is why it's off by default and always off in the gov preset.
 */
export const voiceCommands: FeatureModule<boolean> = {
  id: 'voiceCommands',
  group: 'navigation',
  levels: [false, true],
  apply(_v, ctx) {
    if (active.has(ctx)) return;
    const w = ctx.win as unknown as {
      SpeechRecognition?: new () => Recognition;
      webkitSpeechRecognition?: new () => Recognition;
    };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      ctx.alert(ctx.t('voice.unsupported'));
      return;
    }
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = false;
    const state = { rec, on: true };
    let since = 0;
    let failed = 0;
    const listen = () => {
      since = Date.now();
      rec.lang = ctx.lang() === 'hi' ? 'hi-IN' : 'en-IN';
      rec.start();
    };
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i]!;
        if (!r.isFinal) continue;
        const phrase = (r[0]?.transcript ?? '').trim();
        const cmd = parseCommand(phrase);
        if (cmd) {
          ctx.alert(ctx.t('voice.heard', { phrase }));
          cmd.action(ctx, cmd.arg);
        }
      }
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        state.on = false;
        ctx.alert(ctx.t('voice.unsupported'));
      }
    };
    // Chrome stops listening after a silence. It goes on for as long as the visitor has it on, unless it
    // ends at once every time, for example without a connection.
    rec.onend = () => {
      if (!state.on) return;
      failed = Date.now() - since < 1000 ? failed + 1 : 0;
      if (failed < 5) return void setTimeout(() => state.on && listen(), 300);
      state.on = false;
      ctx.alert(ctx.t('voice.stopped'));
    };
    try {
      listen();
      ctx.alert(ctx.t('voice.help'));
    } catch {
      ctx.alert(ctx.t('voice.unsupported'));
    }
    active.set(ctx, state);
  },
  remove(ctx) {
    const st = active.get(ctx);
    if (!st) return;
    st.on = false;
    try {
      st.rec.abort();
    } catch {
      /* already stopped */
    }
    active.delete(ctx);
  },
};
