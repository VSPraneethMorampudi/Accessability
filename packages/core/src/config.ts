import { PROFILE_IDS } from './defaults';
import type {
  FeatureId,
  ProfileId,
  ReadAloudConfig,
  ResolvedConfig,
  ShortcutSpec,
  UserConfig,
  WidgetConfig,
} from './types';

export const ALL_FEATURES: readonly FeatureId[] = [
  'textSize',
  'lineHeight',
  'textSpacing',
  'font',
  'boldText',
  'shortLines',
  'contrast',
  'saturation',
  'colourFilter',
  'colourStrength',
  'highlightLinks',
  'highlightHeadings',
  'bigCursor',
  'pauseAnimation',
  'hideImages',
  'readingGuide',
  'focusMode',
  'textMagnifier',
  'bigTargets',
  'focusOutline',
  'readAloud',
  'pageStructure',
  'voiceCommands',
  'captions',
  'captionsBelow',
  'muteSound',
  'soundAlerts',
  'readerView',
  'skipLink',
];

/** Off unless a site owner switches it on. */
const OFF_BY_DEFAULT: readonly FeatureId[] = ['voiceCommands'];

const DEFAULT_ACCENT = '#0b5fff';
const DEFAULT_SHORTCUT = 'Alt+Shift+A';
/**
 * Theme presets. The 'ux4g' accent is a placeholder GoI blue with 8:1 contrast on white:
 * replace it with the exact primary token from the UX4G build your portal uses.
 */
const THEMES = {
  default: { accent: DEFAULT_ACCENT, radius: 12 },
  ux4g: { accent: '#0a4d9b', radius: 8 },
} as const;

const BASE: Omit<WidgetConfig, 'preset' | 'languages' | 'theme'> = {
  lang: 'auto',
  position: { side: 'right', bottom: 24, sideOffset: 24 },
  features: {},
  profiles: 'all',
  strings: {},
  shortcut: 'Alt+Shift+A',
  analytics: false,
  textSizeMode: 'auto',
  storage: 'local',
};

export const PRESETS: Record<'gov' | 'commercial', Pick<WidgetConfig, 'languages' | 'theme'>> = {
  gov: { languages: ['hi', 'en'], theme: 'ux4g' },
  commercial: { languages: ['en', 'hi'], theme: 'default' },
};

export interface ResolveEnv {
  doc: Document;
  /** src of the script tag that loaded the widget, used to find self-hosted fonts. */
  scriptSrc?: string | null;
  /** Locales bundled in this build. */
  availableLocales: string[];
}

const warn = (msg: string) => console.warn(`[a11yw] ${msg}`);

export function resolveConfig(user: UserConfig = {}, env: ResolveEnv): ResolvedConfig {
  const preset = user.preset === 'gov' ? 'gov' : 'commercial';
  const p = PRESETS[preset];
  const base = env.doc.baseURI;

  // Languages: only ones we have strings for (bundled or supplied by the site).
  const known = new Set([...env.availableLocales, ...Object.keys(user.strings ?? {})]);
  let languages = (user.languages ?? p.languages)
    .map((l) => l.toLowerCase())
    .filter((l) => known.has(l));
  if (!languages.length) languages = ['en'];

  // Features
  const features = {} as Record<FeatureId, boolean>;
  for (const f of ALL_FEATURES) features[f] = !OFF_BY_DEFAULT.includes(f);
  let readAloud: ReadAloudConfig = { engine: 'browser' };
  for (const [k, v] of Object.entries(user.features ?? {})) {
    if (!(ALL_FEATURES as string[]).includes(k)) {
      warn(`unknown feature "${k}" ignored`);
      continue;
    }
    if (k === 'readAloud' && typeof v === 'object' && v) {
      features.readAloud = true;
      readAloud = { ...readAloud, ...(v as ReadAloudConfig) };
    } else {
      features[k as FeatureId] = Boolean(v);
    }
  }
  // Browser speech recognition streams audio to the browser vendor's servers: a third-party call.
  if (preset === 'gov' && features.voiceCommands) {
    warn('gov preset: voice commands send audio to a third party and are always off');
    features.voiceCommands = false;
  }
  if (readAloud.engine === 'cloud') {
    const ep = safeUrl(readAloud.endpoint, base, ['http:', 'https:']);
    const sameOrigin = ep && new URL(ep, base).origin === new URL(base).origin;
    if (!ep) {
      warn('readAloud cloud engine needs a valid endpoint; using the browser engine');
      readAloud = { engine: 'browser' };
    } else if (preset === 'gov' && !sameOrigin) {
      warn(
        'gov preset: the TTS proxy must be self-hosted on the same origin; using the browser engine',
      );
      readAloud = { engine: 'browser' };
    } else {
      readAloud = { engine: 'cloud', endpoint: ep };
    }
  }

  // Analytics: opt-in, and never in gov mode.
  let analytics: ResolvedConfig['analytics'] = false;
  if (user.analytics && typeof user.analytics === 'object') {
    if (preset === 'gov') warn('gov preset: analytics are always off');
    else {
      const ep = safeUrl(user.analytics.endpoint, base, ['http:', 'https:']);
      if (ep) analytics = { endpoint: ep };
      else warn('analytics endpoint invalid; analytics off');
    }
  }

  return {
    preset,
    lang: user.lang ?? BASE.lang,
    languages,
    position: {
      side: user.position?.side === 'left' ? 'left' : 'right',
      bottom: clampNum(user.position?.bottom, 0, 400, BASE.position.bottom),
      sideOffset: clampNum(user.position?.sideOffset, 0, 400, BASE.position.sideOffset),
    },
    features,
    readAloud,
    profiles: resolveProfiles(user.profiles),
    theme: resolveTheme(user.theme ?? p.theme),
    strings: user.strings ?? {},
    statementUrl: safeUrl(user.statementUrl, base, ['http:', 'https:']) ?? undefined,
    reportUrl: safeUrl(user.reportUrl, base, ['http:', 'https:', 'mailto:']) ?? undefined,
    feedbackUrl: safeUrl(user.feedbackUrl, base, ['http:', 'https:', 'mailto:']) ?? undefined,
    aboutUrl: safeUrl(user.aboutUrl, base, webOrDisk(base)) ?? undefined,
    shortcut: user.shortcut === false ? false : (user.shortcut ?? BASE.shortcut),
    shortcutSpec: user.shortcut === false ? null : parseShortcut(user.shortcut ?? DEFAULT_SHORTCUT),
    analytics,
    textSizeMode: (['auto', 'rem', 'zoom'] as const).includes(user.textSizeMode as 'auto')
      ? (user.textSizeMode as ResolvedConfig['textSizeMode'])
      : 'auto',
    exclude: safeSelector(user.exclude, env.doc),
    translate:
      user.translate === false ? false : safeSelector(user.translate, env.doc, 'translate'),
    fontBase: fontFolder(user.fontBase, env.scriptSrc, base),
    storage: user.storage ?? 'local',
    nonce: user.nonce,
  };
}

