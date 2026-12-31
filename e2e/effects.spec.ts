import type { Page } from '@playwright/test';
import { expect, host, panel, saved, test, trigger } from './fixtures';

/*
 * One test per setting: what it is named for happens on the page, is measured there, and is gone again
 * afterwards. The settings are set through the widget's API; that the panel sets them is tested once,
 * for all of them, at the end.
 */

const URL = '/e2e/everything.html';
type Api = { getInstance(): { set(k: string, v: unknown): void; reset(): void } | null };

async function open(page: Page): Promise<void> {
  await page.goto(URL);
  await expect(trigger(page)).toBeVisible();
}
const set = (page: Page, settings: Record<string, unknown>) =>
  page.evaluate((s) => {
    const w = (window as unknown as { A11yWidget: Api }).A11yWidget.getInstance()!;
    for (const [k, v] of Object.entries(s)) w.set(k, v);
  }, settings);
const reset = (page: Page) =>
  page.evaluate(() => (window as unknown as { A11yWidget: Api }).A11yWidget.getInstance()!.reset());
const css = (page: Page, sel: string, prop: string) =>
  page
    .locator(sel)
    .first()
    .evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);
const size = async (page: Page, sel: string) => (await page.locator(sel).first().boundingBox())!;
/** How tall a line of text is drawn, whichever way it was made bigger. */
const drawn = (page: Page, sel: string) =>
  page
    .locator(sel)
    .first()
    .evaluate((el) => {
      const r = document.createRange();
      r.selectNodeContents(el);
      return r.getClientRects()[0]!.height;
    });
const part = (page: Page, name: string) => host(page).locator(`[data-part="${name}"]`);

test.describe('text', () => {
  test('bigger text, bolder text and shorter lines', async ({ page }) => {
    await open(page);
    const before = await drawn(page, '#rem');
    await set(page, { textSize: 200 });
    const grown = async () => (await drawn(page, '#rem')) / before;
    await expect.poll(grown).toBeGreaterThan(1.85);
    expect(await grown()).toBeLessThan(2.2);
    await reset(page);
    await expect.poll(grown).toBeCloseTo(1, 2);

    // Bolder, and not one line breaks elsewhere.
    const tall = await page.evaluate(() => document.documentElement.scrollHeight);
    await set(page, { boldText: true });
    for (const sel of ['#rem', '#px', '#hindi', 'h1', '#btn', '#tiny'])
      expect(parseFloat(await css(page, sel, '-webkit-text-stroke-width')), sel).toBeGreaterThan(
        0.3,
      );
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(tall);

    await set(page, { shortLines: true });
    await expect(page.locator('#justified')).toHaveCSS('text-align', 'start');
    expect((await size(page, '#rem')).width).toBeLessThan(620);
  });

  test('line height and spacing; joined letters stay together', async ({ page }) => {
    await open(page);
    await set(page, { lineHeight: 2, textSpacing: 3 });
    await expect(page.locator('#rem')).toHaveCSS('line-height', '32px');
    await expect(page.locator('#px')).toHaveCSS('line-height', '28px');
    // WCAG 1.4.12: letters 0.12 em, words 0.16 em, 2 em after paragraphs.
    expect(parseFloat(await css(page, '#rem', 'letter-spacing'))).toBeCloseTo(1.92, 2);
    expect(parseFloat(await css(page, '#rem', 'word-spacing'))).toBeCloseTo(2.56, 2);
    await expect(page.locator('#rem')).toHaveCSS('margin-bottom', '32px');
    expect(await css(page, '#hindi', 'letter-spacing')).toMatch(/^(normal|0px)$/);
    expect(parseFloat(await css(page, '#hindi', 'word-spacing'))).toBeCloseTo(2.56, 2);
  });

  for (const [font, family] of [
    ['readable', 'A11yW Atkinson'],
    ['dyslexia', 'A11yW OpenDyslexic'],
  ])
    test(`font "${font}" is loaded and used, and leaves icons and code alone`, async ({ page }) => {
      await open(page);
      const width = (await size(page, '#inline')).width;
      await set(page, { font });
      expect(await css(page, '#rem', 'font-family')).toContain(family);
      await expect
        .poll(
          () =>
            page.evaluate(
              (f) => [...document.fonts].some((x) => x.family.includes(f) && x.status === 'loaded'),
              family!,
            ),
          { timeout: 15_000 },
        )
        .toBe(true);
      await expect.poll(async () => (await size(page, '#inline')).width).not.toBe(width);
      expect(await css(page, '#icon', 'font-family')).toContain('Icon font of the site');
      expect(await css(page, '#code', 'font-family')).not.toContain(family);
    });

  test('text magnifier shows what is pointed at or has the focus; Escape hides it', async ({
    page,
    hasTouch,
    browserName,
  }) => {
    await open(page);
    await set(page, { textMagnifier: true });
    const tip = part(page, 'magnifier');
    const p = page.locator('#linked');
    if (hasTouch) await p.tap({ position: { x: 5, y: 5 } });
    else await p.hover({ position: { x: 5, y: 5 } });
    await expect(tip).toBeVisible();
    await expect(tip).toHaveText('Read the advice for farmers as well.');
    expect((await tip.boundingBox())!.height).toBeGreaterThan(50);
    await page.keyboard.press('Escape');
    await expect(tip).toBeHidden();
    if (browserName !== 'webkit') {
      await page.locator('#btn').focus();
      await expect(tip).toHaveText('Apply now');
    }
    await set(page, { textMagnifier: false });
    await expect(tip).toHaveCount(0);
  });
});

