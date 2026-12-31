import type { StorageAdapter } from './types';

/** In-memory storage for private mode, blocked storage, or `storage: 'memory'`. */
export function memoryStorage(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    get: (k) => map.get(k) ?? null,
    set: (k, v) => void map.set(k, v),
    remove: (k) => void map.delete(k),
  };
}

/**
 * localStorage with a capability probe. If storage throws (Safari private mode, strict
 * enterprise policies, sandboxed iframes) settings silently live in memory for the visit.
 * Cross-tab sync uses the `storage` event.
 */
export function localStorageAdapter(win: Window): StorageAdapter {
  let ls: Storage;
  try {
    ls = win.localStorage;
    const probe = '__a11yw_probe__';
    ls.setItem(probe, '1');
    ls.removeItem(probe);
  } catch {
    return memoryStorage();
  }
  return {
    get: (k) => {
      try {
        return ls.getItem(k);
      } catch {
        return null;
      }
    },
    set: (k, v) => {
      try {
        ls.setItem(k, v);
      } catch {
        /* quota or policy: keep working in memory */
      }
    },
    remove: (k) => {
      try {
        ls.removeItem(k);
      } catch {
        /* ignore */
      }
    },
    subscribe: (key, cb) => {
      const handler = (e: StorageEvent) => {
        if (e.storageArea === ls && e.key === key) cb(e.newValue);
      };
      win.addEventListener('storage', handler);
      return () => win.removeEventListener('storage', handler);
    },
  };
}

export function resolveStorage(
  option: 'local' | 'memory' | StorageAdapter,
  win: Window,
): StorageAdapter {
  if (option === 'memory') return memoryStorage();
  if (option === 'local') return localStorageAdapter(win);
  return option;
}
