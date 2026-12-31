import { ALLOWED } from '@a11yw/core';
import type { CaptionStyle, FeatureModule, HostContext } from '@a11yw/core';
import { classModule } from '../class-module';
import { styleOverlay } from '../pointer';

type Key = 'captions' | 'captionsBelow';
type Video = HTMLVideoElement & { webkitDisplayingFullscreen?: boolean };

interface Film {
  /** Tracks we turned on or moved below the picture, and how each was before. */
  taken: Map<TextTrack, TextTrackMode>;
  /** Captions were switched off in the player's own menu. Then they stay off. */
  off: boolean;
  /** What stands below the picture at the moment. */
  cues: TextTrackCue[];
  box?: HTMLElement;
  again(): void;
}

interface Captions {
  /** Which of the two settings are on. */
  on: Set<Key>;
  /** Brings every video in line with them. `asked`: the visitor has just switched one on. */
  update(asked: boolean): void;
  stop(): void;
}

/** Size against the browser's own captions, as in WIDGET_PAGE_CSS. */
const SIZE: Record<CaptionStyle, number> = { off: 1, large: 1.5, yellow: 1.5, xl: 2 };
/** Full screen, and the small window that floats over other programs, show a video without its page. */
const LEAVING = [
  'fullscreenchange',
  'webkitbeginfullscreen',
  'webkitendfullscreen',
  'enterpictureinpicture',
  'leavepictureinpicture',
];
const GAP = 6;

const running = new WeakMap<HostContext, Captions>();

/** The two settings work on the same tracks, so one of them can't clean up behind the other's back. */
function turn(ctx: HostContext, key: Key, wanted: boolean): void {
  let c = running.get(ctx);
  if (!c) {
    if (!wanted) return;
    running.set(ctx, (c = watchVideos(ctx)));
  }
  const asked = wanted && !c.on.has(key);
  if (wanted) c.on.add(key);
  else c.on.delete(key);
  if (c.on.size) return c.update(asked);
  c.stop();
  running.delete(ctx);
}