test.describe('colours', () => {
  const lum = (c: string) => {
    const [r, g, b] = c.match(/[\d.]+/g)!.map((v) => {
      const x = +v / 255;
      return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  for (const contrast of ['dark', 'light', 'peach'])
    test(`page colours "${contrast}": every text is easy to read`, async ({ page }) => {
      await open(page);
      await set(page, { contrast });
      for (const sel of [
        '#rem',
        '#card',
        '#card strong',
        '#inline',
        '#red',
        '#banner',
        '#btn',
        '#tiny',
        'header a',
        '#name',
      ]) {
        const ratio = async () => {
          const [fg, bg] = [
            await css(page, sel, 'color'),
            await css(page, sel, 'background-color'),
          ];
          const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x) as [number, number];
          return (a + 0.05) / (b + 0.05);
        };
        // Asked again for a while: one button takes two seconds to change its colour.
        await expect.poll(ratio, { message: sel }).toBeGreaterThanOrEqual(7);
        expect(await css(page, sel, 'background-image'), sel).toBe('none');
      }
      // The excluded map keeps its own.
      await expect(page.locator('.map')).toHaveCSS('background-color', 'rgb(139, 195, 74)');
    });

  /** The colour of one point of an element, as it is on the screen. */
  async function seen(page: Page, sel: string, dx = 3, dy = 3): Promise<number[]> {
    const el = page.locator(sel).first();
    await el.scrollIntoViewIfNeeded();
    // Until two in a row are the same: on the phone, the first can still show the page while it scrolls.
    let shot = '';
    await expect
      .poll(async () => {
        const last = shot;
        shot = (await el.screenshot()).toString('base64');
        return shot === last;
      })
      .toBe(true);
    return page.evaluate(
      async ([data, x, y]) => {
        const img = new Image();
        img.src = `data:image/png;base64,${data}`;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const g = c.getContext('2d')!;
        g.drawImage(img, 0, 0);
        return [...g.getImageData(x, y, 1, 1).data].slice(0, 3);
      },
      [shot, dx, dy] as const,
    );
  }

  const noPictures = 'Safari can take no pictures of a page with strict security headers here';

  test('inverted: the page turns dark, pictures and the map stay as they are', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === 'webkit', noPictures);
    await open(page);
    const photo = await seen(page, '#photo', 40, 40);
    const map = await seen(page, '.map', 60, 60);
    await set(page, { contrast: 'invert' });
    expect(Math.max(...(await seen(page, '#rem', 1, 1)))).toBeLessThan(40);
    const near = (a: number[], b: number[], text: string) =>
      a.forEach((v, i) => expect(Math.abs(v - b[i]!), `${text}: ${a} and ${b}`).toBeLessThan(26));
    near(await seen(page, '#photo', 40, 40), photo, 'photo');
    near(await seen(page, '.map', 60, 60), map, 'map');
  });

  test('less, more and no colour', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', noPictures);
    await open(page);
    const chroma = (c: number[]) => Math.max(...c) - Math.min(...c);
    const own = chroma(await seen(page, '#green'));
    await set(page, { saturation: 'mono' });
    expect(chroma(await seen(page, '#green'))).toBeLessThan(4);
    await set(page, { saturation: 'low' });
    expect(chroma(await seen(page, '#green'))).toBeLessThan(own * 0.7);
    await set(page, { saturation: 'high' });
    expect(chroma(await seen(page, '#green'))).toBeGreaterThan(own * 1.15);
  });

  test('colour filters: red and green get further apart for colour-blind eyes', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === 'webkit', noPictures);
    await open(page);
    // Machado et al. 2009, full strength, in linear light.
    const SIM: Record<string, number[]> = {
      protanopia: [
        0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998,
      ],
      deuteranopia: [
        0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881,
      ],
    };
    const lin = (v: number) =>
      v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4;
    const lab = (c: number[], m: number[]) => {
      const l = c.map(lin);
      const s = [0, 3, 6].map((r) =>
        Math.max(0, m[r]! * l[0]! + m[r + 1]! * l[1]! + m[r + 2]! * l[2]!),
      );
      const x = [
        0.4122 * s[0]! + 0.5363 * s[1]! + 0.0514 * s[2]!,
        0.2119 * s[0]! + 0.6807 * s[1]! + 0.1074 * s[2]!,
        0.0883 * s[0]! + 0.2817 * s[1]! + 0.63 * s[2]!,
      ].map(Math.cbrt) as [number, number, number];
      return [
        0.2105 * x[0] + 0.7936 * x[1] - 0.0041 * x[2],
        1.978 * x[0] - 2.4286 * x[1] + 0.4506 * x[2],
        0.0259 * x[0] + 0.7828 * x[1] - 0.8087 * x[2],
      ];
    };
    const apart = async (m: number[]) => {
      const [a, b] = [lab(await seen(page, '#red'), m), lab(await seen(page, '#green'), m)];
      return Math.hypot(...a.map((v, i) => v - b[i]!));
    };
    for (const [kind, m] of Object.entries(SIM)) {
      await set(page, { colourFilter: 'off' });
      const without = await apart(m);
      await set(page, { colourFilter: kind, colourStrength: 'full' });
      await expect(page.locator('svg[data-a11yw="filters"]')).toHaveCount(1);
      const full = await apart(m);
      expect(full, kind).toBeGreaterThan(without * 1.2);
      await set(page, { colourStrength: 'mild' });
      const mild = await apart(m);
      expect(mild).toBeGreaterThan(without);
      expect(mild).toBeLessThan(full);
    }
  });

  test('links are underlined, headings are framed', async ({ page }) => {
    await open(page);
    await set(page, { highlightLinks: true, highlightHeadings: true });
    await expect(page.locator('header a').first()).toHaveCSS('text-decoration-line', 'underline');
    await expect(page.locator('h2').first()).toHaveCSS('outline-style', 'dashed');
    await expect(page.locator('#rem')).toHaveCSS('outline-style', 'none');
  });
});

