import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getInstance, init } from '../src/index';
import type { UserConfig } from '../src/index';

function shadow() {
  return document.getElementById('a11yw-host')!.shadowRoot!;
}
const $ = <T extends Element = HTMLElement>(sel: string) =>
  shadow().querySelector<T & Element>(sel)!;
const $$ = (sel: string) => [...shadow().querySelectorAll<HTMLElement>(sel)];
/** Settings on a tab that isn't showing are in the DOM too, so only what is in view counts. */
const inView = (el: Element) => !el.closest('[hidden]');
const byText = (sel: string, text: string) =>
  $$(sel).find((e) => inView(e) && e.textContent?.includes(text))!;
const tab = (id: string) => $<HTMLButtonElement>(`#a11yw-t-${id}`);
const panes = () =>
  $$('.pane')
    .filter(inView)
    .map((p) => p.id.replace('a11yw-g-', ''));
const said = () => $('dialog.panel [role="status"]').textContent;
const press = (el: Element, key: string) =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
const escape = () => $('dialog.panel').dispatchEvent(new Event('cancel', { cancelable: true }));

async function start(config?: UserConfig) {
  const w = init(config);
  await w.ready;
  return w;
}
async function startOpen(config?: UserConfig, at?: string) {
  const w = await start(config);
  w.open(at);
  return w;
}
function addToPage(html: {
  tag: string;
  text: string;
  attrs?: Record<string, string>;
}): HTMLElement {
  const el = document.createElement(html.tag);
  el.textContent = html.text;
  for (const [k, v] of Object.entries(html.attrs ?? {})) el.setAttribute(k, v);
  document.body.append(el);
  return el;
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  document.documentElement.className = '';
  document.documentElement.lang = 'en';
  document.body.replaceChildren();
  addToPage({ tag: 'p', text: 'Some page text that is long enough to measure.' });
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => getInstance()?.destroy());

describe('button and dialog', () => {
  it('mounts a labelled trigger in a shadow root and never auto-opens', async () => {
    await start({ statementUrl: '/a11y' });
    const trigger = $<HTMLButtonElement>('.trigger');
    expect(trigger.getAttribute('aria-label')).toBe(
      'Accessibility: bigger text, colours, read aloud',
    );
    // What people see is part of what voice control listens for (WCAG 2.5.3).
    expect(trigger.getAttribute('aria-label')).toContain($('.trigger-label').textContent);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect($<HTMLDialogElement>('dialog.panel').open).toBe(false);
  });

  it('builds the panel only when someone opens it', async () => {
    const w = await start();
    expect($$('.tab')).toHaveLength(0);
    w.open();
    expect($$('.tab')).toHaveLength(6);
  });

  it('opens as a modal dialog with focus on its heading, and Escape returns focus to the trigger', async () => {
    await start();
    $<HTMLButtonElement>('.trigger').focus();
    $<HTMLButtonElement>('.trigger').click();
    const panel = $<HTMLDialogElement>('dialog.panel');
    expect(panel.open).toBe(true);
    expect(panel.getAttribute('aria-labelledby')).toBe('a11yw-title');
    expect(shadow().activeElement?.id).toBe('a11yw-title');
    escape();
    expect(panel.open).toBe(false);
    expect(shadow().activeElement).toBe($('.trigger'));
  });

  it('gives focus back to the button of the page that opened it', async () => {
    await start();
    const link = addToPage({
      tag: 'button',
      text: 'Accessibility options',
      attrs: { 'data-a11yw-open': '' },
    });
    link.focus();
    link.click();
    expect($<HTMLDialogElement>('dialog.panel').open).toBe(true);
    escape();
    expect(document.activeElement).toBe(link);
  });

  it('gives focus to the trigger when what opened it is gone', async () => {
    await start();
    const link = addToPage({
      tag: 'button',
      text: 'Accessibility options',
      attrs: { 'data-a11yw-open': '' },
    });
    link.focus();
    link.click();
    link.remove();
    escape();
    expect(shadow().activeElement).toBe($('.trigger'));
  });

  it('keyboard shortcut toggles the panel', async () => {
    await start();
    const shortcut = () =>
      document.dispatchEvent(
        new KeyboardEvent('keydown', { code: 'KeyA', altKey: true, shiftKey: true, bubbles: true }),
      );
    shortcut();
    expect($<HTMLDialogElement>('dialog.panel').open).toBe(true);
    shortcut();
    expect($<HTMLDialogElement>('dialog.panel').open).toBe(false);
  });

  it('a link to the statement further down the same page closes the panel, others leave it to the browser', async () => {
    await startOpen({ statementUrl: '#statement', feedbackUrl: '/feedback' });
    const stay = (e: Event) => e.preventDefault(); // happy-dom would really go there
    document.addEventListener('click', stay);
    byText('a', 'Tell us how these options work for you').click();
    expect($<HTMLDialogElement>('dialog.panel').open).toBe(true);
    byText('a', 'Accessibility statement').click();
    expect($<HTMLDialogElement>('dialog.panel').open).toBe(false);
    document.removeEventListener('click', stay);
  });
});

