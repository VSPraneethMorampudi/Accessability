import { clear, h } from '@a11yw/core';
import { FONT_STACK } from './icons';
import { button, iconButton } from './kit';
import type { Kit } from './kit';
import type { Player } from './player';

const SMALLEST = 16;
const LARGEST = 48;
const THEMES = ['light', 'peach', 'dark'] as const;

/**
 * Reader view: the page's main content, rebuilt clean (see extractReadable), in a calm full-screen
 * page. It starts with the text size, font, spacing and colours the visitor already chose, and can
 * be read aloud. The names of the colours are the same as in the panel.
 */
export function createReader(kit: Kit, player: Player, dock: HTMLElement) {
  const { store, t, announce } = kit;
  const d = kit.dialog('reader', 'a11yw-reader-title');
  /** What was picked in the reader itself. Kept while the page is open. */
  let picked: (typeof THEMES)[number] | null = null;
  let resized = 0;

  async function open(opener: HTMLElement): Promise<void> {
    const page = kit.page();
    if (!page || !kit.loadReader) return;
    const data = (await kit.loadReader()).extractReadable(page);
    const s = store.get();

    const article = h('article', { class: 'reader-body', lang: data.lang });
    if (data.content.textContent?.trim()) article.append(data.content);
    else article.append(h('p', {}, t('reader.empty')));
    if (!article.querySelector('h1')) article.prepend(h('h1', {}, data.title));

    const css = article.style;
    if (s.font !== 'off') css.fontFamily = FONT_STACK[s.font]!;
    if (s.lineHeight) css.lineHeight = String(Math.max(1.75, s.lineHeight));
    if (s.textSpacing) {
      css.wordSpacing = `${0.04 + 0.04 * s.textSpacing}em`;
      css.setProperty('--ls', `${0.04 * s.textSpacing}em`);
    }
    let size = resized || Math.min(LARGEST, (20 * s.textSize) / 100);
    const setSize = (n: number) =>
      (css.fontSize = `${(size = Math.min(LARGEST, Math.max(SMALLEST, n)))}px`);
    setSize(size);
    const step = (dir: 1 | -1) => () => {
      // Two pixels are hard to notice in large text, so the steps grow with it.
      setSize(size + dir * (size + dir > 28 ? 4 : 2));
      resized = size;
      announce(`${size * 5}%`);
    };

    const setTheme = (th: string) => (d.dlg.dataset.scheme = th);
    const now =
      picked ??
      (s.contrast === 'peach'
        ? 'peach'
        : s.contrast === 'dark' || s.contrast === 'invert'
          ? 'dark'
          : 'light');
    setTheme(now);
    const themes = THEMES.map((th) =>
      h(
        'label',
        { class: 'opt own' },
        h('input', {
          type: 'radio',
          name: 'a11yw-reader-theme',
          value: th,
          checked: th === now,
          onchange: () => setTheme((picked = th)),
        }),
        h('span', {}, t(`opt.contrast.${th}`)),
      ),
    );

    const close = () => {
      if (player.busy()) player.run((sp) => sp.stop()); // its text is about to go
      (d.dlg.getRootNode() as ShadowRoot).querySelector('.root')?.append(dock);
      d.dlg.close();
      opener.focus();
    };
    const minutes = Math.max(1, Math.round(data.words / 200));
    clear(d.sheet);
    d.sheet.append(
      h(
        'div',
        { class: 'reader-bar' },
        h(
          'div',
          { class: 'reader-title' },
          h('h2', { id: 'a11yw-reader-title', tabindex: '-1' }, t('reader.title')),
          h('p', {}, t('reader.minutes', { n: minutes })),
        ),
        h(
          'div',
          { class: 'reader-tools' },
          kit.readAloudEnabled &&
            button('btn', 'readAloud', t('reader.listen'), () =>
              player.run((sp) => sp.readElement(article)),
            ),
          h('button', {
            type: 'button',
            class: 'btn',
            'data-sign': 'A−',
            'aria-label': t('reader.smaller'),
            onclick: step(-1),
          }),
          h('button', {
            type: 'button',
            class: 'btn',
            'data-sign': 'A+',
            'aria-label': t('reader.larger'),
            onclick: step(1),
          }),
          h(
            'fieldset',
            {},
            h('legend', { class: 'sr-only' }, t('ctrl.contrast')),
            h('div', { class: 'opts' }, ...themes),
          ),
        ),
        iconButton('close', t('close'), close),
      ),
      h('div', { class: 'reader-scroll' }, article),
    );
    // Everything outside an open modal is inert, so the player and messages move in with it.
    d.dlg.append(dock);
    kit.show(d, close);
  }

  return { ...d, open };
}
