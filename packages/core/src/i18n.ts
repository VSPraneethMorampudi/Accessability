export type Strings = Record<string, string>;

const RTL = new Set(['ur', 'ar', 'fa', 'he', 'sd', 'ks', 'ps']);

export function primaryLang(tag: string | null | undefined): string {
  return (tag ?? '').split('-')[0]!.toLowerCase();
}

/**
 * String lookup with English fallback and {placeholder} substitution.
 * Site owners can override any string per language (e.g. a ministry's official Hindi terms).
 */
export class I18n {
  private current: string;

  constructor(
    private locales: Record<string, Strings>,
    private overrides: Record<string, Strings> = {},
    lang = 'en',
  ) {
    this.current = lang;
  }

  get lang(): string {
    return this.current;
  }

  get dir(): 'ltr' | 'rtl' {
    return RTL.has(this.current) ? 'rtl' : 'ltr';
  }

  setLang(lang: string): void {
    this.current = lang;
  }

  has(lang: string): boolean {
    return Boolean(this.locales[lang] || this.overrides[lang]);
  }

  /** Native name of a language, for the language picker ("हिन्दी", "English"). */
  nativeName(lang: string): string {
    return (
      this.overrides[lang]?.['meta.nativeName'] ?? this.locales[lang]?.['meta.nativeName'] ?? lang
    );
  }

  t(key: string, vars?: Record<string, string | number>): string {
    const l = this.current;
    const raw =
      this.overrides[l]?.[key] ??
      this.locales[l]?.[key] ??
      this.overrides.en?.[key] ??
      this.locales.en?.[key] ??
      key;
    return vars ? raw.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`)) : raw;
  }
}

/** Picks the panel language: user override, then the page's <html lang>, then the first configured. */
export function pickLang(
  userLang: string | null,
  configLang: string,
  pageLang: string,
  languages: string[],
): string {
  const candidates = [userLang, configLang === 'auto' ? primaryLang(pageLang) : configLang];
  for (const c of candidates) if (c && languages.includes(c)) return c;
  return languages[0] ?? 'en';
}
