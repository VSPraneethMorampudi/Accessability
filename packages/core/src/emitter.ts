import type { Listener } from './types';

/** Tiny typed event emitter. A throwing listener never breaks the widget or other listeners. */
export class Emitter<Events extends { [K in keyof Events]: unknown }> {
  private map = new Map<keyof Events, Set<Listener<any>>>();

  on<E extends keyof Events>(event: E, fn: Listener<Events[E]>): () => void {
    let set = this.map.get(event);
    if (!set) this.map.set(event, (set = new Set()));
    set.add(fn);
    return () => set!.delete(fn);
  }

  emit<E extends keyof Events>(event: E, payload: Events[E]): void {
    this.map.get(event)?.forEach((fn) => {
      try {
        fn(payload);
      } catch (err) {
        console.error('[a11yw] listener error', err);
      }
    });
  }

  clear(): void {
    this.map.clear();
  }
}
