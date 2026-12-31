/**
 * Public types for the widget. Everything a site owner or a feature module touches is typed here,
 * so the config API and the saved-settings format have one source of truth.
 */

export type TextSize = 100 | 125 | 150 | 175 | 200;
export type LineHeight = 0 | 1.5 | 1.8 | 2;
export type TextSpacing = 0 | 1 | 2 | 3;
export type FontChoice = 'off' | 'readable' | 'dyslexia';
/** Page colours. 'peach' is the warm background that helped readers most in Rello & Bigham (2017). */
export type ContrastMode = 'off' | 'dark' | 'light' | 'peach' | 'invert';
export type SaturationMode = 'off' | 'low' | 'high' | 'mono';
export type CursorMode = 'off' | 'black' | 'white';
export type GuideMode = 'off' | 'bar' | 'mask';
export type HideImagesMode = 'off' | 'decorative' | 'all';
export type TtsRate = 0.75 | 1 | 1.25 | 1.5;
/** Colour-vision correction filters (shift colours a person can't tell apart into ones they can). */
export type ColourFilter = 'off' | 'protanopia' | 'deuteranopia' | 'tritanopia';
/** How strongly the colour-blind filter corrects: full (colour-blind) or mild (colour-weak). */
export type ColourStrength = 'full' | 'mild';
export type CaptionStyle = 'off' | 'large' | 'yellow' | 'xl';

export type ProfileId =
  | 'lowVision'
  | 'screenReader'
  | 'senior'
  | 'dyslexia'
  | 'adhd'
  | 'motor'
  | 'seizure'
  | 'colourBlind';

/** The saved settings object. Persisted as JSON under STORAGE_KEY. */
export interface Settings {
  /** Schema version. Bumped only with a migration in migrations.ts. */
  v: number;
  profile: ProfileId | null;
  textSize: TextSize;
  lineHeight: LineHeight;
  textSpacing: TextSpacing;
  font: FontChoice;
  /** Every letter a little thicker. */
  boldText: boolean;
  /** Lines of about 65 characters, lined up at the start edge (WCAG 1.4.8). */
  shortLines: boolean;
  contrast: ContrastMode;
  saturation: SaturationMode;
  colourFilter: ColourFilter;
  colourStrength: ColourStrength;
  highlightLinks: boolean;
  highlightHeadings: boolean;
  bigCursor: CursorMode;
  pauseAnimation: boolean;
  hideImages: HideImagesMode;
  readingGuide: GuideMode;
  focusMode: boolean;
  textMagnifier: boolean;
  /** Buttons, menu links and form fields at least 48px tall. */
  bigTargets: boolean;
  focusOutline: boolean;
  readAloud: boolean;
  ttsRate: TtsRate;
  voiceCommands: boolean;
  captions: CaptionStyle;
  /** Captions under the picture, where they cover nothing of it. Switches them on, too. */
  captionsBelow: boolean;
  muteSound: boolean;
  soundAlerts: boolean;
  /** User's language override for the panel; null = follow the page. */
  lang: string | null;
  /** The visitor hid the button: true until the next visit, 'always' for good. */
  hidden: boolean | 'always';
  /** Side of the screen the visitor moved the button and panel to; null = where the site put them. */
  side: 'left' | 'right' | null;
}

/** Settings that change the page. Meta settings (profile, lang, hidden, side, ttsRate) are excluded. */
export type FeatureKey =
  | 'textSize'
  | 'lineHeight'
  | 'textSpacing'
  | 'font'
  | 'boldText'
  | 'shortLines'
  | 'contrast'
  | 'saturation'
  | 'colourFilter'
  | 'colourStrength'
  | 'highlightLinks'
  | 'highlightHeadings'
  | 'bigCursor'
  | 'pauseAnimation'
  | 'hideImages'
  | 'readingGuide'
  | 'focusMode'
  | 'textMagnifier'
  | 'bigTargets'
  | 'focusOutline'
  | 'readAloud'
  | 'voiceCommands'
  | 'captions'
  | 'captionsBelow'
  | 'muteSound'
  | 'soundAlerts';

/** Feature ids a site owner can switch on/off. pageStructure is an action, not a setting. */
export type FeatureId = FeatureKey | 'pageStructure' | 'readerView' | 'skipLink';

export type SettingKey = Exclude<keyof Settings, 'v'>;

export type Preset = 'gov' | 'commercial';
export type TextSizeMode = 'auto' | 'rem' | 'zoom';

export interface StorageAdapter {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
  /** Called when another tab or native layer changes the value. Returns an unsubscribe. */
  subscribe?(key: string, cb: (value: string | null) => void): () => void;
}

export interface ReadAloudConfig {
  /** 'browser' uses the Web Speech API (free, offline, private). 'cloud' calls YOUR proxy. */
  engine: 'browser' | 'cloud';
  /** Required for 'cloud': the site owner's own proxy, e.g. '/a11yw-tts/v1/tts'. */
  endpoint?: string;
}

export interface ThemeConfig {
  /** Hex colour. Must give at least 4.5:1 against white; the widget checks and falls back if not. */
  accent?: string;
  /** Corner radius in px, 0–24. */
  radius?: number;
}

export interface PositionConfig {
  side: 'left' | 'right';
  /** px from the bottom of the viewport. */
  bottom: number;
  /** px from the chosen side. */
  sideOffset: number;
}

