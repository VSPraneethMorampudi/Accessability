import type { Page } from '@playwright/test';
import { expect, goTo, host, openPanel, panel, player, saved, test, trigger } from './fixtures';

const announced = (page: Page, text: string | RegExp) =>
  expect(host(page).locator('[role="status"]').filter({ hasText: text })).toHaveCount(1);

test.describe('reader view', () => {
  test('shows the main content only, keeps focus inside, and Escape returns focus', async ({
    page,
    browserName,
  }) => {
    await page.goto('/e2e/gov.html');
    const p = await openPanel(page);
    const open = p.locator('#a11yw-g-main').getByRole('button', { name: 'Reader view' });
    await open.click();

    const reader = host(page).getByRole('dialog', { name: 'Reader view' });
    await expect(reader).toBeVisible();
    await expect(reader.locator('#a11yw-reader-title')).toBeFocused();
    // The page's h1 comes through; navigation and forms do not.
    await expect(reader.locator('article h1')).toHaveText('Apply for a residence certificate');
    await expect(reader.locator('article :is(nav,form,input,button,script,style)')).toHaveCount(0);
    // Rebuilt from scratch: no inline handlers, styles or ids are copied from the page.
    // (Asked of the article: evaluateAll on its elements crashes Playwright's Firefox.)
    const copied = await reader
      .locator('article')
      .evaluate(
        (article) =>
          [...article.querySelectorAll('*')].filter((e) =>
            [...e.attributes].some((a) => /^on|^style$|^id$|^class$/.test(a.name)),
          ).length,
      );
    expect(copied).toBe(0);

    await reader.getByRole('button', { name: 'Larger text' }).click();
    await expect(reader.locator('article')).toHaveCSS('font-size', '22px');
    await reader.getByRole('radio', { name: 'Peach' }).check();
    await expect(reader).toHaveCSS('background-color', 'rgb(237, 209, 176)');

    // Safari's Tab key skips links, so there it can also reach the browser's own buttons in between.
    const inside = browserName === 'webkit' ? ['a11yw-host', ''] : ['a11yw-host'];
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('Tab');
      expect(inside).toContain(await page.evaluate(() => document.activeElement?.id));
    }
    await page.keyboard.press('Escape');
    await expect(reader).toBeHidden();
    await expect(open).toBeFocused();
  });

  test('starts with what the visitor already chose', async ({ page }) => {
    await saved(page, { textSize: 150, contrast: 'dark', font: 'readable', lineHeight: 2 });
    await page.goto('/e2e/gov.html');
    const p = await openPanel(page);
    await p.locator('#a11yw-g-main').getByRole('button', { name: 'Reader view' }).click();
    const article = host(page).getByRole('dialog', { name: 'Reader view' }).locator('article');
    await expect(article).toHaveCSS('font-size', '30px');
    await expect(article).toHaveCSS('line-height', '60px');
    await expect(article).toHaveCSS('font-family', /A11yW Atkinson/);
    await expect(article).toHaveCSS('color', 'rgb(242, 242, 242)');
  });
});

