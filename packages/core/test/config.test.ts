import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildPageCss,
  classesFor,
  configFromDataset,
  contrastRatio,
  DEFAULT_SETTINGS,
  fontFolder,
  parseShortcut,
  resolveConfig,
  safeSelector,
  safeUrl,
} from '../src';
import type { UserConfig } from '../src';

const env = () => ({
  doc: document,
  availableLocales: ['en', 'hi'],
  scriptSrc: 'https://example.gov.in/a11yw/a11yw.js',
});
const resolve = (c: UserConfig = {}) => resolveConfig(c, env());

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

describe('resolveConfig', () => {
  it('commercial is the default preset', () => {
    const c = resolve();
    expect(c.preset).toBe('commercial');
    expect(c.languages).toEqual(['en', 'hi']);
    expect(c.features.voiceCommands).toBe(false);
    expect(c.features.readAloud).toBe(true);
    expect(c.shortcutSpec).toMatchObject({ alt: true, shift: true, code: 'KeyA' });
  });

  it('gov preset: Hindi first, UX4G theme, analytics and voice commands forced off', () => {
    const c = resolve({
      preset: 'gov',
      analytics: { endpoint: '/events' },
      features: { voiceCommands: true },
    });
    expect(c.languages).toEqual(['hi', 'en']);
    expect(c.theme.name).toBe('ux4g');
    expect(c.analytics).toBe(false);
    expect(c.features.voiceCommands).toBe(false);
  });

  it('gov preset rejects a cross-origin TTS proxy', () => {
    const c = resolve({
      preset: 'gov',
      features: {
        readAloud: { engine: 'cloud', endpoint: 'https://tts.thirdparty.example/v1/tts' },
      },
    });
    expect(c.readAloud.engine).toBe('browser');
  });

  it('commercial accepts a cloud TTS endpoint', () => {
    const c = resolve({ features: { readAloud: { engine: 'cloud', endpoint: '/tts/v1/tts' } } });
    expect(c.readAloud).toMatchObject({ engine: 'cloud' });
  });

  it('drops languages without strings', () => {
    expect(resolve({ languages: ['xx', 'hi'] }).languages).toEqual(['hi']);
    expect(
      resolve({ languages: ['te'], strings: { te: { trigger: 'యాక్సెసిబిలిటీ' } } }).languages,
    ).toEqual(['te']);
  });

  it('rejects a low-contrast or non-hex accent colour', () => {
    expect(resolve({ theme: { accent: '#ffff00' } }).theme.accent).toBe('#0b5fff');
    expect(resolve({ theme: { accent: 'red;}body{display:none' } }).theme.accent).toBe('#0b5fff');
    expect(resolve({ theme: { accent: '#004488' } }).theme.accent).toBe('#004488');
  });

  it('clamps position and radius', () => {
    const c = resolve({ position: { bottom: -50, sideOffset: 9999 }, theme: { radius: 100 } });
    expect(c.position).toMatchObject({ bottom: 0, sideOffset: 400 });
    expect(c.theme.radius).toBe(24);
  });

  it('derives the font folder from the script URL', () => {
    expect(resolve().fontBase).toBe('https://example.gov.in/a11yw/fonts/');
  });
});

