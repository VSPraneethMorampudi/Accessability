import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Locator, Page, Route } from '@playwright/test';
import { expect, goTo, host, openPanel, panel, saved, sideways, test, trigger } from './fixtures';

/** The folder that people copy into their website, and the line its README tells them to paste. */
const FOLDER = new URL('../accessibility-widget/', import.meta.url);
const read = (name: string) => readFileSync(new URL(name, FOLDER), 'utf8');
const LINE = /<script src="\/accessibility-widget\/accessibility\.js"><\/script>/.exec(
  read('README.md'),
)![0];

const HOME = 'http://my-website.test/';
const PAGE = (head: string, foot = '') =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>My website</title>${head}</head>
  <body><nav><a href="/">Home</a></nav><main><h1>My website</h1><p>Some text to read.</p></main>${foot}</body></html>`;

/** Somebody else's website: plain http, none of our headers. `at` is where they put the folder. */
async function website(
  page: Page,
  html: string,
  at = `${HOME}accessibility-widget/`,
): Promise<void> {
  const serve = (route: Route) => {
    const [url] = route.request().url().split('?');
    if (!url!.startsWith(at)) return route.fulfill({ contentType: 'text/html', body: html });
    const file = new URL(url!.slice(at.length), FOLDER);
    return existsSync(file)
      ? route.fulfill({ path: fileURLToPath(file) })
      : route.fulfill({ status: 404, body: '' });
  };
  await page.route(`${HOME}**`, serve);
  if (!at.startsWith(HOME)) await page.route(`${at}**`, serve);
}

test.describe('the folder, copied into a website', () => {
  test('works with the one line from its README, and settings stay', async ({ page }) => {
    await website(page, PAGE(LINE));
    await page.goto(HOME);
    const p = await openPanel(page);
    await p.getByRole('radio', { name: '150%' }).check();
    await page.goto(`${HOME}another/page`);
    await expect(trigger(page)).toBeVisible();
    await expect(page.locator('html')).toHaveClass(/a11yw-text-150/);
  });

  test('brings its own fonts along, wherever the folder is', async ({ page }) => {
    const at = `${HOME}office/assets/a11y/`;
    await website(page, PAGE('<script src="assets/a11y/accessibility.js"></script>'), at);
    await page.goto(`${HOME}office/index.html`);
    const fonts: string[] = [];
    page.on('request', (r) => r.url().endsWith('.woff2') && fonts.push(r.url()));
    await expect(trigger(page)).toBeVisible();
    expect(fonts, 'visitors who never open the panel download no font').toEqual([]);
    const p = await openPanel(page, 'text');
    await p.getByRole('radio', { name: 'Clear' }).check();
    await expect
      .poll(() => fonts)
      .toContain(`${at}fonts/atkinson-hyperlegible-latin-400-normal.woff2`);
    await expect
      .poll(() => page.evaluate(() => document.fonts.check('16px "A11yW Atkinson"')))
      .toBe(true);
  });

  test('works from a server of its own that sends no special headers', async ({
    page,
    problems,
  }) => {
    const at = 'http://shared-files.test/accessibility-widget/';
    await website(page, PAGE(`<script src="${at}accessibility.js"></script>`), at);
    await page.goto(HOME);
    await openPanel(page);
    // The browser notes in its console that the first way of loading was refused; the second one works.
    problems.length = 0;
  });

  for (const [how, html] of [
    ['with defer', PAGE(LINE.replace('<script', '<script defer'))],
    ['with async', PAGE(LINE.replace('<script', '<script async'))],
    ['as a module', PAGE(LINE.replace('<script', '<script type="module"'))],
    ['at the end of the page', PAGE('', LINE)],
    [
      'by a tag manager',
      PAGE(
        '',
        "<script>document.head.append(Object.assign(document.createElement('script'), { src: '/accessibility-widget/accessibility.js' }))</script>",
      ),
    ],
  ] as const) {
    test(`also works when the line is added ${how}`, async ({ page }) => {
      await website(page, html);
      await page.goto(HOME);
      await openPanel(page);
      await expect(host(page)).toHaveCount(1);
    });
  }

  test('line pasted twice: one button, and the first line counts', async ({ page }) => {
    await page.goto('/e2e/twice.html');
    await expect(trigger(page)).toBeVisible();
    await expect(host(page)).toHaveCount(1);
    expect((await trigger(page).boundingBox())!.x).toBeLessThan(page.viewportSize()!.width / 2);
  });

  test("adds nothing to the website's own names but three", async ({ page }) => {
    await website(page, PAGE(LINE));
    const names = () => page.evaluate(() => Object.getOwnPropertyNames(window));
    await page.goto('/e2e/photo.svg');
    await page.goto(HOME);
    await openPanel(page);
    const all = await names();
    await page.unrouteAll();
    await website(page, PAGE(''));
    await page.goto(HOME);
    const own = new Set(await names());
    expect(all.filter((n) => !own.has(n)).sort()).toEqual([
      'A11yWidget',
      '__a11yw_css__',
      'a11ywTag',
    ]);
  });

  test('a website stays whole when half of the folder is missing', async ({ page, problems }) => {
    await website(page, PAGE(LINE));
    await page.route('**/a11yw.js*', (r) => r.fulfill({ status: 404, body: '' }));
    await page.goto(HOME);
    await expect(page.locator('h1')).toBeVisible();
    await expect(host(page)).toHaveCount(0);
    expect(problems.filter((p) => p.startsWith('pageerror'))).toEqual([]);
    problems.length = 0;
  });

  test('an old website: no doctype, an old character set, moving text', async ({ page }) => {
    await saved(page, { lang: 'hi' });
    await page.goto('/e2e/old.htm');
    expect(await page.evaluate(() => [document.compatMode, document.characterSet])).toEqual([
      'BackCompat',
      'windows-1252',
    ]);
    const p = await openPanel(page);
    await expect(p.getByRole('tab', { name: 'टेक्स्ट' })).toBeVisible();
    // Moving text really stands still.
    const x = () => page.locator('marquee a').evaluate((el) => el.getBoundingClientRect().x);
    await p.locator('#a11yw-g-main').getByRole('button', { name: /रोकें/ }).first().click();
    await expect(page.locator('html')).toHaveClass(/a11yw-pause/);
    const [a, b] = [await x(), (await page.waitForTimeout(400), await x())];
    expect(b).toBe(a);
  });

  test('a phone that shrinks an old page still shows the button and the panel at full size', async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'only phones do this');
    await page.goto('/e2e/old.htm');
    const { shown, screen } = await page.evaluate(() => ({
      shown: innerWidth,
      screen: window.screen.width,
    }));
    expect(shown).toBeGreaterThan(screen * 2);
    /** Size as seen on the screen, in the units a normal page has. */
    const seen = async (what: Locator) => {
      const { width, height } = (await what.boundingBox())!;
      return { width: (width * screen) / shown, height: (height * screen) / shown };
    };
    expect((await seen(trigger(page))).height).toBeCloseTo(56, 0);
    const p = await openPanel(page);
    expect((await seen(p)).width).toBeCloseTo(screen, 0);
    expect((await seen(p.getByRole('tab').first())).height).toBeGreaterThan(48);
    expect(await sideways(page)).toBe(0);
  });

  test('a website opened straight from a disk', async ({ page }) => {
    await page.goto(new URL('../demo/index.html', import.meta.url).href);
    const p = await openPanel(page, 'text');
    await p.getByRole('radio', { name: 'Clear' }).check();
    await expect(page.locator('h1')).toHaveCSS('font-family', /A11yW Atkinson/);
    await goTo(p, 'colour');
    await p.getByRole('radio', { name: 'Peach' }).check();
    await page.reload();
    await expect(trigger(page)).toBeVisible();
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(237, 209, 176)');
  });
});

test.describe('what is in the folder', () => {
  test('everything it needs, and nothing that only we need', () => {
    expect(readdirSync(FOLDER).sort()).toEqual([
      'LICENSES.txt',
      'README.md',
      'a11yw.js',
      'accessibility.js',
      'fonts',
      'how-it-works-architecture.html',
      'how-it-works-research.html',
      'how-it-works.css',
      'how-it-works.html',
    ]);
    for (const name of ['a11yw.js', 'accessibility.js']) {
      const js = read(name);
      expect(js, name).toMatch(/^\/\*! Accessibility widget v\d+\.\d+\.\d+\. /);
      // Old websites use old character sets; plain ASCII is safe in all of them.
      expect(/[^\n\x20-\x7e]/.exec(js)?.[0], name).toBeUndefined();
      expect(js, name).not.toContain('sourceMappingURL');
    }
    for (const font of new Set(read('a11yw.js').match(/[\w-]+\.woff2/g))) {
      expect(existsSync(new URL(`fonts/${font}`, FOLDER)), font).toBe(true);
    }
  });

  test('a new version is never mixed with an old one from the browser cache', () => {
    const build = createHash('sha256').update(read('a11yw.js')).digest('hex').slice(0, 8);
    expect(read('accessibility.js')).toContain(`a11yw.js?v=${build}`);
  });

  test('every option in the README does something', async ({ page }) => {
    const options = [...read('README.md').matchAll(/`(data-[\w-]+)="([^"]+)"`/g)].map(
      ([, name, value]) => `${name}="${value}"`,
    );
    expect(options.length).toBeGreaterThan(6);
    const line = LINE.replace('></script>', ` ${options.join(' ')}></script>`);
    await website(page, PAGE(line).replace(' lang="en"', ''));
    await page.goto(HOME);
    await expect(trigger(page)).toHaveCSS('background-color', 'rgb(122, 31, 162)');
    const box = (await trigger(page).boundingBox())!;
    expect(box.x).toBeLessThan(100);
    expect(page.viewportSize()!.height - box.y - box.height).toBeCloseTo(96, 0);
    await trigger(page).click();
    const p = panel(page);
    await expect(p.locator(`a[href="${HOME}accessibility"]`)).toHaveCount(1);
    await expect(p.locator('a[href="mailto:help@example.in"]')).toHaveCount(1);
    await expect(p.locator('#a11yw-title')).toHaveText(/[ऀ-ॿ]/); // the page doesn't say its language
    await p.locator('#a11yw-t-audio').click();
    await expect(p.locator('[data-f="soundAlerts"]')).toHaveCount(0);
  });
});