describe('tabs', () => {
  it('shows one tab at a time, and says which', async () => {
    await startOpen();
    expect(panes()).toEqual(['main']);
    tab('colour').click();
    expect(panes()).toEqual(['colour']);
    expect($$('.tab').filter((t) => t.getAttribute('aria-selected') === 'true')).toEqual([
      tab('colour'),
    ]);
    expect($(`#${tab('colour').getAttribute('aria-controls')}`).getAttribute('role')).toBe(
      'tabpanel',
    );
  });

  it('is one stop for the Tab key, with arrows, Home and End inside', async () => {
    await startOpen();
    expect($$('.tab').filter((t) => t.tabIndex === 0)).toEqual([tab('main')]);
    press(tab('main'), 'ArrowRight');
    expect(panes()).toEqual(['text']);
    expect(shadow().activeElement).toBe(tab('text'));
    press(tab('text'), 'End');
    expect(panes()).toEqual(['navigation']);
    press(tab('navigation'), 'ArrowRight');
    expect(panes()).toEqual(['main']);
    press(tab('main'), 'ArrowLeft');
    expect(panes()).toEqual(['navigation']);
    press(tab('navigation'), 'Home');
    expect(panes()).toEqual(['main']);
  });

  it('opens where it was left, and on a given tab when asked', async () => {
    const w = await startOpen();
    tab('reading').click();
    w.close();
    w.open();
    expect(panes()).toEqual(['reading']);
    w.open('text'); // already open: just goes there
    expect(panes()).toEqual(['text']);
    w.close();
    w.open('no-such-tab');
    expect(panes()).toEqual(['text']);
    w.close();
    addToPage({ tag: 'button', text: 'Colours', attrs: { 'data-a11yw-open': 'colour' } }).click();
    expect(panes()).toEqual(['colour']);
  });

  it('counts what is on in each tab, in figures and in words', async () => {
    const w = await startOpen();
    w.set('textSize', 150);
    w.set('font', 'readable');
    expect($('#a11yw-t-text .n').textContent).toBe('2');
    expect(tab('text').textContent).toContain('2 on');
    expect($('#a11yw-t-colour .n').hidden).toBe(true);
  });

  it('leaves out settings and whole tabs that the site has switched off', async () => {
    const w = await startOpen({
      features: {
        readAloud: false,
        contrast: false,
        captions: false,
        captionsBelow: false,
        muteSound: false,
        soundAlerts: false,
      },
    });
    expect($$('legend').some((l) => l.textContent === 'Page colours')).toBe(false);
    expect($('#a11yw-t-audio')).toBeNull();
    expect(byText('button', 'Read this page')).toBeUndefined();
    w.set('contrast', 'dark');
    expect(document.documentElement.classList.contains('a11yw-contrast-dark')).toBe(false);
  });
});