test.describe('reading', () => {
  test('line guide sits around the line, mask leaves it clear, also for the keyboard', async ({
    page,
    hasTouch,
    browserName,
  }) => {
    await open(page);
    await set(page, { readingGuide: 'bar' });
    const p = await size(page, '#rem');
    if (hasTouch) await page.touchscreen.tap(p.x + 30, p.y + 10);
    else await page.mouse.move(p.x + 30, p.y + 10);
    const bar = part(page, 'guide-bar');
    await expect
      .poll(async () => {
        const b = (await bar.boundingBox())!;
        return b.y <= p.y + 10 && b.y + b.height >= p.y + 10 && b.height < 60;
      })
      .toBe(true);
    await set(page, { readingGuide: 'mask' });
    if (browserName !== 'webkit') {
      await page.locator('#btn').focus();
      const shades = part(page, 'guide-mask');
      await expect
        .poll(async () => {
          const b = await size(page, '#btn');
          const [above, below] = [
            (await shades.nth(0).boundingBox())!,
            (await shades.nth(1).boundingBox())!,
          ];
          return above.y + above.height <= b.y + b.height / 2 && below.y >= b.y + b.height / 2;
        })
        .toBe(true);
    }
    await set(page, { readingGuide: 'off' });
    await expect(part(page, 'guide-mask')).toHaveCount(0);
  });

  test('focus mode darkens all but one block, and takes over from the guide', async ({
    page,
    hasTouch,
  }) => {
    await open(page);
    await set(page, { readingGuide: 'mask' });
    await expect(part(page, 'guide-mask')).toHaveCount(2);
    await set(page, { focusMode: true });
    await expect(part(page, 'guide-mask')).toHaveCount(0);
    const p = await size(page, '#rem');
    if (hasTouch) await page.touchscreen.tap(p.x + 30, p.y + 10);
    else await page.mouse.move(p.x + 30, p.y + 10);
    const spot = part(page, 'focus-spot');
    await expect
      .poll(async () => Math.round((await spot.boundingBox())!.y))
      .toBe(Math.round(p.y - 8));
    // Nothing is in the way of a press.
    await page.locator('#btn').click();
    await expect(page.locator('#out')).toHaveText('Applied');
  });

  /** Everything that moves by itself, by name. */
  async function moving(page: Page): Promise<string[]> {
    const look = () =>
      page.evaluate(() => {
        const at = (id: string) => {
          const r = document.getElementById(id)!.getBoundingClientRect();
          return `${r.x},${r.y}`;
        };
        const film = document.getElementById('background') as HTMLVideoElement;
        const smil = document.getElementById('smil') as unknown as SVGSVGElement;
        return {
          css: at('spin'),
          script: at('script-loop'),
          later: at('end'),
          film: String(film.currentTime),
          smil: String(smil.getCurrentTime()),
          gif: String(document.getElementById('gif')!.getBoundingClientRect().width > 1),
        };
      });
    const a = await look();
    await page.waitForTimeout(400);
    const b = await look();
    const names = (Object.keys(a) as (keyof typeof a)[]).filter(
      (k) => k !== 'gif' && a[k] !== b[k],
    );
    // Its clock goes on although it can't play and says that it is paused.
    if (await page.locator('#background').evaluate((v: HTMLVideoElement) => v.paused))
      names.splice(names.indexOf('film') >>> 0, 1);
    return b.gif === 'true' ? [...names, 'gif'] : names;
  }

  test('stop moving things: all of them, now and later, and they start again', async ({
    page,
    browserName,
  }) => {
    await open(page);
    // Browsers play such a film only while it is in view.
    const see = () => page.locator('#background').scrollIntoViewIfNeeded();
    await see();
    // Playwright's Safari engine for Windows can't open it, and then never starts the SVG either.
    const film = browserName === 'webkit' ? [] : ['film'];
    const svg = browserName === 'webkit' ? [] : ['smil'];
    await expect.poll(() => moving(page)).toEqual(['css', 'script', ...film, ...svg, 'gif']);
    await set(page, { pauseAnimation: true });
    await expect.poll(() => moving(page)).toEqual([]);
    // What was fading in is there, not stuck half way or left out.
    await expect(page.locator('#fade')).toHaveCSS('opacity', '1');
    await expect(page.locator('#script-fade')).toHaveCSS('opacity', '1');
    await page.evaluate(() => (window as unknown as { moveLater(): void }).moveLater());
    expect(await moving(page)).toEqual([]);
    // A still picture is in the place of the moving one, equally large.
    const still = await size(page, 'canvas[data-a11yw="gif"]');
    expect([still.width, still.height]).toEqual([60, 60]);

    await set(page, { pauseAnimation: false });
    await expect
      .poll(() => moving(page))
      .toEqual(['css', 'script', 'later', ...film, ...svg, 'gif']);
  });

  test('stop moving things: also what starts by itself on the next page; a pressed film plays', async ({
    page,
    browserName,
  }) => {
    await saved(page, { pauseAnimation: true });
    await open(page);
    await page.locator('#background').scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    expect(await moving(page)).toEqual([]);
    if (browserName === 'webkit') return;
    // The visitor's own choice counts for more.
    await page.locator('#after-film').click();
    await page.locator('#film').evaluate((v: HTMLVideoElement) => {
      v.muted = true;
      return v.play();
    });
    await page.waitForTimeout(300);
    expect(await page.locator('#film').evaluate((v: HTMLVideoElement) => v.paused)).toBe(false);
  });

  test('hide pictures: decoration only, or all with their description', async ({ page }) => {
    await open(page);
    const wide = async (sel: string) => (await size(page, sel)).width;
    await set(page, { hideImages: 'decorative' });
    expect(await wide('#decor')).toBeLessThan(2);
    expect(await wide('#photo')).toBeGreaterThan(300);
    await expect(page.locator('#banner')).toHaveCSS('background-image', 'none');
    await set(page, { hideImages: 'all' });
    expect(await wide('#photo')).toBeLessThan(2);
    await expect(
      page.locator('#photo + *, [data-a11yw="alt"]').filter({ hasText: 'A flooded street' }),
    ).toBeVisible();
    // Screen readers still get the picture, once.
    await expect(page.getByRole('img', { name: 'A flooded street' })).toHaveCount(1);
    expect(await wide('.map')).toBeGreaterThan(100);
    await set(page, { hideImages: 'off' });
    await expect(page.locator('[data-a11yw="alt"]')).toHaveCount(0);
    expect(await wide('#photo')).toBeGreaterThan(300);
  });
});

