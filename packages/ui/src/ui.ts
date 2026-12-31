import { HOST_ID, contrastRatio, h } from '@a11yw/core';
import type { HostContext, Settings } from '@a11yw/core';
import type { Picked } from '@a11yw/features';
import { icon } from './icons';
import { button, liveRegion } from './kit';
import type { Dialog, Kit, UIOptions } from './kit';
import { createPanel } from './panel';
import { createPlayer } from './player';
import { createReader } from './reader';
import { createStructure } from './structure';
import { buildUiCss } from './styles';
import { tokens } from './tokens';

export interface UI {
  host: HTMLElement;
  overlay: HTMLElement;
  announce(msg: string): void;
  alert(msg: string): void;
  mount(ctx: HostContext): void;
  /** Opens the panel, on the given tab if there is one: main, text, colour, reading, audio, navigation. */
  open(tab?: string): void;
  close(): void;
  toggle(): void;
  isOpen(): boolean;
  /** Reads the page, or stops, with the controls on screen. Used by voice commands. */
  read(what: 'page' | 'stop'): void;
  /** Redraws every text after the language changed. */
  relabel(): void;
  destroy(): void;
}

/** The panel's colours for each page colour the visitor can choose. None: the device's light or dark. */
const SCHEME: Record<string, string> = {
  dark: 'cdark',
  light: 'clight',
  peach: 'peach',
  invert: 'dark',
};
/** Narrowest width (CSS px) the panel's text still grows for, and the width below which it drops extras. */
const NARROWEST = 312;
const NARROW = 376;
/** Below this height the header and status bar scroll with the rest instead of taking up the screen. */
const SHORT = 560;
/** Up to this width what floats over the page sits above the button instead of beside it. */
const SLIM = 860;
/** Scrolled further than this, people are reading, and the button gets smaller. */
const TOP = 40;
/** What the button is for. Named on it in everyday words, as far as the site offers it. */
const USES = ['textSize', 'contrast', 'readAloud'] as const;
/** What opens the panel besides the button. */
const OPENERS = '[data-a11yw-open],a[href="#a11yw-open"]';
/** Kept for this visit only, in sessionStorage. */
const HIDDEN = 'a11yw-hidden-visit';
const FOUND = 'a11yw-found';
/** Sites that scroll a box instead of the page send no event to the page unless it is caught on the way down. */
const SCROLLS = { capture: true, passive: true };

/**
 * The widget UI: the button on the page, the panel it opens and what floats over the page.
 * The panel is a modal dialog that follows the APG dialog pattern: focus goes to the heading on
 * open, Tab stays inside, Esc closes, and focus returns to whatever opened it. It doesn't dim the
 * page, because the page is the preview of every setting.
 */
