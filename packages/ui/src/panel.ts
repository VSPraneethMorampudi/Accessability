import {
  DEFAULT_SETTINGS,
  PROFILES,
  clear,
  getProfile,
  h,
  languageSwitch,
  profilePatch,
} from '@a11yw/core';
import type { ProfileId, SettingKey, Settings } from '@a11yw/core';
import type { ControlMeta, Group } from '@a11yw/features';
import { icon, optionArt } from './icons';
import { button, iconButton } from './kit';
import type { Dialog, Kit } from './kit';

export interface PanelActions {
  close(): void;
  read(what: 'page' | 'selection' | 'stop'): void;
  reading(): boolean;
  openReader(opener: HTMLElement): void;
  openStructure(opener: HTMLElement): void;
  hideButton(hide: Settings['hidden']): void;
}

export interface Panel extends Dialog {
  render(): void;
  refresh(): void;
  /** Shows a tab. Unknown names, and tabs this site has switched off, change nothing. */
  select(tab: string): void;
  /** Escape: leaves the search first. Returns false when there is nothing to leave but the panel. */
  back(): boolean;
  /** Shows a problem above the status bar, where it is in view on every tab. null takes it away. */
  message(msg: string | null): void;
  /** How many settings differ from the site's own. */
  changed(): number;
}

type Tab = 'main' | Group;

/** A setting or a row of buttons, and what the search looks for in it. */
interface Entry {
  el: HTMLElement;
  text: string;
  /** Follow-up settings only show when they apply. */
  when?: () => boolean;
  /** What the search finds one by one in here, such as each of the ready-made sets. */
  parts?: Entry[];
}

interface Pane {
  id: Tab;
  tab: HTMLButtonElement;
  el: HTMLElement;
  head: HTMLElement;
  entries: Entry[];
}

/**
 * The settings panel: tabs, one of them with the settings most people come for, a search across all
 * of them, and a status bar that always says how many settings are on and offers the way back.
 * Every control is a native element, so it works with every screen reader and with voice control by
 * its visible name.
 */