test.describe('sound', () => {
  const muted = (page: Page) =>
    page.evaluate(() => ({
      siren: (document.getElementById('siren') as HTMLAudioElement).muted,
      film: (document.getElementById('film') as HTMLVideoElement).muted,
      background: (document.getElementById('background') as HTMLVideoElement).muted,
      beep: (window as unknown as { beep?: HTMLAudioElement }).beep?.muted,
    }));

  test('no sound: films, players and what a script plays; only what we muted is unmuted', async ({
    page,
  }) => {
    await open(page);
    await set(page, { muteSound: true });
    await expect.poll(async () => (await muted(page)).siren).toBe(true);
    await page.locator('#beep').click();
    expect(await muted(page)).toEqual({ siren: true, film: true, background: true, beep: true });
    await set(page, { muteSound: false });
    expect(await muted(page)).toEqual({ siren: false, film: false, background: true, beep: false });
  });

  test('sound alerts: also for what a script plays; silent films are not announced', async ({
    page,
  }) => {
    await open(page);
    await set(page, { soundAlerts: true });
    await page.locator('#background').scrollIntoViewIfNeeded();
    const bar = host(page).locator('.toast[part="alert"]');
    await page.waitForTimeout(1200);
    await expect(bar).toBeHidden(); // the silent film in the background is no sound
    await page.locator('#beep').click();
    await expect(bar).toContainText('siren-3.wav');
  });

  test('captions: on, in the chosen look, and as they were afterwards', async ({ page }) => {
    await open(page);
    const modes = () =>
      page
        .locator('#film')
        .evaluate((v: HTMLVideoElement) => [...v.textTracks].map((t) => t.mode).join());
    expect(await modes()).toBe('disabled,disabled');
    await set(page, { captions: 'yellow' });
    await expect.poll(modes).toBe('disabled,showing');
    await set(page, { captions: 'off' });
    expect(await modes()).toBe('disabled,disabled');
  });
});

