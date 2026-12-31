/** Small LRU cache: Map iteration order is insertion order, so re-inserting marks "recently used". */
export class Lru<K, V> {
  private map = new Map<K, V>();
  constructor(private max: number) {}

  get(key: K): V | undefined {
    const v = this.map.get(key);
    if (v !== undefined) {
      this.map.delete(key);
      this.map.set(key, v);
    }
    return v;
  }

  set(key: K, value: V): void {
    this.map.delete(key);
    this.map.set(key, value);
    while (this.map.size > this.max) this.map.delete(this.map.keys().next().value as K);
  }

  get size(): number {
    return this.map.size;
  }
}

/**
 * Fixed-window rate limiter keyed by client IP. In-memory and per process: behind a load
 * balancer or on Workers, also configure the platform's rate limiting (see README).
 */
export class RateLimiter {
  private windows = new Map<string, { count: number; reset: number }>();
  constructor(
    private perMinute: number,
    private now: () => number,
    private maxKeys = 50_000,
  ) {}

  /** Returns seconds to wait, or 0 if allowed. */
  hit(key: string): number {
    const t = this.now();
    let w = this.windows.get(key);
    if (!w || w.reset <= t) {
      if (this.windows.size >= this.maxKeys) this.sweep(t);
      w = { count: 0, reset: t + 60_000 };
      this.windows.set(key, w);
    }
    w.count++;
    return w.count > this.perMinute ? Math.ceil((w.reset - t) / 1000) : 0;
  }

  private sweep(t: number): void {
    for (const [k, w] of this.windows) if (w.reset <= t) this.windows.delete(k);
    // Still full (an attack from many IPs): drop the oldest half rather than grow without bound.
    if (this.windows.size >= this.maxKeys) {
      let n = this.windows.size / 2;
      for (const k of this.windows.keys()) {
        if (n-- <= 0) break;
        this.windows.delete(k);
      }
    }
  }
}