function clampNum(v: unknown, min: number, max: number, dflt: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : dflt;
}

function resolveProfiles(v: UserConfig['profiles']): ResolvedConfig['profiles'] {
  if (v === false) return false;
  if (Array.isArray(v)) {
    const ok = v.filter((id): id is ProfileId => (PROFILE_IDS as readonly string[]).includes(id));
    return ok.length ? ok : false;
  }
  return 'all';
}

export const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

function resolveTheme(t: WidgetConfig['theme']): ResolvedConfig['theme'] {
  if (t === 'ux4g' || t === 'default') return { ...THEMES[t], name: t };
  let accent: string = THEMES.default.accent;
  if (t?.accent) {
    if (!HEX_RE.test(t.accent)) warn('theme.accent must be a hex colour; using the default');
    else if (contrastRatio(t.accent, '#ffffff') < 4.5)
      warn(`theme.accent ${t.accent} has under 4.5:1 contrast with white; using the default`);
    else accent = t.accent;
  }
  return { accent, radius: clampNum(t?.radius, 0, 24, THEMES.default.radius), name: 'custom' };
}

/** Accepts relative URLs and the listed protocols only. Blocks javascript:, data:, etc. */
export function safeUrl(v: unknown, base: string, protocols: string[]): string | null {
  if (typeof v !== 'string' || !v.trim()) return null;
  try {
    const u = new URL(v.trim(), base);
    return protocols.includes(u.protocol) ? u.href : null;
  } catch {
    return null;
  }
}

/** A selector list that is valid CSS and can't break out of the generated stylesheet. */
export function safeSelector(v: unknown, doc: Document, name = 'exclude'): string | undefined {
  if (typeof v !== 'string' || !v.trim()) return undefined;
  if (/[{}<>;@\\]/.test(v) || v.length > 500) {
    warn(`${name} selector rejected`);
    return undefined;
  }
  try {
    doc.createDocumentFragment().querySelector(v);
    return v.trim();
  } catch {
    warn(`${name} selector is not valid CSS`);
    return undefined;
  }
}

/** Only a page that was itself opened from a disk may use files from a disk. */
const webOrDisk = (base: string) =>
  base.startsWith('file:') ? ['http:', 'https:', 'file:'] : ['http:', 'https:'];