test.describe('captions below the picture', () => {
  test.skip(({ browserName }) => browserName === 'webkit', 'This Safari can not play the film');
  const film = (page: Page) => page.locator('#film');
  const modes = (page: Page) =>
    film(page).evaluate((v: HTMLVideoElement) => [...v.textTracks].map((t) => t.mode).join());
  const mode = (page: Page, lang: string, to: TextTrackMode) =>
    film(page).evaluate(
      (v: HTMLVideoElement, [l, m]) => {
        [...v.textTracks].find((t) => t.language === l)!.mode = m;
      },
      [lang, to] as const,
    );
  async function play(page: Page): Promise<void> {
    await open(page);
    await film(page).scrollIntoViewIfNeeded();
    await film(page).evaluate(async (v: HTMLVideoElement) => {
      v.muted = true;
      v.loop = true;
      await v.play();
    });
  }
  const box = (page: Page) => part(page, 'captions');

  test('stand under the film, stay on the screen, and go with it', async ({ page }) => {
    await play(page);
    await set(page, { captionsBelow: true });
    await expect(box(page)).toHaveText('The river has passed the danger mark.');
    expect(await modes(page)).toBe('disabled,hidden'); // it runs, but is not drawn on the picture
    const under = async () => {
      const [v, b] = [await size(page, '#film'), (await box(page).boundingBox())!];
      return b.y - (v.y + v.height);
    };
    // The middle of the window, so that there is room under the film.
    await film(page).evaluate((v) => v.scrollIntoView({ block: 'center' }));
    await expect.poll(under).toBeCloseTo(6, 0);
    expect(parseFloat(await box(page).evaluate((e) => getComputedStyle(e).fontSize))).toBe(18);

    // The end of the film is under the edge of the window: the words are at the edge.
    await film(page).evaluate((v) =>
      scrollBy(0, v.getBoundingClientRect().top - (innerHeight - 60)),
    );
    const low = async () => {
      const b = (await box(page).boundingBox())!;
      return b.y >= 0 && b.y + b.height <= page.viewportSize()!.height;
    };
    await expect.poll(low).toBe(true);
    // The film is out of sight: so are the words.
    await page.evaluate(() => scrollTo(0, 0));
    await expect(box(page)).toHaveCount(0);

    await set(page, { captionsBelow: false });
    expect(await modes(page)).toBe('disabled,disabled');
  });

  test('take the look and size that were chosen, and never lie under our button', async ({
    page,
  }) => {
    await play(page);
    await set(page, { captionsBelow: true, captions: 'yellow', textSize: 150 });
    await film(page).scrollIntoViewIfNeeded();
    await expect(box(page)).toHaveCSS('color', 'rgb(255, 235, 59)');
    expect(
      parseFloat(await box(page).evaluate((e) => getComputedStyle(e).fontSize)),
    ).toBeGreaterThan(27);
    await film(page).evaluate((v) =>
      scrollBy(0, v.getBoundingClientRect().bottom - (innerHeight - 40)),
    );
    await expect
      .poll(async () => {
        const [b, t] = [(await box(page).boundingBox())!, (await trigger(page).boundingBox())!];
        return (
          b.x + b.width <= t.x ||
          b.x >= t.x + t.width ||
          b.y + b.height <= t.y ||
          b.y >= t.y + t.height
        );
      })
      .toBe(true);
    // One of the two settings off: the other goes on.
    await set(page, { captionsBelow: false });
    await expect(box(page)).toHaveCount(0);
    expect(await modes(page)).toBe('disabled,showing');
    await set(page, { captions: 'off' });
    expect(await modes(page)).toBe('disabled,disabled');
  });

  test('follow what is chosen in the menu of the film', async ({ page }) => {
    await play(page);
    await set(page, { captionsBelow: true });
    await expect(box(page)).toContainText('The river');
    await mode(page, 'hi', 'showing');
    await expect(box(page)).toHaveText('नदी खतरे के निशान से ऊपर है।');
    expect(await modes(page)).toBe('hidden,disabled');
    await mode(page, 'hi', 'disabled');
    await expect(box(page)).toHaveCount(0);
    await page.waitForTimeout(500);
    expect(await modes(page)).toBe('disabled,disabled'); // off means off
    await set(page, { captionsBelow: false });
    await set(page, { captionsBelow: true });
    await expect(box(page)).toBeVisible();
  });

  test('in full screen the film shows them itself', async ({ page, isMobile }) => {
    test.skip(Boolean(isMobile), 'Full screen needs a real phone');
    await play(page);
    await set(page, { captionsBelow: true });
    await expect(box(page)).toBeVisible();
    await film(page).evaluate((v) => v.requestFullscreen());
    await expect.poll(() => modes(page)).toBe('disabled,showing');
    await expect(box(page)).toHaveCount(0);
    await page.evaluate(() => document.exitFullscreen());
    await expect.poll(() => modes(page)).toBe('disabled,hidden');
    await expect(box(page)).toBeVisible();
  });
});