test.describe('colours', () => {
  test('page colours reach every box and leave the excluded map alone', async ({ page }) => {
    await page.goto('/e2e/gov.html');
    const p = await openPanel(page, 'colour');
    const map = page.locator('.map');
    const before = await map.evaluate((el) => getComputedStyle(el).backgroundColor);
    await p.getByRole('radio', { name: 'Peach' }).check();
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(237, 209, 176)');
    await expect(page.locator('header')).toHaveCSS('background-color', 'rgb(237, 209, 176)');
    await expect(page.locator('main a').first()).toHaveCSS('color', 'rgb(0, 0, 170)');
    await expect(map).toHaveCSS('background-color', before);
    // The panel wears the same colours.
    await expect(p).toHaveCSS('background-color', 'rgb(237, 209, 176)');
  });

  test('colour-blind filter adds its SVG, filters the page, and is fully removed when off', async ({
    page,
  }) => {
    await page.goto('/e2e/gov.html');
    const p = await openPanel(page, 'colour');
    await expect(p.getByRole('group', { name: 'Filter strength' })).toBeHidden();
    await p.getByRole('radio', { name: 'Green-weak' }).check();
    await expect(p.getByRole('group', { name: 'Filter strength' })).toBeVisible();
    await expect(page.locator('html')).toHaveClass(/a11yw-cvd-deuteranopia/);
    await expect(page.locator('html')).toHaveAttribute('data-a11y-colour-filter', 'deuteranopia');
    await expect(page.locator('svg[data-a11yw="filters"] filter#a11yw-deuteranopia')).toHaveCount(
      1,
    );
    // Corrected in linear RGB, the space the Machado matrices are defined in.
    await expect(page.locator('filter#a11yw-deuteranopia')).toHaveAttribute(
      'color-interpolation-filters',
      'linearRGB',
    );
    const filterOf = () =>
      page.evaluate(() => getComputedStyle(document.querySelector('body > main')!).filter);
    expect(await filterOf()).toContain('#a11yw-deuteranopia"');
    // Strength only appears once a filter is on, and Mild switches to the half-strength filter.
    await p.getByRole('radio', { name: 'Mild' }).check();
    expect(await filterOf()).toContain('#a11yw-deuteranopia-mild');

    await p.getByRole('button', { name: 'Reset all' }).click();
    await expect(page.locator('svg[data-a11yw="filters"]')).toHaveCount(0);
    await expect(page.locator('html')).not.toHaveAttribute('data-a11y-colour-filter', /.*/);
  });

  test('a saved colour filter never blanks the page before the widget loads', async ({ page }) => {
    await saved(page, { colourFilter: 'protanopia' });
    // Block the widget so only the head loader runs.
    await page.route('**/a11yw.js', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
    await page.goto('/e2e/gov.html');
    await expect(page.locator('html')).toHaveClass(/a11yw-cvd-protanopia/);
    await expect(page.locator('h1')).toBeVisible();
    const filter = await page.evaluate(
      () => getComputedStyle(document.querySelector('body > main')!).filter,
    );
    expect(filter).not.toContain('url(');
  });
});

test.describe('on the page', () => {
  test('pages with no skip link get one; pages that have one are left alone', async ({
    page,
    browserName,
  }) => {
    await page.goto('/e2e/old.htm');
    const skip = page.locator('a[data-a11yw="skip"]');
    await expect(skip).toHaveCount(1);
    // Safari's Tab key skips links until people change that in its settings.
    if (browserName === 'webkit') await skip.focus();
    else await page.keyboard.press('Tab');
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => document.activeElement?.matches('.content'))).toBe(true);

    for (const url of ['/e2e/gov.html', '/']) {
      await page.goto(url);
      await expect(trigger(page)).toBeVisible();
      await expect(skip).toHaveCount(0);
    }
  });

  test('settings are mirrored as data-a11y-* attributes and CSS variables', async ({ page }) => {
    await page.goto('/e2e/gov.html');
    const p = await openPanel(page);
    await p.getByRole('radio', { name: '150%' }).check();
    await expect(page.locator('html')).toHaveAttribute('data-a11y-text-size', '150');
    await page.goto('/e2e/px.html');
    await expect(page.locator('html')).toHaveAttribute('data-a11y-text-size', '150');
    const scale = () =>
      page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue('--a11y-text-scale').trim(),
      );
    expect(Number(await scale())).toBeCloseTo(1.5, 1);
  });

  test('settings do what their name says and no more', async ({ page }) => {
    await page.goto('/e2e/gov.html');
    const p = await openPanel(page, 'colour');
    // Underline all links adds an underline only, no tinted boxes.
    await p.getByRole('button', { name: 'Underline all links' }).click();
    const link = page.locator('header a').first();
    await expect(link).toHaveCSS('text-decoration-line', 'underline');
    await expect(link).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    // The line guide never puts a tint over the words.
    await goTo(p, 'reading');
    await p.getByRole('radio', { name: 'Line' }).check();
    await expect(host(page).locator('[data-part="guide-bar"]')).toHaveCSS(
      'background-color',
      'rgba(0, 0, 0, 0)',
    );
    // Bigger buttons: on the page, not links inside sentences.
    await goTo(p, 'navigation');
    await p.getByRole('button', { name: 'Make buttons bigger' }).click();
    const box = async (sel: string) => (await page.locator(sel).first().boundingBox())!.height;
    await expect.poll(() => box('main button')).toBeGreaterThanOrEqual(48);
    expect(await box('td a')).toBeLessThan(30);
    // Shorter lines.
    await goTo(p, 'text');
    await p.getByRole('button', { name: 'Shorter lines of text' }).click();
    const width = await page
      .locator('main p')
      .first()
      .evaluate((el) => {
        const px = parseFloat(getComputedStyle(el).fontSize);
        return el.getBoundingClientRect().width / px;
      });
    expect(width).toBeLessThan(45);
  });

  test('reading aids follow a finger as well as a mouse', async ({ page, hasTouch }) => {
    await saved(page, { readingGuide: 'mask' });
    await page.goto('/e2e/gov.html');
    await expect(trigger(page)).toBeVisible();
    const p = page.locator('main p').first();
    const box = (await p.boundingBox())!;
    const at = { x: box.x + 60, y: box.y + 10 };
    if (hasTouch) await page.touchscreen.tap(at.x, at.y);
    else await page.mouse.move(at.x, at.y);
    const shades = host(page).locator('[data-part^="guide-mask"]');
    await expect(shades.first()).toBeVisible();
    const [above, below] = await shades.evaluateAll((els) =>
      els.map((e) => e.getBoundingClientRect()),
    );
    // The gap between the two shades is where the finger or pointer is.
    expect(above!.bottom).toBeLessThanOrEqual(at.y);
    expect(below!.top).toBeGreaterThanOrEqual(at.y);
  });

  test('ready-made sets: dyslexia uses the clear font plus spacing, the parts with evidence', async ({
    page,
  }) => {
    await page.goto('/e2e/gov.html');
    const p = await openPanel(page);
    await p.getByRole('button', { name: /^Dyslexia/ }).click();
    await expect(page.locator('html')).toHaveClass(/a11yw-font-readable/);
    await expect(page.locator('html')).toHaveClass(/a11yw-ts-2/);
  });

  test('screen reader set: silences autoplay and motion, changes nothing visual, offers shortcuts', async ({
    page,
  }) => {
    await page.goto('/e2e/gov.html');
    const p = await openPanel(page);
    await p.getByRole('button', { name: /^Screen reader user/ }).click();
    await announced(page, 'Screen reader user profile on');
    const s = await page.evaluate(() => JSON.parse(localStorage.getItem('a11yw:v1')!));
    expect(s).toMatchObject({
      profile: 'screenReader',
      muteSound: true,
      pauseAnimation: true,
      textSize: 100,
      contrast: 'off',
    });
    // Only the pause class: no visual change to the page.
    expect(await page.evaluate(() => document.documentElement.className.trim())).toBe(
      'a11yw-pause',
    );
    // The two tools that cut through clutter are one step away, and the widget did not move focus.
    await p.locator('.notes').getByRole('button', { name: 'Show page structure' }).click();
    const list = host(page).getByRole('dialog', { name: 'Page structure' });
    await expect(list).toBeVisible();
    await list.getByRole('button', { name: /Notices/ }).click();
    await expect(panel(page)).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Notices' })).toBeFocused();
  });

  test('sound alerts are shown, stay while pointed at, and can be closed', async ({
    page,
    hasTouch,
  }) => {
    await saved(page, { soundAlerts: true });
    await page.goto('/e2e/gov.html');
    await expect(trigger(page)).toBeVisible();
    await page.clock.install();
    const play = () =>
      page.evaluate(() => {
        let a = document.querySelector<HTMLAudioElement>('audio');
        if (!a) {
          a = document.createElement('audio');
          a.setAttribute('aria-label', 'Welcome message');
          document.body.append(a);
        }
        a.dispatchEvent(new Event('play'));
      });
    await play();
    const bar = host(page).locator('[part="alert"]');
    await expect(bar).toContainText('Sound playing: Welcome message');
    if (!hasTouch) {
      await bar.hover();
      await page.clock.runFor(30_000);
      await expect(bar).toBeVisible(); // still there while the pointer is on it
      await page.mouse.move(5, 5);
    }
    await page.clock.runFor(16_000);
    await expect(bar).toBeHidden();
    await play();
    await bar.getByRole('button', { name: 'Close' }).click();
    await expect(bar).toBeHidden();
  });
});