describe('fontFolder', () => {
  const page = 'https://site.in/office/page.html';

  it('takes the folder next to the script, wherever the site keeps it', () => {
    expect(
      fontFolder(undefined, 'https://site.in/office/accessibility-widget/accessibility.js?2', page),
    ).toBe('https://site.in/office/accessibility-widget/fonts/');
    expect(fontFolder('/assets/fonts', 'https://site.in/x/a11yw.js', page)).toBe(
      'https://site.in/assets/fonts/',
    );
    expect(fontFolder(undefined, null, page)).toBe('https://site.in/fonts/');
  });

  it('works for a page opened from a disk, and only there uses files from a disk', () => {
    expect(
      fontFolder(
        undefined,
        'file:///C:/site/accessibility-widget/accessibility.js',
        'file:///C:/site/index.html',
      ),
    ).toBe('file:///C:/site/accessibility-widget/fonts/');
    expect(fontFolder('file:///etc/', 'https://site.in/w/a.js', page)).toBe(
      'https://site.in/w/fonts/',
    );
  });

  it('can never end the url("...") it is written into', () => {
    const folder = fontFolder(undefined, "https://site.in/my%20site%20(new)/it's/a11yw.js", page);
    expect(folder).toBe('https://site.in/my%20site%20%28new%29/it%27s/fonts/');
    expect(fontFolder('/a") format("woff2")}body{display:none', null, page)).not.toMatch(
      /["'()\s\\]/,
    );
    expect(fontFolder('javascript:alert(1)', 'data:text/javascript,x', page)).toBe(
      'https://site.in/fonts/',
    );
  });
});

describe('input safety', () => {
  it('safeUrl blocks script URLs', () => {
    const base = 'https://site.in/';
    expect(safeUrl('javascript:alert(1)', base, ['http:', 'https:'])).toBeNull();
    expect(safeUrl('data:text/html,x', base, ['http:', 'https:'])).toBeNull();
    expect(safeUrl('/accessibility', base, ['http:', 'https:'])).toBe(
      'https://site.in/accessibility',
    );
    expect(safeUrl('mailto:a11y@site.in', base, ['mailto:'])).toBe('mailto:a11y@site.in');
  });

  it('safeSelector rejects CSS injection', () => {
    expect(safeSelector('.map, #chart', document)).toBe('.map, #chart');
    expect(safeSelector('x{} body{display:none', document)).toBeUndefined();
    expect(safeSelector('@import url(x)', document)).toBeUndefined();
    expect(safeSelector('[[[', document)).toBeUndefined();
  });

  it('h() never turns a string into an inline event handler', async () => {
    const { h } = await import('../src');
    const a = h('a', { onclick: 'alert(1)' as unknown as EventListener, href: '/x' });
    expect(a.hasAttribute('onclick')).toBe(false);
  });

  it('shortcuts need a modifier', () => {
    expect(parseShortcut('A')).toBeNull();
    expect(parseShortcut('Shift+A')).toBeNull();
    expect(parseShortcut('Ctrl+Alt+7')).toMatchObject({ ctrl: true, alt: true, code: 'Digit7' });
  });
});

describe('configFromDataset', () => {
  it('data-translate names the language switch of the site, or switches the entry off', () => {
    const of = (translate: string) =>
      resolveConfig(configFromDataset({ translate } as DOMStringMap), {
        doc: document,
        availableLocales: ['en', 'hi'],
      }).translate;
    expect(of('#lang')).toBe('#lang');
    expect(of('false')).toBe(false);
    expect(of('a{color:red}')).toBeUndefined();
  });

  it('maps data attributes', () => {
    const c = configFromDataset({
      preset: 'gov',
      languages: 'hi, en',
      side: 'left',
      bottom: '80',
      statementUrl: '/a11y',
      shortcut: 'false',
      disable: 'readAloud,focusMode',
      enable: 'voiceCommands',
    });
    expect(c).toMatchObject({
      preset: 'gov',
      languages: ['hi', 'en'],
      position: { side: 'left', bottom: 80 },
      statementUrl: '/a11y',
      shortcut: false,
      features: { readAloud: false, focusMode: false, voiceCommands: true },
    });
  });

  it('links to the page that explains the widget only where one is named', () => {
    const at = (aboutUrl?: string | false) =>
      resolveConfig({ aboutUrl }, { doc: document, availableLocales: ['en'] }).aboutUrl;
    expect(at()).toBeUndefined();
    expect(at(false)).toBeUndefined();
    expect(at('javascript:alert(1)')).toBeUndefined();
    expect(at('/a/how-it-works.html')).toContain('/a/how-it-works.html');
    expect(configFromDataset({ aboutUrl: 'false' }).aboutUrl).toBe(false);
  });

  it('ignores invalid JSON in data-config', () => {
    expect(configFromDataset({ config: '{bad' })).toEqual({});
  });
});

describe('classesFor and page CSS', () => {
  it('produces no classes for defaults', () => {
    expect(classesFor(DEFAULT_SETTINGS, 'rem')).toEqual([]);
  });

  it('maps settings to classes', () => {
    const s = {
      ...DEFAULT_SETTINGS,
      textSize: 150 as const,
      lineHeight: 1.8 as const,
      contrast: 'invert' as const,
      hideImages: 'all' as const,
    };
    expect(classesFor(s, 'rem')).toEqual([
      'a11yw-text',
      'a11yw-text-150',
      'a11yw-lh-18',
      'a11yw-contrast-invert',
      'a11yw-hide-img-all',
    ]);
    expect(classesFor(s, 'zoom')).toContain('a11yw-zoom');
  });

  it('every class has rules in the page stylesheet', () => {
    const css = buildPageCss({ fontBase: '/fonts/' });
    for (const cls of [
      'a11yw-text-175',
      'a11yw-text-200',
      'a11yw-lh-2',
      'a11yw-ts-3',
      'a11yw-font-dyslexia',
      'a11yw-contrast-light',
      'a11yw-sat-mono',
      'a11yw-links',
      'a11yw-headings',
      'a11yw-cursor-white',
      'a11yw-pause',
      'a11yw-hide-img-decorative',
      'a11yw-focus-outline',
      'a11yw-read-aloud',
    ]) {
      expect(css).toContain(cls);
    }
  });

  it('page CSS never targets the widget host', () => {
    const css = buildPageCss({ fontBase: '/fonts/' });
    for (const rule of css.split('\n').filter((r) => r.includes('body *')))
      expect(rule).toContain(':not(#a11yw-host)');
  });
});

describe('contrastRatio', () => {
  it('matches WCAG reference values', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
  });
});
