import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_SETTINGS,
  STORAGE_KEY,
  SettingsStore,
  memoryStorage,
  migrate,
  profilePatch,
  sanitize,
} from '../src';
import type { StorageAdapter } from '../src';

describe('SettingsStore', () => {
  let storage: StorageAdapter;
  beforeEach(() => {
    storage = memoryStorage();
  });

  it('starts from defaults when nothing is saved', () => {
    expect(new SettingsStore(storage).get()).toEqual(DEFAULT_SETTINGS);
  });

  it('persists valid changes and emits the changed keys', () => {
    const store = new SettingsStore(storage);
    const spy = vi.fn();
    store.on(spy);
    store.set({ textSize: 150, contrast: 'dark' });
    expect(JSON.parse(storage.get(STORAGE_KEY)!)).toMatchObject({
      v: 1,
      textSize: 150,
      contrast: 'dark',
    });
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({ changed: ['textSize', 'contrast'], source: 'user' }),
    );
  });

  it('ignores invalid values instead of throwing', () => {
    const store = new SettingsStore(storage);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    store.set({ textSize: 999 as never, font: 'comic' as never, lang: '<script>' });
    expect(store.get()).toEqual(DEFAULT_SETTINGS);
    expect(warn).toHaveBeenCalled();
  });

  it('rejects prototype keys without throwing (security regression)', () => {
    const store = new SettingsStore(storage);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(() =>
      store.set(JSON.parse('{"__proto__": {"polluted": true}, "constructor": 1}')),
    ).not.toThrow();
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('does not emit when nothing changed', () => {
    const store = new SettingsStore(storage);
    const spy = vi.fn();
    store.on(spy);
    store.set({ textSize: 100 });
    expect(spy).not.toHaveBeenCalled();
  });

  it('removes the storage key when everything is back to default', () => {
    const store = new SettingsStore(storage);
    store.set({ highlightLinks: true });
    expect(storage.get(STORAGE_KEY)).not.toBeNull();
    store.set({ highlightLinks: false });
    expect(storage.get(STORAGE_KEY)).toBeNull();
  });

  it('reset() clears adjustments but keeps the language and the side of the button', () => {
    const store = new SettingsStore(storage);
    store.set({ textSize: 175, lang: 'hi', side: 'left', profile: 'senior' });
    store.reset();
    expect(store.get()).toEqual({ ...DEFAULT_SETTINGS, lang: 'hi', side: 'left' });
  });

  it('restores saved settings and drops tampered fields', () => {
    storage.set(STORAGE_KEY, JSON.stringify({ v: 1, textSize: 125, evil: 'x', contrast: 'nope' }));
    const s = new SettingsStore(storage).get();
    expect(s.textSize).toBe(125);
    expect(s.contrast).toBe('off');
    expect('evil' in s).toBe(false);
  });

  it('survives corrupt JSON', () => {
    storage.set(STORAGE_KEY, '{not json');
    expect(new SettingsStore(storage).get()).toEqual(DEFAULT_SETTINGS);
  });

  it('syncs changes from another tab without writing back', () => {
    let push: (v: string | null) => void = () => undefined;
    const set = vi.fn();
    const adapter: StorageAdapter = {
      get: () => null,
      set,
      remove: vi.fn(),
      subscribe: (_k, cb) => ((push = cb), () => undefined),
    };
    const store = new SettingsStore(adapter);
    const spy = vi.fn();
    store.on(spy);
    push(JSON.stringify({ v: 1, textSize: 150 }));
    expect(store.get().textSize).toBe(150);
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ source: 'sync' }));
    expect(set).not.toHaveBeenCalled();
  });
});

