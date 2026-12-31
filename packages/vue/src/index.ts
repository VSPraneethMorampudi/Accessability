/**
 * Vue 3 / Nuxt wrapper.
 *
 *   app.use(A11yWidgetPlugin, { preset: 'commercial' })
 *
 * In Nuxt, register it in a client-only plugin (plugins/a11yw.client.ts). The plugin is a no-op
 * on the server.
 */
import { getCurrentScope, onScopeDispose, shallowRef } from 'vue';
import type { App, Plugin, ShallowRef } from 'vue';
import { getInstance, init, onInstanceChange } from '@a11yw/widget';
import type { Settings, UserConfig, WidgetInstance } from '@a11yw/widget';

export type { Settings, UserConfig, WidgetInstance } from '@a11yw/widget';

export const A11yWidgetPlugin: Plugin<[UserConfig?]> = {
  install(app: App, config?: UserConfig) {
    if (typeof window === 'undefined') return;
    const instance = init(config);
    // Vue 3.5+: tear down with the app.
    (app as App & { onUnmount?: (fn: () => void) => void }).onUnmount?.(() => instance.destroy());
  },
};

/** Reactive settings. null until the widget starts, and on the server. */
export function useA11ySettings(): ShallowRef<Readonly<Settings> | null> {
  const state = shallowRef<Readonly<Settings> | null>(getInstance()?.get() ?? null);
  let offChange = getInstance()?.on('change', (e) => (state.value = e.settings));
  const offInstance = onInstanceChange((i: WidgetInstance | null) => {
    offChange?.();
    state.value = i?.get() ?? null;
    offChange = i?.on('change', (e) => (state.value = e.settings));
  });
  if (getCurrentScope()) {
    onScopeDispose(() => {
      offChange?.();
      offInstance();
    });
  }
  return state;
}