describe('settings', () => {
  it('toggles are buttons with aria-pressed and change the page', async () => {
    await startOpen({}, 'colour');
    const links = byText('button.toggle', 'Underline all links');
    expect(links.getAttribute('aria-pressed')).toBe('false');
    links.click();
    expect(links.getAttribute('aria-pressed')).toBe('true');
    expect(links.textContent).toContain('On');
    await vi.waitFor(() =>
      expect(document.documentElement.classList.contains('a11yw-links')).toBe(true),
    );
    // Announced once, politely, inside the open dialog (content outside a modal is inert).
    await vi.waitFor(() => expect(said()).toBe('Underline all links: on'));
  });

  it('levelled controls are native radio groups in a fieldset', async () => {
    const w = await startOpen();
    const groups = $$('fieldset').filter(
      (f) => f.querySelector('legend')?.textContent === 'Make text bigger',
    );
    const values = (f: HTMLElement) => [
      ...f.querySelectorAll<HTMLInputElement>('input[type=radio]'),
    ];
    expect(values(groups[0]!).map((r) => r.value)).toEqual(['100', '125', '150', '175', '200']);
    values(groups[0]!)[2]!.click();
    expect(w.get().textSize).toBe(150);
    await vi.waitFor(() =>
      expect(document.documentElement.classList.contains('a11yw-text-150')).toBe(true),
    );
    // The same setting is on Main and on Text. Both show the same choice, and neither unchecks the other.
    expect(groups).toHaveLength(2);
    for (const g of groups) expect(values(g).find((r) => r.checked)?.value).toBe('150');
  });

  it('shows how many settings are on at the button and updates its name', async () => {
    const w = await start();
    expect($('.dot').hidden).toBe(true);
    w.set('pauseAnimation', true);
    w.set('textSize', 125);
    expect($('.dot').hidden).toBe(false);
    expect($('.dot').dataset.n).toBe('2');
    expect($('.trigger').getAttribute('aria-label')).toBe(
      'Accessibility: bigger text, colours, read aloud, 2 settings on',
    );
    w.set('textSize', 100);
    expect($('.trigger').getAttribute('aria-label')).toBe(
      'Accessibility: bigger text, colours, read aloud, 1 setting on',
    );
    w.reset();
    expect($('.trigger').getAttribute('aria-label')).toBe(
      'Accessibility: bigger text, colours, read aloud',
    );
  });

  it('asks for the strength of a colour filter only while one is on', async () => {
    const w = await startOpen({}, 'colour');
    expect(byText('fieldset', 'Filter strength')).toBeUndefined();
    w.set('colourFilter', 'tritanopia');
    expect(byText('fieldset', 'Filter strength')).toBeDefined();
  });

  it('voice commands say where the audio goes before they are turned on', async () => {
    await startOpen({ features: { voiceCommands: true } }, 'navigation');
    const toggle = byText('button.toggle', 'Voice commands');
    const note = $(`#${toggle.getAttribute('aria-describedby')}`);
    expect(note.textContent).toContain('sent to Google or Microsoft');
  });

  it('says what it cannot promise where that is switched on', async () => {
    const w = await startOpen({}, 'audio');
    expect($('#a11yw-g-audio').textContent).toContain('Some voices send the text');
    w.set('profile', 'seizure');
    expect($('.notes [role="note"]').textContent).toContain("can't stop every flash");
  });

  it('says so when a website counts which settings are used', async () => {
    const w = await startOpen();
    expect($('.about').textContent).toContain('sent nowhere');
    w.destroy();
    await startOpen({ analytics: { endpoint: '/counts' } });
    expect($('.about').textContent).not.toContain('sent nowhere');
    expect($('.about').textContent).toContain('counts which settings are used');
  });
});

describe('ready-made sets', () => {
  it('turn on several settings and are taken back together', async () => {
    const w = await startOpen();
    const tile = byText('button.tile', 'Senior citizen');
    tile.click();
    expect(tile.getAttribute('aria-pressed')).toBe('true');
    expect(w.get()).toMatchObject({
      textSize: 125,
      lineHeight: 1.8,
      pauseAnimation: true,
      profile: 'senior',
    });
    tile.click();
    expect(tile.getAttribute('aria-pressed')).toBe('false');
    expect(w.get()).toMatchObject({
      textSize: 100,
      lineHeight: 0,
      pauseAnimation: false,
      profile: null,
    });
  });

  it('keep what the visitor chose before', async () => {
    const w = await startOpen();
    w.set('contrast', 'peach');
    byText('button.tile', 'Senior citizen').click();
    expect(w.get()).toMatchObject({ contrast: 'peach', textSize: 125 });
  });

  it('the screen-reader set only silences autoplay and pauses motion, and explains why', async () => {
    const w = await startOpen();
    byText('button.tile', 'Screen reader user').click();
    expect(w.get()).toMatchObject({
      muteSound: true,
      pauseAnimation: true,
      textSize: 100,
      contrast: 'off',
      font: 'off',
    });
    await vi.waitFor(() => expect(document.documentElement.className).toBe('a11yw-pause'));
    expect($('.notes [role="note"]').textContent).toContain('never talks over your screen reader');
  });
});

