import type { FeatureModule, HostContext } from '@a11yw/core';
import { onPlay } from '../play';

type Media = HTMLMediaElement;
const isMedia = (n: unknown): n is Media => n instanceof HTMLMediaElement;

function mediaName(m: Media, ctx: HostContext): string {
  const label = m.getAttribute('aria-label') || m.getAttribute('title');
  if (label) return label;
  const src = (m.currentSrc || m.getAttribute('src') || '').split(/[?#]/)[0]!.split('/').pop();
  return src || ctx.t('sound.unnamed');
}

// --- Mute sound -----------------------------------------------------------------------------
const muted = new WeakMap<HostContext, { list: Media[]; stops: (() => void)[] }>();

/**
 * Mutes every audio and video element on the page, and any that starts playing later, also when a
 * script plays it without putting it on the page. Undo unmutes only what the widget muted.
 * (Sound made with Web Audio, outside media elements, and in frames of other websites can't be
 * reached from outside.)
 */
export const muteSound: FeatureModule<boolean> = {
  id: 'muteSound',
  group: 'audio',
  levels: [false, true],
  apply(_v, ctx) {
    if (muted.has(ctx)) return;
    const list: Media[] = [];
    const mute = (m: Media) => {
      if (!m.muted && !list.includes(m)) {
        m.muted = true;
        list.push(m);
      }
    };
    ctx.doc.querySelectorAll<Media>('audio,video').forEach(mute);
    const seen = ctx.observe((added) =>
      added.forEach((el) =>
        isMedia(el) ? mute(el) : el.querySelectorAll<Media>('audio,video').forEach(mute),
      ),
    );
    muted.set(ctx, { list, stops: [seen, onPlay(ctx, mute)] });
  },
  remove(ctx) {
    const st = muted.get(ctx);
    if (!st) return;
    st.stops.forEach((stop) => stop());
    st.list.forEach((m) => (m.muted = false));
    muted.delete(ctx);
  },
};

// --- Sound alerts ---------------------------------------------------------------------------
const alerts = new WeakMap<HostContext, () => void>();

/** False for a film without a sound track, as far as this browser says. Known once it plays. */
const hasSound = (m: Media) => {
  const v = m as Media & {
    mozHasAudio?: boolean;
    webkitAudioDecodedByteCount?: number;
    audioTracks?: { length: number };
  };
  return !(
    v.mozHasAudio === false ||
    v.webkitAudioDecodedByteCount === 0 ||
    v.audioTracks?.length === 0
  );
};

/**
 * Visual alert when a sound starts, for people who can't hear it: the widget's message bar names
 * the audio or video and says whether it is playing or muted. That bar is announced, has a Close
 * button, and stays while the pointer or keyboard focus is on it (WCAG 2.2.1).
 *
 * Only for sounds: a silent film in the background is none, whether the page muted it or it never
 * had a sound track. What our own "no sound" setting silenced is named, or it would go unnoticed.
 */
export const soundAlerts: FeatureModule<boolean> = {
  id: 'soundAlerts',
  group: 'audio',
  levels: [false, true],
  apply(_v, ctx) {
    if (alerts.has(ctx)) return;
    const tell = (m: Media) => {
      const silent = m.muted || m.volume === 0;
      if (silent && (m.defaultMuted || !ctx.settings().muteSound)) return;
      ctx.alert(ctx.t(silent ? 'sound.muted' : 'sound.playing', { name: mediaName(m, ctx) }));
    };
    const started = (m: Media) => {
      if (!(m instanceof ctx.win.HTMLVideoElement)) return tell(m);
      const listen = () =>
        ctx.win.setTimeout(() => alerts.has(ctx) && !m.paused && hasSound(m) && tell(m), 400);
      if (m.readyState > 2) listen();
      else m.addEventListener('playing', listen, { once: true });
    };
    alerts.set(ctx, onPlay(ctx, started));
  },
  remove(ctx) {
    alerts.get(ctx)?.();
    alerts.delete(ctx);
  },
};