export interface WidgetConfig {
  preset: Preset;
  lang: 'auto' | string;
  languages: string[];
  position: PositionConfig;
  features: Partial<Record<Exclude<FeatureId, 'readAloud'>, boolean>> & {
    readAloud?: boolean | ReadAloudConfig;
  };
  profiles: 'all' | ProfileId[] | false;
  theme: 'default' | 'ux4g' | ThemeConfig;
  strings: Record<string, Record<string, string>>;
  statementUrl?: string;
  reportUrl?: string;
  /** Where visitors can tell the site how the accessibility options work for them. */
  feedbackUrl?: string;
  /**
   * The page that says how the widget works and why, linked at the end of the Main tab. accessibility.js
   * uses the one in its own folder. false: no link.
   */
  aboutUrl?: string | false;
  shortcut: string | false;
  /** Opt-in, anonymous counts only. Always forced off in the gov preset. */
  analytics: false | { endpoint: string };
  textSizeMode: TextSizeMode;
  /** CSS selector list of page regions the colour and image controls must leave alone (maps, charts). */
  exclude?: string;
  /**
   * CSS selector of the page's own language switch, for "Change page language" in the panel. Bhashini's
   * button is found without it. false: never offer it.
   */
  translate?: string | false;
  /** Folder where the font files are self-hosted. Defaults to '<script folder>/fonts/'. */
  fontBase?: string;
  storage: 'local' | 'memory' | StorageAdapter;
  /** CSP nonce, used only by the <style> fallback on browsers without constructable stylesheets. */
  nonce?: string;
}

/** What init() accepts: every field optional, deep-merged over the preset. */
export type UserConfig = Partial<Omit<WidgetConfig, 'position' | 'features'>> & {
  position?: Partial<PositionConfig>;
  features?: WidgetConfig['features'];
};

/** Config after presets, validation and defaults. Feature flags are fully resolved. */
export interface ResolvedConfig extends Omit<WidgetConfig, 'features' | 'theme'> {
  features: Record<FeatureId, boolean>;
  readAloud: ReadAloudConfig;
  theme: { accent: string; radius: number; name: 'default' | 'ux4g' | 'custom' };
  shortcutSpec: ShortcutSpec | null;
}

export interface ShortcutSpec {
  alt: boolean;
  shift: boolean;
  ctrl: boolean;
  meta: boolean;
  /** KeyboardEvent.code, e.g. 'KeyA'. Matching on code keeps Alt+Shift+A working on macOS. */
  code: string;
  label: string;
}

export type ChangeSource = 'user' | 'profile' | 'reset' | 'undo' | 'sync' | 'init' | 'api';

export interface ChangeEvent {
  settings: Readonly<Settings>;
  changed: SettingKey[];
  source: ChangeSource;
}

export type Listener<T> = (payload: T) => void;

export interface WidgetEvents {
  change: ChangeEvent;
  open: void;
  close: void;
  destroy: void;
}

/** The runtime API returned by init() and exposed as window.A11yWidget. */
export interface WidgetInstance {
  /** Opens the panel, on one tab if given: main, text, colour, reading, audio or navigation. */
  open(tab?: string): void;
  close(): void;
  get(): Readonly<Settings>;
  set<K extends SettingKey>(key: K, value: Settings[K]): void;
  reset(): void;
  on<E extends keyof WidgetEvents>(event: E, fn: Listener<WidgetEvents[E]>): () => void;
  destroy(): void;
  readonly config: Readonly<ResolvedConfig>;
}

/** Everything a feature module may use. Modules never import the UI or each other. */
export interface HostContext {
  doc: Document;
  win: Window & typeof globalThis;
  root: HTMLElement;
  config: Readonly<ResolvedConfig>;
  /** Container inside the widget's shadow root for overlays (reading guide, magnifier...). */
  overlay: HTMLElement;
  settings(): Readonly<Settings>;
  t(key: string, vars?: Record<string, string | number>): string;
  lang(): string;
  announce(message: string): void;
  /**
   * A problem the user must know about (for example no voice to read with): shown on screen AND
   * announced. Announce-only messages are invisible to sighted users, who then just get silence.
   */
  alert(message: string): void;
  /** Shared, throttled MutationObserver. Active only while at least one subscriber exists. */
  observe(cb: (added: Element[]) => void): () => void;
  /** True for the widget host or anything the widget inserted into the page. */
  isWidgetNode(node: Node | null): boolean;
  /** Set / clear a CSS custom property on :root without touching the page's style attribute. */
  setVar(name: string, value: string | null): void;
  /** Page-level actions the UI registers (open panel, read page...). Used by voice commands. */
  actions: WidgetActions;
}

export interface WidgetActions {
  open(): void;
  close(): void;
  readPage(): void;
  stopReading(): void;
}

/**
 * The contract every control implements. remove() must return the page to exactly
 * its state before apply(); that is enforced by an automated test for every module.
 */
export interface FeatureModule<V = unknown> {
  id: FeatureKey;
  group: 'text' | 'colour' | 'reading' | 'audio' | 'navigation';
  levels?: readonly V[];
  apply(value: V, ctx: HostContext): void;
  remove(ctx: HostContext): void;
  onDomChange?(added: Element[], ctx: HostContext): void;
  conflictsWith?: FeatureKey[];
}

/** A module, or a lazy loader for one, so a site that disables a feature never downloads it. */
export type ModuleSource = FeatureModule<any> | (() => Promise<FeatureModule<any>>);