describe('the way back', () => {
  const button = (name: string) => byText('.status button', name) as HTMLButtonElement;
  const usable = (b: HTMLButtonElement) => b.getAttribute('aria-disabled') === 'false';

  it('is always in view, and says when there is nothing to take back', async () => {
    const w = await startOpen();
    expect(usable(button('Undo'))).toBe(false);
    expect(usable(button('Reset all'))).toBe(false);
    button('Undo').click(); // does nothing, says nothing
    w.set('textSize', 150);
    expect(usable(button('Undo'))).toBe(true);
    expect(usable(button('Reset all'))).toBe(true);
    expect($('.status-text').textContent).toBe('1 setting on');
    w.set('contrast', 'dark');
    expect($('.status-text').textContent).toBe('2 settings on');
  });

  it('undoes one step at a time', async () => {
    const w = await startOpen();
    w.set('textSize', 150);
    w.set('contrast', 'dark');
    button('Undo').click();
    expect(w.get()).toMatchObject({ textSize: 150, contrast: 'off' });
    await vi.waitFor(() => expect(said()).toBe('Last change undone.'));
  });

  it('resets everything, keeps focus, and lets a reset be undone', async () => {
    const w = await startOpen();
    w.set('textSize', 150);
    byText('button.tile', 'Dyslexia').click();
    const reset = button('Reset all');
    reset.focus();
    reset.click();
    expect(w.get()).toMatchObject({ textSize: 100, font: 'off', profile: null });
    expect(shadow().activeElement).toBe(reset);
    button('Undo').click();
    expect(w.get()).toMatchObject({ textSize: 150, font: 'readable', profile: 'dyslexia' });
  });
});

describe('search', () => {
  const find = (q: string) => {
    if ($('.search').hidden) $<HTMLButtonElement>('.find').click();
    const input = $<HTMLInputElement>('#a11yw-search');
    input.value = q;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    // Of Main only what is nowhere else: the ready-made sets and the links.
    const inside = (p: Element) =>
      p.id === 'a11yw-g-main'
        ? [...p.querySelectorAll('.tile,.about>*')]
        : [...p.children].slice(1);
    return $$('.pane')
      .filter(inView)
      .flatMap((p) => inside(p).filter(inView))
      .map((e) => e.textContent ?? '');
  };

  it('finds settings by name on every tab, each of them once', async () => {
    await startOpen();
    const hits = find('text');
    expect(hits.length).toBeGreaterThan(3);
    expect(hits.filter((t) => t.startsWith('Make text bigger'))).toHaveLength(1);
    // Settings first, then the ready-made sets that use them.
    expect(panes()).toEqual(['text', 'audio', 'main']);
    await vi.waitFor(() => expect(said()).toBe(`${hits.length} settings found`));
  });

  it('finds them by other words people use', async () => {
    await startOpen();
    for (const [word, setting] of [
      ['zoom', 'Make text bigger'],
      ['dark mode', 'Page colours'],
      ['mouse', 'Bigger pointer'],
      ['GIF', 'Stop moving content'],
      ['subtitles', 'Video captions'],
    ] as const) {
      expect(
        find(word).some((t) => t.includes(setting)),
        word,
      ).toBe(true);
    }
  });

  it('finds ready-made sets one by one, also by words that are not on them', async () => {
    const w = await startOpen();
    expect(find('dyslexia')).toEqual([
      expect.stringContaining('Easier-to-read font'),
      expect.stringContaining('Dyslexia'),
    ]);
    expect(find('epilepsy')).toEqual([expect.stringContaining('Seizure safe')]);
    byText('button.tile', 'Seizure safe').click();
    expect(w.get().saturation).toBe('low');

    escape();
    expect(panes()).toEqual(['main']);
    expect($$('.tile').filter(inView)).toHaveLength(8);
    expect($('.body').firstElementChild!.id).toBe('a11yw-g-main');
  });

  it('says when nothing fits', async () => {
    await startOpen();
    expect(find('xyz')).toEqual([]);
    expect($('.empty').hidden).toBe(false);
    expect($('.empty').textContent).toBe('No setting matches “xyz”.');
  });

  it('Escape leaves the search first and the panel after that', async () => {
    await startOpen({}, 'reading');
    find('font');
    escape();
    expect($<HTMLDialogElement>('dialog.panel').open).toBe(true);
    expect(panes()).toEqual(['reading']);
    expect(shadow().activeElement).toBe($('.find'));
    escape();
    expect($<HTMLDialogElement>('dialog.panel').open).toBe(false);
  });

  it('settings can be used right in the results', async () => {
    const w = await startOpen();
    find('underline');
    byText('button.toggle', 'Underline all links').click();
    expect(w.get().highlightLinks).toBe(true);
    expect(byText('button.toggle', 'Underline all links').getAttribute('aria-pressed')).toBe(
      'true',
    );
  });
});

