import { clear, h } from '@a11yw/core';
import type { PageStructure, StructureItem } from '@a11yw/features';
import { iconButton } from './kit';
import type { Kit } from './kit';

const KINDS = ['headings', 'landmarks', 'links'] as const;

/** The page as a list of headings, regions or links. Choosing one goes there. */
export function createStructure(kit: Kit) {
  const { t } = kit;
  const d = kit.dialog('structure', 'a11yw-structure-title');

  async function open(opener: HTMLElement): Promise<void> {
    const page = kit.page();
    if (!page) return;
    const api = await kit.loadStructure();
    const data: PageStructure = api.collectStructure(page);
    const close = () => {
      d.dlg.close();
      opener.focus();
    };

    const list = h('ul', { class: 'list' });
    const fill = (kind: (typeof KINDS)[number]) => {
      clear(list);
      const items = data[kind];
      if (!items.length) list.append(h('li', { class: 'empty' }, t('structure.empty')));
      for (const it of items) list.append(h('li', {}, item(it)));
      list.scrollTop = 0;
    };
    const item = (it: StructureItem) => {
      const text =
        it.kind === 'landmark'
          ? `${t(`lm.${it.detail}`)}${it.label ? `: ${it.label}` : ''}`
          : it.label;
      const go = () => {
        kit.leave();
        api.jumpTo(it.el);
      };
      const btn = h(
        'button',
        { type: 'button', class: 'item', onclick: go },
        it.kind === 'heading' && h('b', {}, `H${it.level} `),
        text,
      );
      if (it.kind === 'heading')
        btn.style.paddingInlineStart = `${12 + ((it.level ?? 1) - 1) * 14}px`;
      return btn;
    };
    const kinds = KINDS.map((k, i) =>
      h(
        'label',
        { class: 'opt own' },
        h('input', {
          type: 'radio',
          name: 'a11yw-structure-kind',
          value: k,
          checked: i === 0,
          onchange: () => fill(k),
        }),
        h('span', {}, `${t(`structure.${k}`)} (${data[k].length})`),
      ),
    );

    clear(d.sheet);
    d.sheet.append(
      h(
        'div',
        { class: 'head' },
        h('h2', { id: 'a11yw-structure-title', tabindex: '-1' }, t('structure.title')),
        iconButton('close', t('close'), close),
      ),
      h(
        'fieldset',
        { class: 'set' },
        h('legend', { class: 'sr-only' }, t('structure.title')),
        h('div', { class: 'opts' }, ...kinds),
      ),
      list,
    );
    fill('headings');
    kit.show(d, close);
  }

  return { ...d, open };
}
