'use client';
/**
 * React / Next.js wrapper. Holds no logic: it calls the same init() as the script tag.
 *
 *   <A11yWidget config={{ preset: 'commercial', statementUrl: '/accessibility' }} />   // once, in the app root
 *   const settings = useA11ySettings();   // e.g. to follow the user's contrast choice in your own theme
 *
 * The widget is never rendered on the server (it mounts in an effect), so there is no hydration mismatch.
 */
import { useEffect, useSyncExternalStore } from 'react';
import { getInstance, init, onInstanceChange } from '@a11yw/widget';
import type { Settings, UserConfig, WidgetInstance } from '@a11yw/widget';

export type { Settings, UserConfig, WidgetInstance } from '@a11yw/widget';

export interface A11yWidgetProps {
  /** Read once on mount. To apply a new config, remount with a different `key`. */
  config?: UserConfig;
}

export function A11yWidget({ config }: A11yWidgetProps): null {
  useEffect(() => {
    const instance = init(config);
    return () => instance.destroy();
    // config is read once by design: remount with a new key to change it
  }, []);
  return null;
}

function subscribe(onChange: () => void): () => void {
  let offChange: (() => void) | undefined = getInstance()?.on('change', onChange);
  const offInstance = onInstanceChange((i) => {
    offChange?.();
    offChange = i?.on('change', onChange);
    onChange();
  });
  return () => {
    offChange?.();
    offInstance();
  };
}

/** Current settings, or null before the widget has started (and always null on the server). */
export function useA11ySettings(): Readonly<Settings> | null {
  return useSyncExternalStore(
    subscribe,
    () => getInstance()?.get() ?? null,
    () => null,
  );
}

/** The runtime API (open, close, set, reset...), or null before the widget has started. */
export function useA11yWidget(): WidgetInstance | null {
  return useSyncExternalStore(
    (cb) => onInstanceChange(() => cb()),
    getInstance,
    () => null,
  );
}