describe('language', () => {
  it('follows <html lang>, also when a single-page app changes it', async () => {
    document.documentElement.lang = 'hi-IN';
    await startOpen();
    expect($('.trigger').getAttribute('aria-label')).toBe('सुलभता: बड़े अक्षर, रंग, आवाज़');
    expect($('dialog.panel').getAttribute('lang')).toBe('hi');
    document.documentElement.lang = 'en';
    await vi.waitFor(() => expect($('dialog.panel').getAttribute('lang')).toBe('en'));
    expect($('#a11yw-title').textContent).toBe('Accessibility options');
  });

  it('two languages: one button, named in the language it leads to', async () => {
    const w = await startOpen({}, 'colour');
    const other = $<HTMLButtonElement>('.lang');
    expect(other.textContent).toBe('Language: हिन्दी');
    expect(other.querySelector('[lang="hi"]')?.textContent).toBe('हिन्दी');
    other.click();
    expect(w.get().lang).toBe('hi');
    expect($('#a11yw-title').textContent).toBe('सुलभता विकल्प');
    expect(panes()).toEqual(['colour']);
    expect(shadow().activeElement).toBe($('.lang'));
    expect($('.lang').textContent).toContain('English');
  });

  it('three languages: a list', async () => {
    await startOpen({
      languages: ['en', 'hi', 'te'],
      strings: { te: { 'meta.nativeName': 'తెలుగు', title: 'సౌలభ్య ఎంపికలు' } },
    });
    const list = $<HTMLSelectElement>('select.lang');
    expect(list.getAttribute('aria-label')).toBe('Language');
    expect([...list.options].map((o) => o.textContent)).toEqual(['English', 'हिन्दी', 'తెలుగు']);
  });
});

describe('the button on the page', () => {
  it('moves to the other side, stays there after a reset, and says what it does now', async () => {
    const w = await startOpen();
    const root = $('.root');
    expect(root.dataset.side).toBe('right');
    byText('.about button', 'Move this button to the left').click();
    expect(root.dataset.side).toBe('left');
    expect(byText('.about button', 'Move this button to the right')).toBeDefined();
    w.set('textSize', 150);
    w.reset();
    expect(root.dataset.side).toBe('left');
    // Where the button sits is not an adjustment of the page.
    expect($('.dot').hidden).toBe(true);
  });

  it('hides for this visit only, with a way back at once', async () => {
    const w = await startOpen();
    byText('.about button', 'Hide this button for this visit').click();
    expect($('.trigger').hidden).toBe(true);
    const undo = byText('.toast button', 'Undo');
    expect(shadow().activeElement).toBe(undo);
    undo.click();
    expect($('.trigger').hidden).toBe(false);
    w.open();
    byText('.about button', 'Hide this button for this visit').click();
    w.destroy();
    sessionStorage.clear(); // the next visit
    await start();
    expect($('.trigger').hidden).toBe(false);
  });

  it('can be hidden only where the shortcut can bring it back', async () => {
    await startOpen({ shortcut: false });
    expect(byText('.about button', 'Hide this button')).toBeUndefined();
  });
});

describe('living in someone else’s page', () => {
  it('restores settings saved by a previous visit', async () => {
    localStorage.setItem('a11yw:v1', JSON.stringify({ v: 1, highlightLinks: true }));
    await start();
    expect(document.documentElement.classList.contains('a11yw-links')).toBe(true);
  });

  it('destroy() removes the UI and every page change but keeps saved settings', async () => {
    const w = await start();
    w.set('highlightLinks', true);
    w.destroy();
    expect(document.getElementById('a11yw-host')).toBeNull();
    expect(document.documentElement.className).toBe('');
    expect(localStorage.getItem('a11yw:v1')).toContain('highlightLinks');
    expect(getInstance()).toBeNull();
  });

  it('emits change events for host apps', async () => {
    const w = await start();
    const fn = vi.fn();
    w.on('change', fn);
    w.set('contrast', 'dark');
    expect(fn).toHaveBeenCalledWith(
      expect.objectContaining({ changed: ['contrast'], source: 'api' }),
    );
  });
});

describe('WCAG 2.4.11 Focus Not Obscured', () => {
  const rect = (left: number, top: number, w: number, h: number) => () =>
    ({
      left,
      top,
      width: w,
      height: h,
      right: left + w,
      bottom: top + h,
      x: left,
      y: top,
      toJSON() {},
    }) as DOMRect;

  it('scrolls a focused page element out from under the floating trigger', async () => {
    await start();
    $('.trigger').getBoundingClientRect = rect(900, 700, 48, 48);
    const link = addToPage({ tag: 'a', text: 'x', attrs: { href: '#x' } });
    link.scrollIntoView = vi.fn();

    link.getBoundingClientRect = rect(910, 710, 20, 20); // entirely under the trigger
    link.focus();
    expect(link.scrollIntoView).toHaveBeenCalledWith({ block: 'center', inline: 'nearest' });

    (link.scrollIntoView as ReturnType<typeof vi.fn>).mockClear();
    link.blur();
    link.getBoundingClientRect = rect(100, 100, 20, 20); // clear of it
    link.focus();
    expect(link.scrollIntoView).not.toHaveBeenCalled();
  });
});
