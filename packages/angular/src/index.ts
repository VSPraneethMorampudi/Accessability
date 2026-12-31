/**
 * Angular wrapper (Angular 19+, standalone).
 *
 *   // app.config.ts
 *   export const appConfig: ApplicationConfig = {
 *     providers: [provideA11yWidget({ preset: 'gov', statementUrl: '/accessibility' })],
 *   };
 *
 * The widget runs outside NgZone, so its pointer and mutation listeners never trigger change
 * detection. It is skipped during server-side rendering.
 */
import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  DestroyRef,
  Injectable,
  InjectionToken,
  Input,
  NgZone,
  PLATFORM_ID,
  inject,
  makeEnvironmentProviders,
  provideAppInitializer,
  signal,
} from '@angular/core';
import type { EnvironmentProviders, OnDestroy, OnInit } from '@angular/core';
import { getInstance, init, onInstanceChange } from '@a11yw/widget';
import type { SettingKey, Settings, UserConfig, WidgetInstance } from '@a11yw/widget';

export type { Settings, UserConfig } from '@a11yw/widget';

export const A11Y_WIDGET_CONFIG = new InjectionToken<UserConfig>('A11Y_WIDGET_CONFIG');

function start(config: UserConfig | undefined): WidgetInstance | null {
  const zone = inject(NgZone);
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return null;
  return zone.runOutsideAngular(() => init(config));
}

/** Starts the widget once for the whole application. */
export function provideA11yWidget(config: UserConfig = {}): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: A11Y_WIDGET_CONFIG, useValue: config },
    provideAppInitializer(() => {
      const instance = start(config);
      inject(DestroyRef).onDestroy(() => instance?.destroy());
    }),
  ]);
}

/** Settings as a signal, plus the runtime API, for components that want to follow user choices. */
@Injectable({ providedIn: 'root' })
export class A11yWidgetService {
  private zone = inject(NgZone);
  readonly settings = signal<Readonly<Settings> | null>(getInstance()?.get() ?? null);
  private offChange?: () => void;

  constructor() {
    const attach = (i: WidgetInstance | null) => {
      this.offChange?.();
      this.zone.run(() => this.settings.set(i?.get() ?? null));
      this.offChange = i?.on('change', (e) => this.zone.run(() => this.settings.set(e.settings)));
    };
    attach(getInstance());
    const offInstance = onInstanceChange(attach);
    inject(DestroyRef).onDestroy(() => {
      this.offChange?.();
      offInstance();
    });
  }

  open(): void {
    getInstance()?.open();
  }
  close(): void {
    getInstance()?.close();
  }
  set<K extends SettingKey>(key: K, value: Settings[K]): void {
    getInstance()?.set(key, value);
  }
  reset(): void {
    getInstance()?.reset();
  }
}

/** Alternative to provideA11yWidget for apps that prefer a component: <a11y-widget [config]="..."/>. */
@Component({ selector: 'a11y-widget', standalone: true, template: '' })
export class A11yWidgetComponent implements OnInit, OnDestroy {
  @Input() config?: UserConfig;
  private zone = inject(NgZone);
  private browser = isPlatformBrowser(inject(PLATFORM_ID));
  private instance: WidgetInstance | null = null;

  ngOnInit(): void {
    if (this.browser) this.instance = this.zone.runOutsideAngular(() => init(this.config));
  }

  ngOnDestroy(): void {
    this.instance?.destroy();
  }
}