function watchVideos(ctx: HostContext): Captions {
  const { doc, win } = ctx;
  const on = new Set<Key>();
  const films = new Map<Video, Film>();

  const below = (v: Video) =>
    on.has('captionsBelow') &&
    !(
      v.webkitDisplayingFullscreen ||
      doc.fullscreenElement?.contains(v) ||
      doc.pictureInPictureElement === v
    );

  function add(v: Video): void {
    if (films.has(v)) return;
    const f: Film = { taken: new Map(), off: false, cues: [], again: () => settle(v, f) };
    films.set(v, f);
    v.textTracks.addEventListener('change', f.again);
    v.textTracks.addEventListener('addtrack', f.again);
    settle(v, f);
  }

  /** Puts a video back as it was. What was chosen in its own menu meanwhile stays. */
  function drop(v: Video, f: Film): void {
    films.delete(v);
    v.textTracks.removeEventListener('change', f.again);
    v.textTracks.removeEventListener('addtrack', f.again);
    f.taken.forEach((mode, track) => {
      track.removeEventListener('cuechange', drawAll);
      track.mode = mode;
    });
    f.box?.remove();
  }

  function settle(v: Video, f: Film): void {
    const take = (track: TextTrack) => {
      f.taken.set(track, track.mode);
      track.addEventListener('cuechange', drawAll);
    };
    const leave = (track: TextTrack) => {
      f.taken.delete(track);
      track.removeEventListener('cuechange', drawAll);
    };
    const tracks = [...v.textTracks].filter((t) => t.kind === 'captions' || t.kind === 'subtitles');
    // Switched off in the player's menu.
    for (const track of [...f.taken.keys()])
      if (track.mode === 'disabled') {
        leave(track);
        f.off = true;
      }
    // On from the start, or picked in the player's menu: then ours makes room.
    const picked = tracks.filter((t) => t.mode === 'showing' && !f.taken.has(t));
    if (picked.length) {
      f.off = false;
      f.taken.forEach((was, track) => {
        leave(track);
        track.mode = was === 'hidden' ? was : 'disabled';
      });
      picked.forEach(take);
    }
    if (!f.taken.size && !f.off && tracks[0])
      take(tracks.find((t) => t.kind === 'captions') ?? tracks[0]);
    // "hidden" keeps the track running without drawing it on the picture.
    const mode = below(v) ? 'hidden' : 'showing';
    f.taken.forEach((_, track) => {
      if (track.mode !== mode) track.mode = mode;
    });
    draw(v, f);
  }

  function draw(v: Video, f: Film): void {
    const cues = below(v) ? [...f.taken.keys()].flatMap((t) => [...(t.activeCues ?? [])]) : [];
    if (!cues.length && !f.box) return;
    const at = v.getBoundingClientRect();
    const seen = at.width > 0 && at.bottom > 0 && at.top < win.innerHeight;
    if (!cues.length || !seen) {
      f.box?.remove();
      f.box = undefined;
      f.cues = [];
      return;
    }
    if (!f.box) {
      f.box = styleOverlay(doc.createElement('div'), {
        position: 'fixed',
        width: 'max-content',
        padding: '.3em .7em',
        borderRadius: '6px',
        background: '#000',
        fontFamily: 'var(--font,system-ui,sans-serif)',
        lineHeight: '1.35',
        textAlign: 'center',
        whiteSpace: 'pre-line',
        pointerEvents: 'none',
      });
      f.box.setAttribute('data-part', 'captions');
      ctx.overlay.appendChild(f.box);
    }
    if (cues.length !== f.cues.length || cues.some((c, i) => c !== f.cues[i])) {
      f.cues = cues;
      f.box.replaceChildren(
        ...cues.map((c) => {
          const line = doc.createElement('div');
          line.dir = 'auto';
          line.append((c as VTTCue).getCueAsHTML());
          return line;
        }),
      );
    }
    place(f.box, at);
  }

  /** Under the picture. Where the screen ends before that, at its lower edge. */
  function place(box: HTMLElement, at: DOMRect): void {
    const { captions: look, textSize } = ctx.settings();
    const width = Math.min(win.innerWidth, Math.max(at.width, 320));
    box.style.maxWidth = `${width}px`;
    box.style.color = look === 'yellow' ? '#ffeb3b' : '#fff';
    // As large as the browser's own, never smaller than the page's text, never fewer than about 16
    // letters in a line. --far: see shrunk() in ui.ts.
    box.style.fontSize = `min(max(${(18 * textSize) / 100}px*var(--far,1),${at.height * 0.045}px)*${SIZE[look]},${width / 9}px)`;
    const { offsetWidth: w, offsetHeight: h } = box;
    const left = Math.max(0, Math.min(at.left + (at.width - w) / 2, win.innerWidth - w));
    let top = Math.min(at.bottom + GAP, win.innerHeight - h - GAP);
    // Never behind the widget's own button.
    const btn = (box.getRootNode() as ShadowRoot).querySelector('.trigger');
    const b = btn?.getBoundingClientRect();
    if (b && left + w > b.left && left < b.right && top + h > b.top) top = b.top - h - GAP;
    box.style.left = `${left}px`;
    box.style.top = `${top}px`;
  }

  const drawAll = () => films.forEach((f, v) => (v.isConnected ? draw(v, f) : drop(v, f)));
  const settleAll = () => films.forEach((f, v) => settle(v, f));
  LEAVING.forEach((e) => doc.addEventListener(e, settleAll, true));
  // The box stays under its video while the page scrolls or changes around it.
  const moves = { capture: true, passive: true };
  doc.addEventListener('scroll', drawAll, moves);
  doc.addEventListener('timeupdate', drawAll, moves);
  win.addEventListener('resize', drawAll);
  const unobserve = ctx.observe((added) =>
    added.forEach((el) =>
      el instanceof win.HTMLVideoElement ? add(el) : el.querySelectorAll('video').forEach(add),
    ),
  );

  return {
    on,
    update(asked) {
      films.forEach((f) => (f.off &&= !asked));
      doc.querySelectorAll('video').forEach(add);
      settleAll();
    },
    stop() {
      unobserve();
      LEAVING.forEach((e) => doc.removeEventListener(e, settleAll, true));
      doc.removeEventListener('scroll', drawAll, moves);
      doc.removeEventListener('timeupdate', drawAll, moves);
      win.removeEventListener('resize', drawAll);
      films.forEach((f, v) => drop(v, f));
    },
  };
}

const classes = classModule('captions', 'audio', ALLOWED.captions as readonly CaptionStyle[]);

/**
 * Captions: larger, high-contrast caption text (CSS ::cue) and captions switched on for every
 * video that has a captions track, including videos added later. Undo restores each track.
 */
export const captions: FeatureModule<CaptionStyle> = {
  ...classes,
  apply(value, ctx) {
    classes.apply(value, ctx);
    turn(ctx, 'captions', true);
  },
  remove(ctx) {
    classes.remove(ctx);
    turn(ctx, 'captions', false);
  },
};

/**
 * Captions below the picture instead of on it, where they hide no faces, signs or sign language.
 * They stand in the widget's overlay, in the size and colour of the captions setting; the page's
 * DOM is untouched. In full screen there is no "below": there the video shows them itself.
 */
export const captionsBelow: FeatureModule<boolean> = {
  id: 'captionsBelow',
  group: 'audio',
  levels: [false, true],
  apply: (_v, ctx) => turn(ctx, 'captionsBelow', true),
  remove: (ctx) => turn(ctx, 'captionsBelow', false),
};