// --- read aloud -------------------------------------------------------------------------------------

/** A computer with these voices. What they are given to say ends up in window.__said. */
const VOICES: [name: string, lang: string, onDevice: boolean][] = [
  ['Microsoft David - English (United States)', 'en-US', true],
  ['Microsoft Heera - English (India)', 'en-IN', true],
  ['Microsoft Kalpana - Hindi (India)', 'hi-IN', true],
  ['Google हिन्दी', 'hi-IN', false],
];
async function speaks(page: Page, voices: typeof VOICES, ms: number): Promise<void> {
  await page.addInitScript(
    ([list, time]) => {
      const said: { text: string; voice: string; rate: number }[] = [];
      let timer = 0;
      const vs = list.map(([name, lang, localService]) => ({
        name,
        lang,
        localService,
        default: false,
        voiceURI: name,
      }));
      Object.defineProperty(window, '__said', { value: said });
      Object.defineProperty(window, 'speechSynthesis', {
        value: {
          getVoices: () => vs,
          addEventListener() {},
          removeEventListener() {},
          pause() {},
          resume() {},
          cancel: () => clearTimeout(timer),
          speak(u: { text: string; rate: number; voice?: { name: string }; onend?: () => void }) {
            said.push({ text: u.text, voice: u.voice?.name ?? '', rate: u.rate });
            timer = window.setTimeout(() => u.onend?.(), time);
          },
        },
      });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', {
        value: class {
          lang = '';
          voice = null;
          rate = 1;
          onend = null;
          onerror = null;
          constructor(public text: string) {}
        },
      });
    },
    [voices, ms] as const,
  );
}
type Said = { text: string; voice: string; rate: number }[];
const said = (page: Page) => page.evaluate(() => (window as unknown as { __said: Said }).__said);