test.describe('getting around', () => {
  test('bigger buttons: everything to press is at least 44 px, tick boxes 24', async ({ page }) => {
    await open(page);
    await set(page, { bigTargets: true });
    for (const sel of ['#tiny', '#btn', '#fake', '#name']) {
      const b = await size(page, sel);
      expect(Math.min(b.width, b.height), sel).toBeGreaterThanOrEqual(44);
    }
    expect((await size(page, '#agree')).height).toBeGreaterThanOrEqual(24);
    expect((await size(page, '#inline')).height).toBeLessThan(30);
  });

  test('big pointer in both colours, and a focus frame that shows', async ({ page }) => {
    await open(page);
    for (const [bigCursor, fill] of [
      ['black', '%23000'],
      ['white', '%23fff'],
    ]) {
      await set(page, { bigCursor });
      for (const sel of ['#rem', '#btn'])
        expect(await css(page, sel, 'cursor')).toContain(`fill='${fill}'`);
    }
    await set(page, { focusOutline: true });
    await page.locator('#btn').focus();
    await expect(page.locator('#btn')).toHaveCSS('outline-width', '4px');
    await expect(page.locator('#btn')).toHaveCSS('box-shadow', /rgb\(255, 255, 255\)/);
  });

  test('voice control does what it is told', async ({ page }) => {
    await page.addInitScript(() => {
      class Fake {
        static last: Fake;
        lang = '';
        onresult: ((e: unknown) => void) | null = null;
        onend: (() => void) | null = null;
        start() {
          Fake.last = this;
        }
        abort() {}
      }
      Object.assign(window, { SpeechRecognition: Fake, webkitSpeechRecognition: Fake });
      Object.assign(window, {
        hear: (transcript: string) =>
          Fake.last.onresult?.({
            resultIndex: 0,
            results: [Object.assign([{ transcript }], { isFinal: true })],
          }),
      });
    });
    const hear = (text: string) =>
      page.evaluate((t) => (window as unknown as { hear(t: string): void }).hear(t), text);
    await open(page);
    await set(page, { voiceCommands: true });
    await expect(host(page).locator('.toast[part="alert"]')).toBeVisible();

    await hear('Click apply now.');
    await expect(page.locator('#out')).toHaveText('Applied');
    await hear('scroll down');
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(200);
    await hear('सबसे ऊपर');
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await hear('open menu');
    await expect(page.locator('#menu')).toHaveAttribute('aria-expanded', 'true');

    await hear('click name');
    await expect(page.locator('#name')).toBeFocused();
    await hear('type Asha Rao');
    await expect(page.locator('#out')).toHaveText('Name is now "Asha Rao"');
    await hear('नेताम लिखो');
    await expect(page.locator('#name')).toHaveValue('Asha Rao नेताम');
    await hear('clear field');
    await expect(page.locator('#out')).toHaveText('Name is now ""');
    await page.locator('#email').focus();
    await hear('clear field');
    await hear('type asha@example.in');
    await expect(page.locator('#email')).toHaveValue('asha@example.in');
    await hear('previous');
    await expect(page.locator('#name')).toBeFocused();
    await hear('open accessibility');
    await expect(panel(page)).toBeVisible();
    await hear('close');
    await expect(panel(page)).toBeHidden();
    await hear('click something that is not there');
    await expect(host(page).locator('.toast[part="alert"]')).toContainText(
      'something that is not there',
    );
  });
});

