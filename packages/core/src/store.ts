import { DEFAULT_SETTINGS, STORAGE_KEY } from './defaults';
import { Emitter } from './emitter';
import { isValidValue, parseStored } from './sanitize';
import type { ChangeEvent, ChangeSource, Settings, SettingKey, StorageAdapter } from './types';

/** How many steps back "Undo" can go. */
const MAX_UNDO = 30;
/** About the widget itself, not the page: not adjustments, so nothing for "Undo". */
const OWN: readonly string[] = ['lang', 'hidden', 'side'];

/**
 * The single source of truth. UI and feature modules never talk to each other:
 * they write here and react to 'change'.
 */
export class SettingsStore {
  private state: Settings;
  private emitter = new Emitter<{ change: ChangeEvent }>();
  private unsubscribeSync?: () => void;
  private past: Settings[] = [];
  private emitting = 0;

  constructor(private storage: StorageAdapter) {
    this.state = parseStored(storage.get(STORAGE_KEY)) ?? { ...DEFAULT_SETTINGS };
    this.unsubscribeSync = storage.subscribe?.(STORAGE_KEY, (raw) => {
      const next = parseStored(raw) ?? { ...DEFAULT_SETTINGS };
      this.commit(next, 'sync', false);
    });
  }

  get(): Readonly<Settings> {
    return this.state;
  }

  on(fn: (e: ChangeEvent) => void): () => void {
    return this.emitter.on('change', fn);
  }

  /** Validates every value; invalid ones are ignored with a console warning (never thrown). */
  set(patch: Partial<Settings>, source: ChangeSource = 'user'): void {
    const next: Settings = { ...this.state };
    for (const [key, value] of Object.entries(patch) as [SettingKey, unknown][]) {
      if (key === ('v' as string)) continue;
      if (!isValidValue(key, value)) {
        console.warn(`[a11yw] ignored invalid value for "${key}"`);
        continue;
      }
      (next as unknown as Record<string, unknown>)[key] = value;
    }
    this.commit(next, source, true);
  }

  /** Resets page adjustments and profile. Keeps the visitor's language and where they put the button. */
  reset(): void {
    const next: Settings = { ...DEFAULT_SETTINGS, lang: this.state.lang, side: this.state.side };
    this.commit(next, 'reset', true);
  }

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  /** Takes back the last change, whatever made it: one control, a profile or a reset. */
  undo(): void {
    const prev = this.past.pop();
    const { lang, hidden, side } = this.state;
    if (prev) this.commit({ ...prev, lang, hidden, side }, 'undo', true);
  }

  destroy(): void {
    this.unsubscribeSync?.();
    this.emitter.clear();
  }

  private commit(next: Settings, source: ChangeSource, persist: boolean): void {
    const changed = (Object.keys(next) as (keyof Settings)[]).filter(
      (k) => k !== 'v' && next[k] !== this.state[k],
    ) as SettingKey[];
    if (!changed.length) return;
    if (source === 'sync')
      this.past = []; // another tab took over: our steps no longer lead anywhere
    // A listener can answer a change with another one (switching a conflicting control off). That
    // is part of the same step.
    else if (source !== 'undo' && !this.emitting && changed.some((k) => !OWN.includes(k))) {
      this.past.push(this.state);
      if (this.past.length > MAX_UNDO) this.past.shift();
    }
    this.state = Object.freeze(next) as Settings;
    if (persist) this.persist();
    this.emitting++;
    this.emitter.emit('change', { settings: this.state, changed, source });
    this.emitting--;
  }

  private persist(): void {
    const isDefault = (Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]).every(
      (k) => this.state[k] === DEFAULT_SETTINGS[k],
    );
    // Nothing chosen = nothing stored. Keeps storage clean for visitors who never use the widget.
    if (isDefault) this.storage.remove(STORAGE_KEY);
    else this.storage.set(STORAGE_KEY, JSON.stringify(this.state));
  }
}
