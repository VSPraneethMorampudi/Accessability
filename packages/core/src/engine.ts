import { DEFAULT_SETTINGS, FEATURE_KEYS } from './defaults';
import type { SettingsStore } from './store';
import type {
  ChangeEvent,
  FeatureId,
  FeatureKey,
  FeatureModule,
  HostContext,
  ModuleSource,
} from './types';

/**
 * Applies settings to the page through feature modules.
 * - A module is loaded only when its setting first leaves its default (lazy modules are code-split).
 * - apply() runs on every value change, remove() when the value returns to default.
 * - Conflicting modules (declared by conflictsWith) are switched off when a user or a profile turns one on.
 */
export class Engine {
  private loaded = new Map<FeatureKey, FeatureModule<unknown>>();
  private applied = new Map<FeatureKey, unknown>();
  private domSubs = new Map<FeatureKey, () => void>();
  private generation = new Map<FeatureKey, number>();
  private unsub?: () => void;

  constructor(
    private ctx: HostContext,
    private store: SettingsStore,
    private sources: Partial<Record<FeatureKey, ModuleSource>>,
    private enabled: Record<FeatureId, boolean>,
    /** Declared statically so conflicts resolve even before a lazy module has loaded. */
    private conflicts: Partial<Record<FeatureKey, FeatureKey[]>> = {},
  ) {}

  start(): Promise<void> {
    this.unsub = this.store.on((e) => this.onChange(e));
    return this.syncAll();
  }

  isEnabled(key: FeatureKey): boolean {
    return Boolean(this.enabled[key] && this.sources[key]);
  }

  /** Resolves when every pending apply (including lazy loads) has settled. Used by tests. */
  async syncAll(): Promise<void> {
    await Promise.all(FEATURE_KEYS.map((k) => this.syncKey(k)));
  }

  destroy(): void {
    this.unsub?.();
    for (const key of [...this.applied.keys()]) this.removeKey(key);
  }

  private onChange(e: ChangeEvent): void {
    if (e.source === 'user' || e.source === 'api' || e.source === 'profile') {
      for (const key of e.changed) {
        const list =
          this.conflicts[key as FeatureKey] ?? this.loaded.get(key as FeatureKey)?.conflictsWith;
        const value = e.settings[key];
        if (!list || value === DEFAULT_SETTINGS[key]) continue;
        const patch: Record<string, unknown> = {};
        for (const c of list)
          if (e.settings[c] !== DEFAULT_SETTINGS[c]) patch[c] = DEFAULT_SETTINGS[c];
        if (Object.keys(patch).length) this.store.set(patch, e.source);
      }
    }
    for (const key of e.changed)
      if ((FEATURE_KEYS as string[]).includes(key)) void this.syncKey(key as FeatureKey);
  }

  private async syncKey(key: FeatureKey): Promise<void> {
    const gen = (this.generation.get(key) ?? 0) + 1;
    this.generation.set(key, gen);
    const value = this.store.get()[key];
    const isDefault = value === DEFAULT_SETTINGS[key] || !this.isEnabled(key);

    if (isDefault) {
      if (this.applied.has(key)) this.removeKey(key);
      return;
    }
    if (this.applied.get(key) === value) return;

    const mod = await this.load(key);
    // A newer change for this key arrived while we were loading: let that one win.
    if (!mod || this.generation.get(key) !== gen) return;
    try {
      mod.apply(value, this.ctx);
      this.applied.set(key, value);
      if (mod.onDomChange && !this.domSubs.has(key)) {
        this.domSubs.set(
          key,
          this.ctx.observe((added) => mod.onDomChange!(added, this.ctx)),
        );
      }
    } catch (err) {
      console.error(`[a11yw] ${key} failed to apply`, err);
    }
  }

  private removeKey(key: FeatureKey): void {
    const mod = this.loaded.get(key);
    this.domSubs.get(key)?.();
    this.domSubs.delete(key);
    this.applied.delete(key);
    try {
      mod?.remove(this.ctx);
    } catch (err) {
      console.error(`[a11yw] ${key} failed to remove`, err);
    }
  }

  private async load(key: FeatureKey): Promise<FeatureModule<unknown> | undefined> {
    const cached = this.loaded.get(key);
    if (cached) return cached;
    const src = this.sources[key];
    if (!src) return undefined;
    try {
      const mod = typeof src === 'function' ? await src() : src;
      this.loaded.set(key, mod);
      return mod;
    } catch (err) {
      console.error(`[a11yw] could not load ${key}`, err);
      return undefined;
    }
  }
}