test.describe('read aloud', () => {
  test('uses Indian voices, gives Hindi to a Hindi voice, and says words instead of symbols', async ({
    page,
  }) => {
    await speaks(page, VOICES, 1);
    await page.goto('/e2e/gov.html');
    await (
      await openPanel(page)
    )
      .locator('#a11yw-g-main')
      .getByRole('button', { name: 'Read this page' })
      .click();
    await expect(player(page)).toBeVisible();
    await expect(player(page)).toBeHidden({ timeout: 15_000 }); // it got to the end
    const all = await said(page);
    expect(all.length).toBeGreaterThan(15);
    for (const s of all) {
      const hindi = /[ऀ-ॿ]/.test(s.text);
      expect(s.voice, s.text).toBe(
        hindi ? 'Microsoft Kalpana - Hindi (India)' : 'Microsoft Heera - English (India)',
      );
      // Text from two boxes must not run together ("₹307 working days"), and there is no "₹" to hear.
      expect(s.text).not.toMatch(/₹|\d[A-Za-z]{2}|[a-z]\d/);
    }
    const texts = all.map((s) => s.text);
    expect(texts.some((t) => /[ऀ-ॿ]/.test(t))).toBe(true);
    expect(texts).toContain('30 rupees');
    expect(texts).toContain('2 December 2026');
    expect(texts).not.toContain('Submit application');
  });

  test('a page translated where it stands gets the right voice, whole words and its real language', async ({
    page,
  }) => {
    // The government's Bhashini plugin puts the new text in the old place and leaves lang="en".
    await speaks(page, [...VOICES, ['Google தமிழ்', 'ta-IN', false]], 1);
    await saved(page, { textSpacing: 3 });
    await page.goto('/e2e/gov.html');
    const text = page.locator('main p').first();
    await expect(text).toHaveCSS('letter-spacing', /^1\.9\d*px$/);
    await page.evaluate((tamil) => {
      const main = document.querySelector('main')!;
      const nodes = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
      while (nodes.nextNode())
        if (nodes.currentNode.nodeValue!.trim()) nodes.currentNode.nodeValue = tamil;
    }, 'ஆற்றின் நீர்மட்டம் அபாய அளவைத் தாண்டியுள்ளது.');
    await expect(text).toHaveCSS('letter-spacing', /^(normal|0px)$/);
    await expect(text).toHaveCSS('word-spacing', /^2\.5\d*px$/);

    const p = await openPanel(page);
    await p.locator('#a11yw-g-main').getByRole('button', { name: 'Read this page' }).click();
    await expect(player(page)).toBeVisible();
    await expect(player(page)).toBeHidden({ timeout: 15_000 });
    const voices = new Set((await said(page)).map((s) => s.voice));
    expect([...voices]).toEqual(['Google தமிழ்']);

    await openPanel(page);
    await p.locator('#a11yw-g-main').getByRole('button', { name: 'Reader view' }).click();
    const copy = host(page).locator('.reader-body');
    await expect(copy).toHaveAttribute('lang', 'ta');
    await expect(copy.locator('p').first()).toHaveCSS('letter-spacing', /^(normal|0px)$/);
  });

  test('goes to the page with controls that can be used at once', async ({ page }) => {
    await speaks(page, VOICES, 60_000); // never gets to the end of a sentence by itself
    await page.goto('/e2e/gov.html');
    const p = await openPanel(page);
    await p.locator('#a11yw-g-main').getByRole('button', { name: 'Read this page' }).click();
    await expect(p).toBeHidden();
    const bar = player(page);
    await expect(bar.getByRole('button', { name: 'Pause' })).toBeFocused();
    const last = async () => (await said(page)).at(-1)!;
    const first = await last();

    await bar.getByRole('button', { name: 'Next' }).click();
    await expect.poll(async () => (await last()).text).not.toBe(first.text);
    await bar.getByRole('button', { name: 'Back' }).click();
    await expect.poll(async () => (await last()).text).toBe(first.text);
    await bar.getByRole('button', { name: /Speed/ }).click();
    await expect.poll(async () => (await last()).rate).toBe(1.25);

    // With the keyboard, because a mouse click doesn't move the focus in Safari.
    const count = (await said(page)).length;
    await bar.getByRole('button', { name: 'Pause' }).press('Enter');
    await expect(bar.getByRole('button', { name: 'Resume' })).toBeFocused();
    await bar.getByRole('button', { name: 'Resume' }).click();
    await expect.poll(async () => (await said(page)).length).toBe(count + 1);
    expect((await last()).text).toBe(first.text);

    // The panel's own button stops it too.
    await openPanel(page);
    await expect(
      p.locator('#a11yw-g-main').getByRole('button', { name: 'Stop reading' }),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await bar.getByRole('button', { name: 'Stop' }).press('Enter');
    await expect(bar).toBeHidden();
    await expect(trigger(page)).toBeFocused();
  });

  test('reads the text that is clicked, or selected, and leaves links alone', async ({ page }) => {
    await speaks(page, VOICES, 600);
    await saved(page, { readAloud: true });
    await page.goto('/e2e/everything.html');
    await expect(trigger(page)).toBeVisible();
    await page.locator('#hindi').click({ position: { x: 5, y: 5 } });
    await expect(player(page)).toBeVisible();
    await expect.poll(async () => (await said(page)).map((s) => s.text)[0]).toMatch(/^नदी तीन/);
    // The sentence that is read is marked on the page.
    if (await page.evaluate(() => 'highlights' in CSS))
      expect(
        await page.evaluate(() => {
          const marks = (CSS as unknown as { highlights: Map<string, Set<Range>> }).highlights;
          return [...marks.get('a11yw-reading')!][0]!.toString();
        }),
      ).toMatch(/^नदी तीन/);
    await player(page).getByRole('button', { name: 'Stop' }).click();
    const count = (await said(page)).length;
    await page.locator('#inline').click();
    expect(page.url()).toContain('#moving');
    expect((await said(page)).length).toBe(count);

    await page.evaluate(() => getSelection()!.selectAllChildren(document.getElementById('px')!));
    const p = await openPanel(page, 'audio');
    await p.getByRole('button', { name: 'Read selected text' }).click();
    await expect
      .poll(async () => (await said(page)).at(-1)!.text)
      .toBe('This paragraph is sized in px by an old style sheet that nobody dares to touch.');
    // It is still selected, so people see what is read.
    expect(await page.evaluate(() => getSelection()!.toString())).toContain('sized in px');
  });

  test('says what to do when no text is selected', async ({ page }) => {
    await speaks(page, VOICES, 1);
    await page.goto('/e2e/gov.html');
    const p = await openPanel(page, 'audio');
    await p.getByRole('button', { name: 'Read selected text' }).click();
    await expect(p.locator('.alert-msg')).toContainText('First select some text');
    await announced(page, /select some text/i);
  });

  test('problems are shown on screen, not only announced', async ({ page }) => {
    // A device with no matching voice (for example no Hindi speech pack on Windows).
    await speaks(page, [], 1);
    await page.goto('/e2e/gov.html');
    const p = await openPanel(page, 'audio');
    await p.getByRole('button', { name: 'Read this page' }).click();
    const msg = p.locator('.alert-msg');
    await expect(msg).toContainText('No English voice is installed');

    // Panel closed (click any text to hear it): a message on the page instead.
    await p.getByRole('button', { name: 'Click any text to hear it' }).click();
    await page.keyboard.press('Escape');
    await page.locator('main p').first().click();
    const bar = host(page).locator('.toast[part="alert"]');
    await expect(bar).toContainText('No English voice is installed');
    await bar.getByRole('button', { name: 'Close' }).click();
    await expect(bar).toBeHidden();
  });
});
