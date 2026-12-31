import { ALLOWED, CLASS_PREFIX, scriptOf, scriptOfLang } from '@a11yw/core';
import type { FeatureModule, HostContext, Settings } from '@a11yw/core';
import { classModule } from '../class-module';

type Level = Settings['textSpacing'];
const JOINED = `${CLASS_PREFIX}joined`;
/** Enough letters to know what a page is written in, and few enough to count at any time. */
const ENOUGH = 600;
const classes = classModule('textSpacing', 'text', ALLOWED.textSpacing as readonly Level[]);
const watching = new WeakMap<HostContext, () => void>();

/** Whether most of the page is in letters that join, although its `lang` says otherwise. */
function joinedUnmarked({ doc }: HostContext): boolean {
  const texts = doc.createTreeWalker(doc.querySelector('main,[role="main"]') ?? doc.body, 4);
  let letters = 0;
  let joined = 0;
  while (letters < ENOUGH && texts.nextNode()) {
    const el = texts.currentNode.parentElement;
    if (!el || el.matches('script,style,noscript')) continue;
    const marked = scriptOfLang(el.closest('[lang]')?.getAttribute('lang') ?? '') !== 'latin';
    for (const ch of texts.currentNode.nodeValue ?? '') {
      const script = scriptOf(ch);
      if (script) letters++;
      if (script && script !== 'latin' && !marked) joined++;
    }
  }
  return joined > letters / 2;
}

/**
 * Space between letters and words. Hindi, Tamil and other joined letters get space between words
 * only. The stylesheet knows them by `lang`. A page translated where it stands (as the government's
 * Bhashini plugin does) keeps its old `lang`, so there the letters decide, also when the translation
 * comes later.
 */
export const textSpacing: FeatureModule<Level> = {
  ...classes,
  apply(value, ctx) {
    classes.apply(value, ctx);
    if (watching.has(ctx)) return;
    let timer = 0;
    const check = () => {
      timer = 0;
      ctx.root.classList.toggle(JOINED, joinedUnmarked(ctx));
    };
    const changes = new ctx.win.MutationObserver(() => {
      timer ||= ctx.win.setTimeout(check, 300);
    });
    changes.observe(ctx.doc.body, { childList: true, subtree: true, characterData: true });
    check();
    watching.set(ctx, () => {
      changes.disconnect();
      ctx.win.clearTimeout(timer);
      ctx.root.classList.remove(JOINED);
    });
  },
  remove(ctx) {
    watching.get(ctx)?.();
    watching.delete(ctx);
    classes.remove(ctx);
  },
};