/** Folder of the self-hosted fonts: the one the site names, else the one next to the script. */
export function fontFolder(
  chosen: unknown,
  scriptSrc: string | null | undefined,
  base: string,
): string {
  const from = webOrDisk(base);
  const url =
    safeUrl(chosen, base, from) ??
    safeUrl('fonts/', scriptSrc || '', from) ??
    safeUrl('/fonts/', base, from) ??
    '/fonts/';
  // It is put into url("...") in CSS, so nothing in it may end that string early.
  return url
    .replace(/\/?$/, '/')
    .replace(/["'()\\\s]/g, (c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`);
}

export function parseShortcut(s: string): ShortcutSpec | null {
  const parts = s.split('+').map((p) => p.trim());
  const key = parts.pop();
  if (!key) return null;
  const mods = parts.map((m) => m.toLowerCase());
  let code: string;
  if (/^[a-z]$/i.test(key)) code = `Key${key.toUpperCase()}`;
  else if (/^[0-9]$/.test(key)) code = `Digit${key}`;
  else {
    warn(`shortcut "${s}" not supported; use modifiers + a letter or digit`);
    return null;
  }
  const spec: ShortcutSpec = {
    alt: mods.includes('alt') || mods.includes('option'),
    shift: mods.includes('shift'),
    ctrl: mods.includes('ctrl') || mods.includes('control'),
    meta: mods.includes('meta') || mods.includes('cmd'),
    code,
    label: s,
  };
  if (!spec.alt && !spec.ctrl && !spec.meta) {
    warn('shortcut needs Alt, Ctrl or Meta so it never steals typing');
    return null;
  }
  return spec;
}

export function matchesShortcut(e: KeyboardEvent, s: ShortcutSpec): boolean {
  return (
    e.code === s.code &&
    e.altKey === s.alt &&
    e.shiftKey === s.shift &&
    e.ctrlKey === s.ctrl &&
    e.metaKey === s.meta
  );
}

/** Reads `data-*` attributes from the script tag into a UserConfig. */
export function configFromDataset(ds: DOMStringMap): UserConfig {
  let cfg: UserConfig = {};
  if (ds.config) {
    try {
      cfg = JSON.parse(ds.config) as UserConfig;
    } catch {
      warn('data-config is not valid JSON; ignored');
    }
  }
  const list = (v?: string) =>
    v
      ? v
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean)
      : undefined;
  const num = (v?: string) => (v !== undefined && v !== '' && !isNaN(+v) ? +v : undefined);

  if (ds.preset) cfg.preset = ds.preset as UserConfig['preset'];
  if (ds.lang) cfg.lang = ds.lang;
  if (ds.languages) cfg.languages = list(ds.languages);
  if (ds.side || ds.bottom || ds.sideOffset) {
    cfg.position = {
      ...cfg.position,
      ...(ds.side && { side: ds.side as 'left' | 'right' }),
      ...(num(ds.bottom) !== undefined && { bottom: num(ds.bottom) }),
      ...(num(ds.sideOffset) !== undefined && { sideOffset: num(ds.sideOffset) }),
    };
  }
  if (ds.theme === 'ux4g' || ds.theme === 'default') cfg.theme = ds.theme;
  if (ds.accent || ds.radius) cfg.theme = { accent: ds.accent, radius: num(ds.radius) };
  if (ds.statementUrl) cfg.statementUrl = ds.statementUrl;
  if (ds.reportUrl) cfg.reportUrl = ds.reportUrl;
  if (ds.feedbackUrl) cfg.feedbackUrl = ds.feedbackUrl;
  if (ds.aboutUrl) cfg.aboutUrl = ds.aboutUrl === 'false' ? false : ds.aboutUrl;
  if (ds.shortcut) cfg.shortcut = ds.shortcut === 'false' ? false : ds.shortcut;
  if (ds.analyticsEndpoint) cfg.analytics = { endpoint: ds.analyticsEndpoint };
  if (ds.textSizeMode) cfg.textSizeMode = ds.textSizeMode as UserConfig['textSizeMode'];
  if (ds.exclude) cfg.exclude = ds.exclude;
  if (ds.translate) cfg.translate = ds.translate === 'false' ? false : ds.translate;
  if (ds.fontBase) cfg.fontBase = ds.fontBase;
  if (ds.storage === 'memory') cfg.storage = 'memory';
  if (ds.nonce) cfg.nonce = ds.nonce;
  if (ds.profiles)
    cfg.profiles = ds.profiles === 'false' ? false : (list(ds.profiles) as ProfileId[]);
  const features: WidgetConfig['features'] = { ...cfg.features };
  list(ds.disable)?.forEach((f) => ((features as Record<string, boolean>)[f] = false));
  list(ds.enable)?.forEach((f) => ((features as Record<string, boolean>)[f] = true));
  if (ds.ttsEndpoint) features.readAloud = { engine: 'cloud', endpoint: ds.ttsEndpoint };
  if (Object.keys(features).length) cfg.features = features;
  return cfg;
}

// --- colour contrast (WCAG 2.x relative luminance) ---------------------------------------------

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string): number {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.replace(/./g, (c) => c + c);
  const n = parseInt(h, 16);
  return (
    0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
  );
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