export function createPanel(kit: Kit, act: PanelActions): Panel {
  const { config, store, i18n, t, announce } = kit;
  const media = (q: string) => Boolean(kit.doc.defaultView?.matchMedia?.(q).matches);
  const d = kit.dialog('panel', 'a11yw-title');
  d.dlg.id = 'a11yw-panel';

  let refreshers: (() => void)[] = [];
  let panes: Pane[] = [];
  /** Kept while the page is open, so reopening the panel leads back to where the visitor was. */
  let current: Tab = 'main';
  let searching = false;
  let query = '';
  let tabs: HTMLElement;
  let search: HTMLElement;
  let input: HTMLInputElement;
  let body: HTMLElement;
  let empty: HTMLElement;
  let msgEl: HTMLElement;

  const set = (patch: Partial<Settings>) => store.set(patch, 'user');

  function changed(keys?: readonly SettingKey[]): number {
    const s = store.get();
    return kit.controls.filter(
      ({ key }) =>
        (!keys || keys.includes(key)) &&
        s[key] !== DEFAULT_SETTINGS[key] &&
        !(key === 'colourStrength' && s.colourFilter === 'off'),
    ).length;
  }

  function render(): void {
    refreshers = [];
    panes = [];
    searching = false;
    query = '';
    clear(d.sheet);

    tabs = h('div', {
      class: 'tabs',
      role: 'tablist',
      'aria-label': t('tabs'),
      onkeydown: onTabKey as EventListener,
    });
    body = h('div', { class: 'body', id: 'a11yw-body' });
    addPane('main', mainEntries());
    for (const g of kit.groups) addPane(g, groupEntries(g));
    if (!panes.some((p) => p.id === current)) current = panes[0]?.id ?? 'main';

    empty = h('p', { class: 'empty', hidden: true });
    body.append(empty);
    msgEl = h('p', { class: 'alert-msg', hidden: true });

    const find = iconButton('search', t('search'), () => startSearch(), { class: 'icon-btn find' });
    d.sheet.append(
      h(
        'div',
        { class: 'head' },
        h('h2', { id: 'a11yw-title', tabindex: '-1' }, t('title')),
        find,
        language(),
        iconButton('close', t('close'), () => act.close()),
      ),
      renderSearch(),
      tabs,
      body,
      msgEl,
      renderStatus(),
    );
    refresh();
  }

  function refresh(): void {
    if (!panes.length) return; // not drawn yet
    refreshers.forEach((fn) => fn());
    layout();
  }

  // --- tabs -------------------------------------------------------------------------------------
  function addPane(id: Tab, entries: Entry[]): void {
    if (!entries.length) return;
    const n = h('span', { class: 'n', 'aria-hidden': 'true', hidden: true });
    const said = h('span', { class: 'sr-only' });
    const tab = h(
      'button',
      {
        type: 'button',
        class: 'tab',
        role: 'tab',
        id: `a11yw-t-${id}`,
        'aria-controls': `a11yw-g-${id}`,
        onclick: () => select(id),
      },
      icon(id),
      h('span', {}, t(`group.${id}`)),
      n,
      said,
    );
    const head = h('h3', {}, t(`group.${id}`));
    const el = h(
      'section',
      { class: 'pane', id: `a11yw-g-${id}`, 'aria-labelledby': tab.id },
      head,
      ...entries.map((e) => e.el),
    );
    if (id !== 'main') {
      const keys = kit.controls.filter((c) => c.group === id).map((c) => c.key);
      refreshers.push(() => {
        const count = changed(keys);
        n.hidden = !count;
        n.textContent = String(count);
        said.textContent = count ? `, ${t('groupOn', { n: count })}` : '';
        tab.classList.toggle('on', count > 0);
      });
    }
    panes.push({ id, tab, el, head, entries });
    tabs.append(tab);
    body.append(el);
  }

  function select(id: string): void {
    if (!panes.some((p) => p.id === id)) return;
    current = id as Tab;
    message(null);
    layout();
    body.scrollTop = 0;
  }

  /** Arrow keys, Home and End move between tabs (APG tabs pattern). */
  function onTabKey(e: KeyboardEvent): void {
    const last = panes.length - 1;
    const at = panes.findIndex((p) => p.id === current);
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    const forward = i18n.dir === 'rtl' ? -step : step;
    const to =
      e.key === 'Home' ? 0 : e.key === 'End' ? last : (at + forward + panes.length) % panes.length;
    if (to === at || !panes[to]) return;
    e.preventDefault();
    select(panes[to].id);
    panes[to].tab.focus();
  }

  /** Decides what is in view: one tab, or every match while searching. Returns the number of matches. */
  function layout(): number {
    const q = query.trim().toLowerCase();
    let found = 0;
    const show = (e: Entry): boolean => {
      const hit = e.parts
        ? e.parts.filter(show).length > 0
        : (!e.when || e.when()) && (!searching || e.text.includes(q));
      e.el.hidden = !hit;
      if (hit && !e.parts) found++;
      return hit;
    };
    for (const p of panes) {
      let any = false;
      for (const e of p.entries) {
        // Main repeats settings from the other tabs. The search takes only what is nowhere else from it.
        if (searching && p.id === 'main' && !e.parts) e.el.hidden = true;
        else if (show(e)) any = true;
      }
      const on = p.id === current;
      p.el.hidden = searching ? !any : !on;
      p.el.setAttribute('role', searching ? 'group' : 'tabpanel');
      p.head.hidden = !searching;
      p.tab.setAttribute('aria-selected', String(on));
      p.tab.setAttribute('tabindex', on ? '0' : '-1');
    }
    tabs.hidden = searching;
    search.hidden = !searching;
    empty.hidden = !searching || found > 0;
    empty.textContent = t('searchNone', { q: query.trim() });
    d.dlg.classList.toggle('searching', searching);
    return found;
  }

  // --- search -----------------------------------------------------------------------------------
  function renderSearch(): HTMLElement {
    input = h('input', {
      type: 'search',
      id: 'a11yw-search',
      autocomplete: 'off',
      spellcheck: 'false',
      placeholder: t('search'),
      'aria-label': t('search'),
      'aria-controls': 'a11yw-body',
      oninput: () => {
        query = input.value;
        const n = layout();
        body.scrollTop = 0;
        if (query.trim())
          announce(n ? t('searchCount', { n }) : t('searchNone', { q: query.trim() }));
      },
    });
    search = h(
      'div',
      { class: 'search', hidden: true },
      icon('search'),
      input,
      button('cancel', '', t('search.close'), () => void back()),
    );
    return search;
  }

  function startSearch(): void {
    searching = true;
    query = input.value = '';
    body.append(panes[0]!.el); // settings come before the sets that use them
    layout();
    body.scrollTop = 0;
    input.focus();
  }

  function back(): boolean {
    if (!searching) return false;
    searching = false;
    query = '';
    body.prepend(panes[0]!.el);
    layout();
    body.scrollTop = 0;
    d.sheet.querySelector<HTMLElement>('.find')?.focus();
    return true;
  }

  // --- header and status bar --------------------------------------------------------------------
  /** Two languages: one tap to the other one. More: a list. */
  function language(): HTMLElement | null {
    const all = config.languages;
    if (all.length < 2) return null;
    const pick = (lang: string) => {
      set({ lang });
      kit.setLang(lang);
      d.sheet.querySelector<HTMLElement>('.lang')?.focus();
    };
    if (all.length === 2) {
      const other = all.find((l) => l !== i18n.lang)!;
      return h(
        'button',
        { type: 'button', class: 'lang', onclick: () => pick(other) },
        h('span', { class: 'sr-only' }, `${t('language')}: `),
        h('span', { lang: other }, i18n.nativeName(other)),
      );
    }
    const select = h('select', {
      class: 'lang',
      'aria-label': t('language'),
      onchange: () => pick(select.value),
    });
    for (const l of all)
      select.append(
        h('option', { value: l, lang: l, selected: l === i18n.lang }, i18n.nativeName(l)),
      );
    return select;
  }

  /**
   * Both buttons are always there and only switch between usable and not. So nothing jumps under
   * the pointer of someone who presses twice, focus is never lost, and people see before they try
   * anything that there is a way back.
   */
  function renderStatus(): HTMLElement {
    const text = h('p', { class: 'status-text' });
    const act = (
      name: string,
      label: string,
      able: () => boolean,
      run: () => void,
      done: string,
    ) => {
      const btn = button('btn', name, label, () => {
        if (!able()) return;
        run();
        announce(t(done));
      });
      refreshers.push(() => btn.setAttribute('aria-disabled', String(!able())));
      return btn;
    };
    const isOn = () => changed() > 0 || Boolean(store.get().profile);
    const bar = h(
      'div',
      { class: 'status' },
      text,
      act(
        'undo',
        t('undo'),
        () => store.canUndo,
        () => store.undo(),
        'undone',
      ),
      act('reset', t('reset'), isOn, () => store.reset(), 'resetDone'),
    );
    refreshers.push(() => {
      const n = changed();
      const { profile } = store.get();
      bar.classList.toggle('on', isOn());
      text.textContent = n
        ? t(n === 1 ? 'statusOne' : 'statusMany', { n })
        : profile
          ? t('profileOn', { name: t(`profile.${profile}`) })
          : t(store.canUndo ? 'resetDone' : 'statusNone');
    });
    return bar;
  }

  function message(msg: string | null): void {
    if (!panes.length) return;
    msgEl.hidden = !msg;
    msgEl.textContent = msg;
  }

  // --- what is on each tab ----------------------------------------------------------------------
  const find = (key: string) => {
    const words = t(`find.${key}`);
    return words.startsWith('find.') ? '' : words;
  };
  const entry = (el: HTMLElement, key: string, when?: () => boolean): Entry => ({
    el,
    text: `${el.textContent} ${find(key)}`.toLowerCase(),
    when,
  });

  function control(c: ControlMeta, prefix = ''): Entry {
    const el = c.kind === 'toggle' ? toggle(c.key) : levels(c.key, c.levels, prefix);
    // Strength is a follow-up choice: shown only once a colour-blind filter is on.
    return entry(
      el,
      c.key,
      c.key === 'colourStrength' ? () => store.get().colourFilter !== 'off' : undefined,
    );
  }

  /** The settings most people come for, in the order they ask for them, then the ready-made sets. */
  function mainEntries(): Entry[] {
    const quick = (key: SettingKey) =>
      kit.controls.filter((c) => c.key === key).map((c) => control(c, 'main-'));
    const reader = readerButton();
    const row = [kit.readAloudEnabled && readButton(), reader].filter(Boolean) as HTMLElement[];
    const list = [
      ...quick('textSize'),
      ...quick('contrast'),
      ...(row.length ? [entry(h('div', { class: 'row' }, ...row), '')] : []),
      translate(),
      ...quick('pauseAnimation'),
    ];
    if (config.profiles !== false) list.push(profiles());
    list.push(about());
    return list;
  }

  function groupEntries(g: Group): Entry[] {
    const list = kit.controls.filter((c) => c.group === g).map((c) => control(c));
    const first = (el: HTMLElement, key: string) => list.unshift(entry(el, key));
    if (g === 'audio' && kit.readAloudEnabled) {
      first(levels('ttsRate', [0.75, 1, 1.25, 1.5]), 'ttsRate');
      const selection = button('btn', '', t('read.selection'), () => act.read('selection'));
      const where = h('p', { class: 'hint' }, t('read.privacy'));
      first(h('div', { class: 'row' }, readButton(), selection, where), 'readAloud');
    }
    if (g === 'reading') {
      const btn = readerButton();
      if (btn) first(h('div', { class: 'row' }, btn), 'reader');
    }
    if (g === 'navigation' && kit.pageStructureEnabled) {
      first(h('div', { class: 'row' }, structureButton()), 'structure');
    }
    return list;
  }

  // --- controls ---------------------------------------------------------------------------------
  function toggle(key: SettingKey): HTMLElement {
    const label = t(`ctrl.${key}`);
    const state = h('span', { class: 'state', 'aria-hidden': 'true' });
    const btn = h(
      'button',
      {
        type: 'button',
        class: 'toggle',
        onclick: () => {
          const next = !store.get()[key];
          set({ [key]: next });
          announce(t(next ? 'announce.on' : 'announce.off', { name: label }));
        },
      },
      icon(key),
      h('span', { class: 'name' }, label),
      state,
      h('span', { class: 'switch', 'aria-hidden': 'true' }),
    );
    refreshers.push(() => {
      const on = Boolean(store.get()[key]);
      btn.setAttribute('aria-pressed', String(on));
      state.textContent = t(on ? 'on' : 'off');
    });
    // Said before voice commands are turned on: the person decides knowing where their voice goes.
    const hint =
      key === 'voiceCommands'
        ? t('voice.privacy')
        : key === 'pauseAnimation' &&
          media('(prefers-reduced-motion: reduce)') &&
          t('reducedMotion');
    if (key === 'voiceCommands') btn.setAttribute('aria-describedby', 'a11yw-voice-privacy');
    return h(
      'div',
      { class: 'tog' },
      btn,
      hint && h('p', { class: 'hint', id: key === 'voiceCommands' && 'a11yw-voice-privacy' }, hint),
    );
  }

  function levels(key: SettingKey, values: readonly unknown[], prefix = ''): HTMLElement {
    const label = t(`ctrl.${key}`);
    const opts = h('div', { class: 'opts' });
    const inputs = values.map((v) => {
      const text = t(`opt.${key}.${String(v)}`);
      const radio = h('input', {
        type: 'radio',
        name: `a11yw-${prefix}${key}`,
        value: String(v),
        onchange: () => {
          set({ [key]: v });
          announce(t('announce.value', { name: label, value: text }));
        },
      });
      // The site's own choice stays quiet when picked. Yellow is kept for what the visitor changed.
      const cls = v === DEFAULT_SETTINGS[key] ? 'opt own' : 'opt';
      opts.append(
        h(
          'label',
          { class: cls },
          radio,
          optionArt(key, String(v), t('letter')),
          h('span', {}, text),
        ),
      );
      return radio;
    });
    const el = h('fieldset', { class: 'set' }, h('legend', {}, label), opts);
    if ((key === 'contrast' || key === 'saturation') && media('(forced-colors: active)')) {
      el.disabled = true;
      el.append(h('p', { class: 'hint', role: 'note' }, t('forcedColors')));
    }
    refreshers.push(() => {
      const now = String(store.get()[key]);
      inputs.forEach((i) => (i.checked = i.value === now));
    });
    return el;
  }

  /** Reads the page, and stops again: the button always says which of the two it does. */
  function readButton(): HTMLButtonElement {
    const btn = button('btn primary', '', '', () => act.read(act.reading() ? 'stop' : 'page'));
    refreshers.push(() => {
      const busy = act.reading();
      btn.replaceChildren(
        icon(busy ? 'stop' : 'play'),
        h('span', {}, t(busy ? 'read.stop' : 'read.page')),
      );
    });
    return btn;
  }

  function readerButton(): HTMLButtonElement | null {
    if (!kit.readerViewEnabled || !kit.loadReader) return null;
    return button('btn', 'article', t('reader.open'), (e) =>
      act.openReader(e.currentTarget as HTMLElement),
    );
  }

  /** Leads to the page's own language switch and opens it. Not there on pages without one. */
  function translate(): Entry {
    const go = () => {
      const el = switcher();
      kit.leave();
      // After this press has ended: a list closes on any press that isn't on it.
      setTimeout(() => {
        if (!el) return;
        el.scrollIntoView({ block: 'center' });
        el.focus();
        if (!(el instanceof HTMLSelectElement)) return el.click();
        try {
          el.showPicker();
        } catch {
          /* an older browser: the list has the focus and opens with one press */
        }
      });
    };
    const switcher = () => languageSwitch(kit.doc, config.translate);
    const btn = button('btn', '', t('translate'), go);
    btn.prepend(h('span', { class: 'aa', 'aria-hidden': 'true' }, 'अA'));
    const el = h('div', { class: 'row' }, btn);
    return { el, text: '', parts: [entry(btn, 'translate', () => Boolean(switcher()))] };
  }

  const structureButton = () =>
    button('btn', 'structure', t('structure.open'), (e) =>
      act.openStructure(e.currentTarget as HTMLElement),
    );

  function profiles(): Entry {
    const ids = (
      config.profiles === 'all' ? PROFILES.map((p) => p.id) : config.profiles
    ) as ProfileId[];
    const enabled = (key: string) => kit.controls.some((c) => c.key === key);
    const tiles = ids.map((id) => {
      const name = t(`profile.${id}`);
      const btn = h(
        'button',
        {
          type: 'button',
          class: 'tile',
          onclick: () => {
            const next = store.get().profile === id ? null : id;
            store.set(profilePatch(store.get(), next, enabled), 'profile');
            announce(t(next ? 'profileOn' : 'profileOff', { name }));
            if (next) notes.scrollIntoView?.({ block: 'nearest' });
          },
        },
        icon(id),
        // The name comes first and is what people see, so voice control finds it.
        h('span', { class: 'tile-name' }, name),
        ' ',
        h('span', { class: 'tile-desc' }, t(`profile.${id}.desc`)),
      );
      refreshers.push(() => btn.setAttribute('aria-pressed', String(store.get().profile === id)));
      return btn;
    });
    const notes = h('div', { class: 'notes' });
    let shown: ProfileId | null = null;
    refreshers.push(() => {
      const id = store.get().profile;
      if (id === shown) return; // never rebuilt under a focused button
      shown = id;
      clear(notes);
      const note = id && getProfile(id)?.note;
      if (!note) return notes.remove();
      notes.append(h('p', { class: 'note', role: 'note' }, t(note)));
      if (id === 'screenReader') {
        // The two tools that cut through cluttered pages, one step away.
        const row = [readerButton(), kit.pageStructureEnabled && structureButton()].filter(
          Boolean,
        ) as HTMLElement[];
        if (row.length) notes.append(h('div', { class: 'row' }, ...row));
      }
      tiles[ids.indexOf(id!)]?.after(notes);
    });
    const el = h(
      'section',
      { class: 'sets', 'aria-labelledby': 'a11yw-profiles' },
      h('h3', { id: 'a11yw-profiles' }, t('profiles')),
      h('p', { class: 'hint' }, t('profilesHint')),
      h('div', { class: 'tiles' }, ...tiles),
    );
    return { el, text: '', parts: tiles.map((tile, i) => entry(tile, ids[i]!)) };
  }

  /** What the widget does with settings, the site's own pages, and where the button sits. */
  function about(): Entry {
    const link = (href: string | undefined, key: string) =>
      href && h('a', { class: 'link', href, onclick: onLink }, t(key));
    // A statement further down on this very page would stay hidden behind the panel.
    const onLink = (e: Event) => {
      const a = e.currentTarget as HTMLAnchorElement;
      if (a.hash && a.href.split('#')[0] === kit.doc.URL.split('#')[0]) kit.leave();
    };
    const key = config.shortcutSpec?.label;
    const text = [
      t('intro'),
      t(config.analytics ? 'privacyCounts' : 'privacy'),
      key && `${t('shortcutHint', { shortcut: key })}.`,
    ]
      .filter(Boolean)
      .join(' ');
    const sideNow = () => store.get().side ?? config.position.side;
    const sideLabel = () => t(sideNow() === 'left' ? 'side.right' : 'side.left');
    const side = button('link', 'side', sideLabel(), () => {
      set({ side: sideNow() === 'left' ? 'right' : 'left' });
      announce(t('side.done'));
    });
    refreshers.push(() => (side.lastChild!.textContent = sideLabel()));
    // A button that can only be brought back with a keyboard shortcut is not offered without one.
    const hide =
      key && button('link', 'hide', t('hide'), () => act.hideButton(!store.get().hidden));
    if (hide)
      refreshers.push(
        () => (hide.lastChild!.textContent = t(store.get().hidden ? 'show' : 'hide')),
      );
    const el = h(
      'div',
      { class: 'about' },
      link(config.statementUrl, 'statement'),
      link(config.reportUrl, 'report'),
      link(config.feedbackUrl, 'feedback'),
      link(config.aboutUrl || undefined, 'about'),
      side,
      hide || null,
      h('p', { class: 'hint' }, text),
    );
    return { el, text: '', parts: [...el.children].map((e) => entry(e as HTMLElement, '')) };
  }

  return { ...d, render, refresh, select, back, message, changed: () => changed() };
}
