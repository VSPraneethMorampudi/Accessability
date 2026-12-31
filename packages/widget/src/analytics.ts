import { DEFAULT_SETTINGS, FEATURE_KEYS } from '@a11yw/core';
import type { ChangeEvent, FeatureKey } from '@a11yw/core';

/**
 * Opt-in, anonymous usage counts. Sends only `{ f: feature, v: value }` pairs: no IDs, no URL,
 * no user agent fields, no cookies, no timestamps finer than the batch. Off unless the site owner
 * sets `analytics: { endpoint }`, and always off in the gov preset (enforced in resolveConfig).
 * The endpoint is the site owner's own (see packages/tts-proxy, POST /v1/events).
 */
export function createAnalytics(endpoint: string, win: Window) {
  let queue: { f: FeatureKey | 'profile'; v: string }[] = [];
  let timer = 0;

  const flush = () => {
    clearTimeout(timer);
    timer = 0;
    if (!queue.length) return;
    const body = JSON.stringify({ v: 1, events: queue.slice(0, 50) });
    queue = [];
    try {
      // text/plain is CORS-safelisted, so the beacon needs no preflight; the server parses it as JSON.
      const blob = new Blob([body], { type: 'text/plain;charset=UTF-8' });
      if (!win.navigator.sendBeacon?.(endpoint, blob)) {
        void win
          .fetch(endpoint, {
            method: 'POST',
            body,
            keepalive: true,
            credentials: 'omit',
            headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
          })
          .catch(() => undefined);
      }
    } catch {
      /* never break the page over analytics */
    }
  };

  const onHide = () => win.document.visibilityState === 'hidden' && flush();
  win.document.addEventListener('visibilitychange', onHide);

  return {
    track(e: ChangeEvent) {
      if (e.source !== 'user' && e.source !== 'profile') return;
      if (e.source === 'profile' && e.settings.profile)
        queue.push({ f: 'profile', v: e.settings.profile });
      else
        for (const k of e.changed) {
          if ((FEATURE_KEYS as string[]).includes(k) && e.settings[k] !== DEFAULT_SETTINGS[k]) {
            queue.push({ f: k as FeatureKey, v: String(e.settings[k]) });
          }
        }
      if (queue.length && !timer) timer = setTimeout(flush, 10_000) as unknown as number;
    },
    destroy() {
      flush();
      win.document.removeEventListener('visibilitychange', onHide);
    },
  };
}