export function createUI(o: UIOptions): UI {
  const { doc, config, store, i18n } = o;
  const win = doc.defaultView!;
  const t = (k: string, v?: Record<string, string | number>) => i18n.t(k, v);
  const forcedColors = win.matchMedia?.('(forced-colors: active)');

  const host = doc.createElement('a11yw-root');
  host.id = HOST_ID;
  const shadow = host.attachShadow({ mode: 'open' });
  adoptCss(shadow, buildUiCss(config), config.nonce);

  let ctx: HostContext | null = null;
  let opened = false;
  /** Language the panel was last drawn in. It is drawn when first opened, so pages pay nothing for it. */
  let drawn = '';
  let lastFocus: HTMLElement | null = null;
  /** The dialog opened last comes first. */
  const dialogs: (Dialog & { live: HTMLElement })[] = [];
  const top = () => dialogs.find((d) => d.dlg.open);

  const overlay = h('div', { class: 'overlay', 'aria-hidden': 'true', part: 'overlay' });
  const live = liveRegion();
  const dot = h('span', { class: 'dot', 'aria-hidden': 'true', hidden: true });
  const label = h('span', { class: 'trigger-label', part: 'trigger-label' });
  const uses = h('span', { class: 'trigger-uses', part: 'trigger-uses' });
  // The panel's font is fetched when someone is about to open it, never for people who don't.
  const warm = () => void doc.fonts?.load?.('16px "A11yW Atkinson"').catch(() => undefined);
  const trigger = h(
    'button',
    {
      type: 'button',
      class: 'trigger',
      part: 'trigger',
      'aria-haspopup': 'dialog',
      'aria-expanded': 'false',
      'aria-controls': 'a11yw-panel',
      onclick: () => toggle(),
      onpointerenter: warm,
      onfocus: warm,
    },
    icon('person'),
    label,
    ' ', // or the two are one word for what reads the text
    uses,
    dot,
  );
  const dock = h('div', { class: 'dock' });
  const root = h('div', { class: 'root', part: 'root' }, overlay, trigger, dock, live);
  shadow.append(root);

  const kit: Kit = {
    ...o,
    t,
    page: () => ctx,
    announce,
    dialog(name, titleId) {
      const region = liveRegion();
      const sheet = h('div', { class: 'sheet' });
      const dlg = h(
        'dialog',
        { class: name, part: name, 'aria-labelledby': titleId },
        sheet,
        region,
      );
      root.append(dlg);
      dialogs.unshift({ dlg, sheet, live: region });
      return { dlg, sheet };
    },
    show({ dlg, sheet }, onBack) {
      dlg.onkeydown = (e) => trapTab(e, dlg);
      dlg.oncancel = (e) => {
        e.preventDefault();
        onBack();
      };
      showModal(dlg);
      sheet.querySelector<HTMLElement>('h2')?.focus();
    },
    leave() {
      const msg = panel.sheet.querySelector('.alert-msg:not([hidden])')?.textContent;
      closeAll(false);
      if (msg) notice.show(msg, t('close')); // still worth reading: it may say what is left out
    },
  };

  const player = createPlayer(kit, () => panel.refresh());
  const panel = createPanel(kit, {
    close: () => closeAll(true),
    read(what) {
      panel.message(null);
      player.run(
        (s) =>
          what === 'page'
            ? s.readPage()
            : what === 'selection'
              ? s.readSelection(picked)
              : s.stop(),
        what !== 'stop',
      );
    },
    reading: () => player.busy(),
    openReader: (opener) => void reader.open(opener),
    openStructure: (opener) => void structure.open(opener),
    hideButton,
  });
  const structure = createStructure(kit);
  const reader = createReader(kit, player, dock);

  // --- announcements and messages -----------------------------------------------------------------
  let announceTimer = 0;
  function announce(msg: string): void {
    const region = top()?.live ?? live;
    region.textContent = '';
    clearTimeout(announceTimer);
    announceTimer = setTimeout(() => (region.textContent = msg), 80) as unknown as number;
  }

  /** A message on the page with a button or two. It stays while pointed at or focused (WCAG 2.2.1). */
  function toast(part: string, ms: number, ...actions: (() => void)[]) {
    let timer = 0;
    const text = h('span');
    const btns = actions.map((action) =>
      button('btn', '', ' ', () => {
        hide();
        trigger.focus();
        action();
      }),
    );
    const el = h('div', { class: 'toast', part, hidden: true }, text, ...btns);
    const hide = () => {
      clearTimeout(timer);
      el.hidden = true;
    };
    const later = () => {
      timer = setTimeout(
        () => (el.matches(':hover') || el.contains(shadow.activeElement) ? later() : hide()),
        ms,
      ) as unknown as number;
    };
    dock.append(el);
    return {
      btn: btns[0]!,
      hide,
      /** Buttons without a name are left out. */
      show(msg: string, ...names: string[]) {
        text.textContent = msg;
        btns.forEach((btn, i) => {
          btn.hidden = !names[i];
          btn.lastChild!.textContent = names[i] ?? '';
        });
        el.hidden = false;
        clearTimeout(timer);
        later();
      },
    };
  }
  // Long enough to read twice.
  const notice = toast('alert', 15000, () => undefined);
  const undoHide = toast(
    'undo',
    12000,
    () => {
      hideButton(false);
      trigger.focus();
      announce(t('showDone'));
    },
    () => hideButton('always'),
  );
  dock.append(player.el);

  /** Shown on screen and announced: in the panel when that is what people look at, else on the page. */
  function alertUser(msg: string): void {
    announce(msg);
    if (top()?.dlg === panel.dlg) panel.message(msg);
    else notice.show(msg, t('close'));
  }

  // --- what is selected on the page ------------------------------------------------------------
  // The panel changes nothing on the page, also not the selection. But a press on a button ends it, and
  // so does a modal dialog. So it is kept from the start of the press, to read it and to give it back.
  let picked: Picked | null = null;
  function selected(): Picked | null {
    const sel = win.getSelection?.();
    const text = sel?.rangeCount ? sel.toString() : '';
    return text.trim() ? { text, range: sel!.getRangeAt(0).cloneRange() } : null;
  }
  const keep = () => {
    if (!opened) picked = selected();
  };
  /** The press is over and opened nothing. */
  const forget = () => void setTimeout(() => opened || (picked = null));

  // --- open / close ---------------------------------------------------------------------------
  function activeElement(): HTMLElement | null {
    let a: Element | null = doc.activeElement;
    while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
    return a as HTMLElement | null;
  }

  function open(tab?: string, opener = activeElement()): void {
    if (opened) return void (tab && panel.select(tab));
    opened = true;
    lastFocus = opener;
    picked = selected() ?? picked;
    found = visit(FOUND, true);
    o.followPage();
    sampleSite();
    draw();
    if (tab) panel.select(tab);
    panel.message(null);
    refresh();
    kit.show(panel, () => void (panel.back() || closeAll(true)));
    // The panel covers the button. Hidden, it isn't reported as an overlap by accessibility checkers.
    root.setAttribute('data-open', '');
    trigger.setAttribute('aria-expanded', 'true');
    o.onOpenChange(true);
  }

  function closeAll(restoreFocus: boolean): void {
    if (!opened) return;
    opened = false;
    dialogs.forEach(({ dlg }) => dlg.open && dlg.close());
    panel.back();
    root.append(dock);
    root.removeAttribute('data-open');
    trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus) {
      // Back to what opened it. The page may have been scrolled meanwhile and stays where it is.
      lastFocus?.focus({ preventScroll: true });
      if (activeElement() !== lastFocus || lastFocus === doc.body) trigger.focus();
    }
    if (picked && !selected()) {
      const sel = win.getSelection();
      sel?.removeAllRanges(); // an empty one would stay in the way
      sel?.addRange(picked.range);
    }
    picked = null;
    o.onOpenChange(false);
  }

  function draw(): void {
    if (drawn === i18n.lang) return;
    drawn = i18n.lang;
    panel.render();
  }

  const toggle = () => (opened ? closeAll(true) : open());

  // A press on the page next to the panel closes it. Dragging out of the panel doesn't.
  let pressed = false;
  panel.dlg.addEventListener('pointerdown', (e) => (pressed = e.target === panel.dlg));
  panel.dlg.addEventListener('click', (e) => pressed && e.target === panel.dlg && closeAll(true));
  // The browser can close a dialog without asking (Android's back gesture, twice).
  panel.dlg.addEventListener('close', () => opened && !panel.dlg.open && closeAll(true));

  function trapTab(e: KeyboardEvent, dlg: HTMLElement): void {
    if (e.key !== 'Tab') return;
    const items = [...dlg.querySelectorAll<HTMLElement>('button,a[href],select,input')].filter(
      (el) =>
        !el.closest('[hidden]') &&
        !el.matches(':disabled,[tabindex="-1"]') &&
        !(el instanceof HTMLInputElement && el.type === 'radio' && !el.checked),
    );
    if (!items.length) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    const active = shadow.activeElement;
    if (e.shiftKey && (active === first || !items.includes(active as HTMLElement))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  // --- following the visitor's settings ---------------------------------------------------------
  function refresh(): void {
    const s = store.get();
    const scheme = SCHEME[s.contrast];
    if (scheme) root.dataset.scheme = scheme;
    else delete root.dataset.scheme;
    root.dataset.font = s.font;
    root.dataset.side = s.side ?? config.position.side;
    root.toggleAttribute('data-still', s.pauseAnimation);
    root.toggleAttribute('data-bold', s.boldText);
    fit();
    panel.refresh();

    const n = panel.changed();
    dot.hidden = !n;
    dot.dataset.n = String(n);
    // The same name at all times: what can be seen on the button is always a part of it (WCAG 2.5.3).
    trigger.setAttribute(
      'aria-label',
      [t('trigger'), uses.textContent!.trim()].filter(Boolean).join(': ') +
        (n ? `, ${t(n === 1 ? 'statusOne' : 'statusMany', { n })}` : ''),
    );
    trigger.hidden = s.hidden === 'always' ? !settled || Boolean(wayBack()) : s.hidden;
    explain();
    if (s.readAloud && ctx && o.readAloudEnabled) player.watch();
  }

  /**
   * "Accessibility" says little to many of the people it is for. So the button also says what it does,
   * until they scroll down to read, have opened the panel, or have a setting on.
   */
  function explain(e?: Event): void {
    const el = e && e.target !== doc ? (e.target as Element) : doc.scrollingElement;
    // Some sites scroll a box instead of the page. A list or a carousel says nothing.
    if (el && el.clientHeight > win.innerHeight / 2) scrolled = el.scrollTop > TOP;
    root.toggleAttribute('data-explain', !scrolled && !found && dot.hidden);
  }

  /**
   * How much smaller than normal the page is shown. Phones shrink pages that were made only for
   * desktops, often to less than half. The widget is enlarged by as much, or nobody could read or hit it.
   */
  function shrunk(): number {
    const { width = 0, height = 0 } = win.screen ?? {};
    // iPhones report the same width whichever way they are held.
    const real =
      win.innerWidth < win.innerHeight ? Math.min(width, height) : Math.max(width, height);
    const by = win.innerWidth / real;
    return real > 0 && real < 700 && by > 1.2 ? by : 1;
  }

  /** The panel's own text grows with the text size setting, as far as the screen has room for it. */
  function fit(): void {
    const far = shrunk();
    const width = win.innerWidth / far;
    const z = Math.max(1, Math.min(1 + (store.get().textSize - 100) / 200, width / NARROWEST));
    root.style.setProperty('--far', far.toFixed(3));
    root.style.setProperty('--z', z.toFixed(3));
    root.toggleAttribute('data-phone', width <= tokens.size.mobileBreakpoint);
    root.toggleAttribute('data-slim', width <= SLIM);
    root.toggleAttribute('data-narrow', width / z < NARROW);
    root.toggleAttribute('data-short', win.innerHeight / far / z < SHORT);
  }

  /** While a phone is being turned, some browsers still report the old screen. So we measure twice. */
  let turning: ReturnType<typeof setTimeout> | undefined;
  function refit(): void {
    fit();
    clearTimeout(turning);
    turning = setTimeout(fit, 300);
  }

  /** The "Normal" page colour shows the site's real colours. They can only be read while in use. */
  function sampleSite(): void {
    if (store.get().contrast !== 'off') return;
    const style = (el: Element) => win.getComputedStyle(el);
    const hex = (rgb: string) =>
      `#${(rgb.match(/\d+/g) ?? [])
        .slice(0, 3)
        .map((n) => (+n).toString(16).padStart(2, '0'))
        .join('')}`;
    const painted = [doc.body, doc.documentElement]
      .map((el) => style(el).backgroundColor)
      .find((c) => c && !/^transparent$|, 0\)$/.test(c));
    const bg = painted ?? 'rgb(255, 255, 255)';
    const text = style(doc.body).color;
    // A link that can be read on that background: the first ones are often white on a dark banner.
    const links = [...doc.querySelectorAll('a[href]')].slice(0, 40).map((a) => style(a).color);
    const link = links.find((c) => c !== text && contrastRatio(hex(c), hex(bg)) >= 3) ?? text;
    root.style.setProperty('--site-bg', bg);
    root.style.setProperty('--site-text', text);
    root.style.setProperty('--site-link', link);
  }

  function relabel(): void {
    for (const el of [trigger, dock, ...dialogs.map((d) => d.dlg)]) {
      el.setAttribute('lang', i18n.lang);
      el.setAttribute('dir', i18n.dir);
    }
    label.textContent = t('trigger');
    // Each in one piece. Lines break between them, on phones after every one.
    uses.replaceChildren(
      ...USES.filter((k) => config.features[k]).flatMap((k, i, all) => [
        h('span', {}, t(`use.${k}`) + (all[i + 1] ? ',' : '')),
        ' ',
      ]),
    );
    player.relabel();
    drawn = '';
    if (opened) draw();
    refresh();
  }

  // --- WCAG 2.4.11 Focus Not Obscured --------------------------------------------------------
  // The button and the player float over the page. If one of them completely covers the element
  // that just got keyboard focus, scroll that element clear of it.
  function unobscureFocus(e: FocusEvent): void {
    const target = e.target;
    if (!(target instanceof Element) || target === host || host.contains(target)) return;
    const r = target.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return;
    const covers = (el: Element) => {
      if ((el as HTMLElement).hidden) return false;
      const c = el.getBoundingClientRect();
      return r.left >= c.left && r.right <= c.right && r.top >= c.top && r.bottom <= c.bottom;
    };
    if ([trigger, ...dock.children].some(covers))
      target.scrollIntoView({ block: 'center', inline: 'nearest' });
  }

  // --- hiding the button, and links that open the panel -------------------------------------------
  /** Remembers something for this visit, or forgets it, and says whether it is known. */
  function visit(key: string, on?: boolean): boolean {
    try {
      if (on) win.sessionStorage.setItem(key, '1');
      else if (on === false) win.sessionStorage.removeItem(key);
      return win.sessionStorage.getItem(key) === '1';
    } catch {
      return Boolean(on);
    }
  }

  /** How to open the panel here without the button, or '' if this page and device have no other way. */
  function wayBack(): string {
    const link = doc.querySelector(OPENERS);
    const name = link && (link.getAttribute('aria-label') ?? link.textContent!).trim();
    if (name) return t('openLink', { name });
    const shortcut = config.shortcutSpec?.label;
    // Only where the main way to point is a mouse or a trackpad is there a keyboard for sure.
    return shortcut && win.matchMedia?.('(pointer: fine)').matches
      ? t('openKey', { shortcut })
      : '';
  }

  /**
   * Hiding is for this visit and can be undone at once. For good is a second step, offered only where
   * something else opens the panel: a button nobody can bring back strands the people who need it.
   */
  function hideButton(hide: Settings['hidden']): void {
    visit(HIDDEN, hide === true);
    store.set({ hidden: hide }, 'user');
    if (!hide) return;
    closeAll(false);
    const back = wayBack();
    const msg = `${t(hide === true ? 'hideDone' : 'hideAlways')} ${back}`;
    undoHide.show(msg, t('undo'), hide === true && back ? t('hide.always') : '');
    undoHide.btn.focus();
    announce(msg);
  }

  /** Any element with data-a11yw-open="colour" opens the panel on that tab. Works on every device. */
  function onOpenLink(e: MouseEvent): void {
    const el = (e.target as Element | null)?.closest?.(OPENERS);
    if (!el) return;
    e.preventDefault();
    open(el.getAttribute('data-a11yw-open') || undefined, el as HTMLElement);
  }

  // A button hidden for an earlier visit comes back. Only this tab's visit keeps it hidden.
  if (store.get().hidden === true && !visit(HIDDEN)) store.set({ hidden: false }, 'user');
  let scrolled = false;
  let found = visit(FOUND);
  // Hidden for good, it still shows on a page without another way in, once that page had time to add one.
  let settled = false;
  let settling = 0;
  if (store.get().hidden)
    settling = setTimeout(() => {
      settled = true;
      refresh();
    }, 3000) as unknown as number;

  const unsubStore = store.on(refresh);
  forcedColors?.addEventListener?.('change', relabel);
  relabel();

  return {
    host,
    overlay,
    announce,
    alert: alertUser,
    mount(c) {
      ctx = c;
      (doc.body ?? doc.documentElement).appendChild(host);
      doc.addEventListener('focusin', unobscureFocus);
      doc.addEventListener('click', onOpenLink);
      doc.addEventListener('pointerdown', keep, true);
      doc.addEventListener('click', forget);
      doc.addEventListener('scroll', explain, SCROLLS);
      win.addEventListener('resize', refit);
      refresh();
    },
    open: (tab) => open(tab),
    close: () => closeAll(true),
    toggle,
    isOpen: () => opened,
    read: (what) => player.run((s) => (what === 'page' ? s.readPage() : s.stop())),
    relabel,
    destroy() {
      clearTimeout(settling);
      clearTimeout(turning);
      unsubStore();
      player.destroy();
      notice.hide();
      undoHide.hide();
      doc.removeEventListener('focusin', unobscureFocus);
      doc.removeEventListener('click', onOpenLink);
      doc.removeEventListener('pointerdown', keep, true);
      doc.removeEventListener('click', forget);
      doc.removeEventListener('scroll', explain, SCROLLS);
      win.removeEventListener('resize', refit);
      forcedColors?.removeEventListener?.('change', relabel);
      closeAll(false);
      host.remove();
    },
  };
}

function showModal(dlg: HTMLDialogElement): void {
  if (typeof dlg.showModal === 'function') {
    try {
      dlg.showModal();
      return;
    } catch {
      /* fall through */
    }
  }
  dlg.setAttribute('open', '');
}

function adoptCss(shadow: ShadowRoot, css: string, nonce?: string): void {
  if (
    'adoptedStyleSheets' in shadow &&
    typeof CSSStyleSheet !== 'undefined' &&
    'replaceSync' in CSSStyleSheet.prototype
  ) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    shadow.adoptedStyleSheets = [sheet];
    return;
  }
  const style = document.createElement('style');
  if (nonce) style.nonce = nonce;
  style.textContent = css;
  shadow.appendChild(style);
}