describe('undo()', () => {
  let store: SettingsStore;
  beforeEach(() => {
    store = new SettingsStore(memoryStorage());
  });

  it('takes back one change at a time and says when there is nothing left', () => {
    expect(store.canUndo).toBe(false);
    store.set({ textSize: 150 });
    store.set({ contrast: 'peach' });
    store.undo();
    expect(store.get()).toMatchObject({ textSize: 150, contrast: 'off' });
    store.undo();
    expect(store.get()).toEqual(DEFAULT_SETTINGS);
    expect(store.canUndo).toBe(false);
    expect(() => store.undo()).not.toThrow();
  });

  it('brings everything back after a reset, in one step', () => {
    store.set({ textSize: 200, highlightLinks: true });
    store.reset();
    store.undo();
    expect(store.get()).toMatchObject({ textSize: 200, highlightLinks: true });
  });

  it('takes a whole profile back in one step', () => {
    store.set(profilePatch(store.get(), 'dyslexia'), 'profile');
    expect(store.get()).toMatchObject({ font: 'readable', shortLines: true });
    store.undo();
    expect(store.get()).toEqual(DEFAULT_SETTINGS);
  });

  it('counts what a listener switches off in answer as part of the same step', () => {
    store.on(
      ({ settings }) =>
        settings.focusMode && settings.readingGuide !== 'off' && store.set({ readingGuide: 'off' }),
    );
    store.set({ readingGuide: 'bar' });
    store.set({ focusMode: true });
    expect(store.get()).toMatchObject({ focusMode: true, readingGuide: 'off' });
    store.undo();
    expect(store.get()).toMatchObject({ focusMode: false, readingGuide: 'bar' });
  });

  it('leaves the language, the side and the hidden button alone', () => {
    store.set({ lang: 'hi' });
    store.set({ side: 'left' });
    expect(store.canUndo).toBe(false);
    store.set({ textSize: 125 });
    store.set({ lang: 'en' });
    store.undo();
    expect(store.get()).toMatchObject({ textSize: 100, lang: 'en', side: 'left' });
  });

  it('forgets its steps when another tab changes the settings', () => {
    let push: (v: string | null) => void = () => undefined;
    const synced = new SettingsStore({
      get: () => null,
      set: () => undefined,
      remove: () => undefined,
      subscribe: (_key, cb) => ((push = cb), () => undefined),
    });
    synced.set({ textSize: 150 });
    push(JSON.stringify({ v: 1, textSize: 200 }));
    expect(synced.canUndo).toBe(false);
  });

  it('is saved and announced like any other change', () => {
    const storage = memoryStorage();
    const saved = new SettingsStore(storage);
    const spy = vi.fn();
    saved.set({ textSize: 150 });
    saved.on(spy);
    saved.undo();
    expect(storage.get(STORAGE_KEY)).toBeNull();
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({ changed: ['textSize'], source: 'undo' }),
    );
  });
});

describe('profilePatch()', () => {
  it('keeps what the visitor chose by hand', () => {
    const s = { ...DEFAULT_SETTINGS, contrast: 'peach' as const, hideImages: 'all' as const };
    expect(profilePatch(s, 'senior')).not.toHaveProperty('contrast');
    expect(profilePatch(s, 'senior')).not.toHaveProperty('hideImages');
  });

  it('switching takes back only what the profile before it had set', () => {
    const store = new SettingsStore(memoryStorage());
    store.set(profilePatch(store.get(), 'senior'), 'profile');
    store.set({ textSize: 200 }); // changed by hand after the profile
    store.set(profilePatch(store.get(), 'seizure'), 'profile');
    expect(store.get()).toMatchObject({
      profile: 'seizure',
      textSize: 200,
      lineHeight: 0,
      bigTargets: false,
      pauseAnimation: true,
      saturation: 'low',
    });
  });

  it('turning a profile off leaves nothing of it behind', () => {
    const store = new SettingsStore(memoryStorage());
    store.set(profilePatch(store.get(), 'adhd'), 'profile');
    store.set(profilePatch(store.get(), null), 'profile');
    expect(store.get()).toEqual(DEFAULT_SETTINGS);
  });

  it('leaves out settings that the site has switched off', () => {
    const patch = profilePatch(DEFAULT_SETTINGS, 'senior', (key) => key !== 'bigCursor');
    expect(patch).not.toHaveProperty('bigCursor');
    expect(patch).toHaveProperty('textSize', 125);
  });
});

describe('migrations', () => {
  it('upgrades the v0 prototype format', () => {
    expect(migrate({ contrast: true })).toMatchObject({ v: 1, contrast: 'dark' });
    expect(sanitize({ contrast: true }).contrast).toBe('dark');
  });

  it('does not downgrade a newer format', () => {
    expect(migrate({ v: 99, textSize: 150 })).toMatchObject({ v: 99 });
    expect(sanitize({ v: 99, textSize: 150 })).toMatchObject({ v: 1, textSize: 150 });
  });
});
