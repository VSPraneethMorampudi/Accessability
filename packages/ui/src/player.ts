import { h } from '@a11yw/core';
import type { Speaker } from '@a11yw/features';
import { icon } from './icons';
import { button } from './kit';
import type { Kit } from './kit';

export interface Player {
  el: HTMLElement;
  /** Loads the voice and hands it over. `take`: once it speaks, go to the page with focus on Pause. */
  run(fn: (s: Speaker) => void | Promise<void>, take?: boolean): void;
  busy(): boolean;
  /** Shows the controls for reading that starts elsewhere: a click on the text, or a voice command. */
  watch(): void;
  relabel(): void;
  destroy(): void;
}

const RATES = [0.75, 1, 1.25, 1.5] as const;

/**
 * Controls for reading aloud, on the page and always in the same place. The buttons are made once
 * and only change their words, so the one that has focus is never taken away.
 */
export function createPlayer(kit: Kit, onState: () => void): Player {
  const { store, t, announce } = kit;
  let speaker: Speaker | null = null;
  let loading: Promise<Speaker> | null = null;
  let unsub: (() => void) | undefined;
  /** The request that may take focus. A later one replaces it; one that never speaks drops it. */
  let taker: object | null = null;

  const back = button('pbtn', 'back', ' ', () => speaker?.skip(-1));
  const pause = button('pbtn', 'pause', ' ', () =>
    speaker?.state === 'paused' ? speaker.resume() : speaker?.pause(),
  );
  const next = button('pbtn', 'next', ' ', () => speaker?.skip(1));
  const rate = h('b', { class: 'rate' });
  const speed = button('pbtn', '', ' ', () => {
    const at = RATES.indexOf(store.get().ttsRate as (typeof RATES)[number]);
    const ttsRate = RATES[(at + 1) % RATES.length]!;
    store.set({ ttsRate }, 'user');
    announce(t('announce.value', { name: t('ctrl.ttsRate'), value: t(`opt.ttsRate.${ttsRate}`) }));
  });
  speed.prepend(rate);
  const stop = button('pbtn', 'stop', ' ', () => speaker?.stop());
  const el = h(
    'div',
    { class: 'player', part: 'player', role: 'region', hidden: true },
    back,
    pause,
    next,
    speed,
    stop,
  );

  function load(): Promise<Speaker> {
    return (loading ??= kit.loadSpeaker().then((s) => {
      speaker = s;
      unsub = s.onState(sync);
      sync();
      return s;
    }));
  }

  function sync(): void {
    const st = speaker?.state ?? 'idle';
    const had = el.contains((el.getRootNode() as ShadowRoot).activeElement ?? null);
    el.hidden = st === 'idle';
    pause.replaceChildren(
      icon(st === 'paused' ? 'play' : 'pause'),
      h('span', {}, t(st === 'paused' ? 'read.resume' : 'read.pause')),
    );
    if (st === 'playing' && taker) {
      taker = null;
      kit.leave();
      pause.focus();
    }
    onState();
    // The controls went away with the focus in them: put it back on the accessibility button.
    if (had && el.hidden)
      (el.getRootNode() as ShadowRoot).querySelector<HTMLElement>('.trigger')?.focus();
  }

  function relabel(): void {
    el.setAttribute('lang', kit.i18n.lang);
    el.setAttribute('dir', kit.i18n.dir);
    el.setAttribute('aria-label', t('player.label'));
    for (const [btn, key] of [
      [back, 'player.back'],
      [next, 'player.next'],
      [speed, 'player.speed'],
      [stop, 'player.stop'],
    ] as const) {
      btn.lastChild!.textContent = t(key);
    }
    rate.textContent = `${store.get().ttsRate}×`;
    pause.lastChild!.textContent = t(speaker?.state === 'paused' ? 'read.resume' : 'read.pause');
  }

  // A new speed is heard at once: the sentence starts again in it.
  const unsubStore = store.on((e) => {
    if (!e.changed.includes('ttsRate')) return;
    rate.textContent = `${e.settings.ttsRate}×`;
    if (speaker?.state === 'playing') speaker.skip(0);
  });

  relabel();
  return {
    el,
    run(fn, take = false) {
      void load().then(async (s) => {
        const me = (taker = take ? {} : null);
        await fn(s);
        if (taker === me) taker = null;
      });
    },
    busy: () => Boolean(speaker && speaker.state !== 'idle'),
    watch: () => void load(),
    relabel,
    destroy() {
      unsub?.();
      unsubStore();
    },
  };
}