const LEVELS: Record<string, unknown[]> = {
  textSize: [125, 200],
  lineHeight: [1.5, 2],
  textSpacing: [1, 3],
  font: ['readable', 'dyslexia'],
  boldText: [true],
  shortLines: [true],
  contrast: ['dark', 'light', 'peach', 'invert'],
  saturation: ['low', 'high', 'mono'],
  colourFilter: ['protanopia', 'deuteranopia', 'tritanopia'],
  highlightLinks: [true],
  highlightHeadings: [true],
  bigCursor: ['black', 'white'],
  pauseAnimation: [true],
  hideImages: ['decorative', 'all'],
  readingGuide: ['bar', 'mask'],
  focusMode: [true],
  textMagnifier: [true],
  bigTargets: [true],
  focusOutline: [true],
  readAloud: [true],
  captions: ['large', 'yellow', 'xl'],
  captionsBelow: [true],
  muteSound: [true],
  soundAlerts: [true],
};

test('every setting, one by one: afterwards the page is as it was', async ({ page }) => {
  await open(page);
  /** The page's own HTML, and how each element looks. */
  const state = () =>
    page.evaluate(() => {
      const seen: string[] = [];
      for (const el of document.querySelectorAll<HTMLElement>(
        'html,body,body *:not(#a11yw-host)',
      )) {
        const s = getComputedStyle(el);
        const look = [
          s.font,
          s.color,
          s.background,
          s.letterSpacing,
          s.wordSpacing,
          s.cursor,
          s.filter,
        ].concat([s.outline, s.width, s.minHeight, s.textAlign, s.textDecoration, s.borderColor]);
        const attrs = [...el.attributes].map((a) => `${a.name}=${a.value}`).join(' ');
        seen.push(`${el.tagName} ${attrs} | ${look.join(';')}`);
      }
      for (const m of document.querySelectorAll('video,audio')) {
        const v = m as HTMLVideoElement;
        seen.push(`${v.id} ${v.muted} ${[...v.textTracks].map((t) => t.mode)}`);
      }
      return seen;
    });
  // Not looking at the moving things, which have moved on.
  const before = await state();
  for (const [key, levels] of Object.entries(LEVELS))
    for (const level of levels) {
      await set(page, { [key]: level });
      await page.waitForTimeout(30);
      await reset(page);
      await expect.poll(state, { message: `${key} ${level}`, timeout: 3000 }).toEqual(before);
    }
});
