import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import {
  type Tab,
  expect,
  goTo,
  host,
  openPanel,
  panel,
  saved,
  sideways,
  test,
  trigger,
} from './fixtures';

/** The one demo website (demo/). It has to be a good page itself: the widget doesn't repair pages. */
async function check(page: Page, what: string): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
    what,
  ).toEqual([]);
}

test.describe('the page itself', () => {
  test('passes axe in both languages', async ({ page }) => {
    test.slow();
    for (const url of ['/', '/?lang=hi']) {
      await page.goto(url);
      await expect(trigger(page)).toBeVisible();
      await check(page, url);
    }
  });

  for (const contrast of ['dark', 'light', 'peach'] as const) {
    test(`passes axe in the page colours "${contrast}"`, async ({ page }) => {
      test.slow();
      await saved(page, { contrast });
      await page.goto('/');
      await expect(trigger(page)).toBeVisible();
      await check(page, contrast);
    });
  }

  test('fits a 320 px screen, and 200 % text with all spacing on', async ({ page }) => {
    const wide = page.viewportSize()!;
    for (const lang of ['en', 'hi']) {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(`/?lang=${lang}`);
      await expect(trigger(page)).toBeVisible();
      expect(await sideways(page), `${lang}, 320 px`).toBe(0);
    }
    await page.setViewportSize(wide);
    await saved(page, { textSize: 200, lineHeight: 2, textSpacing: 3, bigTargets: true });
    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(/a11yw-text-200/);
    await expect(trigger(page)).toBeVisible();
    expect(await sideways(page), '200 %').toBe(0);
  });

  test('has a Hindi text for every English one', async ({ page }) => {
    await page.goto('/');
    const missing = await page.evaluate(() => {
      const hi = (window as unknown as { DEMO_HI: Record<string, string> }).DEMO_HI;
      const keys = [
        ...document.querySelectorAll<HTMLElement>('[data-t], [data-tl], [data-talt]'),
      ].flatMap((e) => [e.dataset.t, e.dataset.tl, e.dataset.talt].filter((k) => k !== undefined));
      return [...new Set(keys)].filter((k) => !/[ऀ-ॿ]/.test(hi[k] ?? ''));
    });
    expect(missing).toEqual([]);
  });

  test('changes language as a whole, together with the panel', async ({ page }) => {
    await page.goto('/');
    await page.locator('#lang').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
    await expect(page).toHaveTitle(/[ऀ-ॿ]/);
    await expect(page.locator('h1')).toHaveText(/[ऀ-ॿ]/);
    await expect((await openPanel(page)).locator('#a11yw-title')).toHaveText(/[ऀ-ॿ]/);
    // The address keeps the language, so a copied link opens the same page.
    await page.reload();
    await expect(page.locator('h1')).toHaveText(/[ऀ-ॿ]/);
  });

  test('tells people what to do in their district, from the list or the map', async ({ page }) => {
    await page.goto('/');
    const result = page.locator('#result');
    await expect(result).toContainText('Red: take action');
    await page.getByLabel('Your district').first().selectOption({ label: 'Himgiri' });
    await expect(result).toContainText('Green: no warning');
    await expect(result).toContainText('7 mm');
    await page.locator('[data-district="telghat"]').click();
    await expect(result).toContainText('Orange: be prepared');
    await expect(page.locator('#district')).toHaveValue('telghat');
    await expect(page.getByRole('row')).toHaveCount(14);
  });

  test('news stands still when asked, by the page or by the accessibility button', async ({
    page,
  }) => {
    await page.goto('/');
    const news = page.locator('.news');
    await expect(news).not.toHaveClass(/still/);
    await page.getByRole('button', { name: 'Stop and show all' }).click();
    await expect(news).toHaveClass(/still/);
    await page.getByRole('button', { name: 'Let it run again' }).click();
    await expect(news).not.toHaveClass(/still/);
    const p = await openPanel(page);
    await p.locator('#a11yw-g-main').getByRole('button', { name: 'Stop moving content' }).click();
    await expect(news).toHaveClass(/still/);
    await expect(page.locator('#news-stop')).toBeHidden();
  });

  test('sirens can be played and stopped, and are shown for people who cannot hear them', async ({
    page,
  }) => {
    await saved(page, { soundAlerts: true });
    await page.goto('/');
    await expect(trigger(page)).toBeVisible();
    const siren = page.locator('[data-siren="3"]');
    await siren.click();
    await expect(siren).toContainText('Stop');
    await expect(host(page).locator('[part="alert"]')).toContainText('Sound playing');
    expect(
      await page.evaluate(
        () => [...document.querySelectorAll('audio')].filter((a) => !a.paused).length,
      ),
    ).toBe(1);
    await siren.click();
    await expect(siren).toContainText('Play');
    // One that has played to its end can be played again.
    await page.locator('[data-siren="1"]').click();
    await expect(page.locator('[data-siren="1"]')).toContainText('Stop');
    await expect(page.locator('[data-siren="1"]')).toContainText('Play', { timeout: 10_000 });
  });

  test('the film has captions in the language of the page', async ({ page }) => {
    await page.goto('/');
    const captions = () =>
      page.evaluate(() =>
        [...document.querySelector<HTMLVideoElement>('#film')!.textTracks].map(
          (t) => `${t.language} ${t.mode} ${t.cues?.length ?? 0}`,
        ),
      );
    expect(await captions()).toEqual(['en showing 5', 'hi disabled 0']);
    await page.locator('#lang').click();
    expect(await captions()).toEqual(['en disabled 0', 'hi showing 5']);
  });

  test('the form says what is wrong, and sends nothing', async ({ page }) => {
    const sent: string[] = [];
    page.on('request', (r) => r.method() !== 'GET' && sent.push(r.url()));
    await page.goto('/');
    const phone = page.getByLabel('Mobile number');
    const send = page.getByRole('button', { name: 'Send me warnings' });
    await send.click();
    await expect(phone).toBeFocused();
    await expect(phone).toHaveAccessibleDescription(/Enter your mobile number/);
    await phone.fill('12345');
    await send.click();
    await expect(phone).toHaveAccessibleDescription(/10 digits and starts with/);
    await phone.fill('98765 43210');
    await expect(page.locator('#phone-error')).toBeHidden();
    await send.click();
    await expect(page.locator('#sms-done')).toContainText('nothing was sent or saved');
    expect(sent).toEqual([]);
    expect(await page.evaluate(() => JSON.stringify({ ...localStorage }))).not.toContain('98765');
  });
});

test.describe('the page that explains it', () => {
  const url = '/accessibility-widget/how-it-works.html';
  const pages = [
    url,
    ...['architecture', 'research'].map((n) => url.replace('.html', `-${n}.html`)),
  ];

  test('comes with the folder and opens from the panel, also from a disk', async ({ page }) => {
    for (const home of ['/', new URL('../demo/index.html', import.meta.url).href]) {
      await page.goto(home);
      const p = await openPanel(page);
      await p.getByRole('link', { name: 'How this works, and why' }).click();
      await expect(page.locator('h1')).toHaveText('How the accessibility button works, and why');
      // On the page itself, a link to it would lead nowhere.
      const here = await openPanel(page);
      await expect(here.getByRole('button', { name: /Move this button/ })).toBeVisible();
      await expect(here.getByRole('link', { name: 'How this works, and why' })).toHaveCount(0);
    }
  });

  test('is linked from the demo, passes axe, and every link inside the three pages leads somewhere', async ({
    page,
  }) => {
    test.slow();
    await page.goto('/');
    await page.getByRole('link', { name: 'How it works, and why' }).click();
    await expect(page.locator('h1')).toHaveText('How the accessibility button works, and why');
    const ids = new Set<string>();
    const links = new Set<string>();
    for (const one of pages) {
      await page.goto(one);
      await expect(trigger(page)).toBeVisible();
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('.top [aria-current="page"]')).toHaveCount(1);
      await page
        .locator('details')
        .evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)));
      await check(page, one);
      const found = await page.evaluate(() => ({
        ids: ['', ...[...document.querySelectorAll('body [id]')].map((e) => `#${e.id}`)],
        links: [...document.querySelectorAll<HTMLAnchorElement>('body > :not(svg) a[href]')]
          .filter((l) => l.origin === location.origin)
          .map((l) => l.pathname + l.hash),
      }));
      found.ids.forEach((id) => ids.add(one + id));
      found.links.forEach((l) => links.add(l));
    }
    expect([...links].filter((l) => !ids.has(l))).toEqual([]);
  });

  test('stays readable in dark colours', async ({ page }) => {
    test.slow();
    await saved(page, { contrast: 'dark' });
    for (const one of pages) {
      await page.goto(one);
      await expect(trigger(page)).toBeVisible();
      await check(page, one);
    }
  });

  test('fits a 320 px screen, and 200 % text with all spacing on', async ({ page }) => {
    test.slow();
    const wide = page.viewportSize()!;
    await page.setViewportSize({ width: 320, height: 640 });
    for (const one of pages) {
      await page.goto(one);
      await expect(trigger(page)).toBeVisible();
      expect(await sideways(page), `320 px ${one}`).toBe(0);
    }
    await page.setViewportSize(wide);
    await saved(page, { textSize: 200, lineHeight: 2, textSpacing: 3, bigTargets: true });
    for (const one of pages) {
      await page.goto(one);
      await expect(page.locator('html')).toHaveClass(/a11yw-text-200/);
      await expect(trigger(page)).toBeVisible();
      expect(await sideways(page), `200 % ${one}`).toBe(0);
    }
  });

  test('says what to know before relying on it, one press from every page', async ({ page }) => {
    for (const one of pages) {
      await page.goto(one);
      await page.locator('.top').getByRole('link', { name: 'The small print' }).click();
      await expect(
        page.getByRole('heading', { name: 'The small print, in large print' }),
      ).toBeInViewport();
      for (const name of [
        'Your privacy',
        'What it can’t do',
        'How well it is tested',
        'What it is',
      ])
        await expect(page.locator('#label').getByRole('heading', { name })).toBeAttached();
    }
    const { version } = JSON.parse(
      readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
    );
    await expect(page.locator('#label')).toContainText(version);
  });

  test('the kinds of settings stay in reach, and never cover what a link leads to', async ({
    page,
  }) => {
    await page.goto(url);
    const bar = page.locator('.tabs');
    for (const link of await bar.getByRole('link').all()) {
      await link.click();
      const target = page.locator((await link.getAttribute('href'))!);
      await expect(target).toBeInViewport();
      await expect
        .poll(async () => Math.round((await bar.boundingBox())!.y), { message: 'at the top' })
        .toBe(0);
      const { y, height } = (await bar.boundingBox())!;
      expect((await target.boundingBox())!.y).toBeGreaterThanOrEqual(y + height - 1);
      expect(height, 'one row').toBeLessThan(90);
    }
    // Nothing slides over it on the way down.
    const over = await bar.evaluate(async (el) => {
      const found = new Set<string>();
      const { width, height } = el.getBoundingClientRect();
      const end = el.parentElement!.getBoundingClientRect().bottom + scrollY - innerHeight;
      const start = el.previousElementSibling!.getBoundingClientRect().bottom + scrollY + 100;
      for (let y = start; y < end; y += 30) {
        scrollTo({ top: y, behavior: 'instant' });
        for (let x = 10; x < width; x += 40)
          for (const down of [4, height - 4]) {
            const top = document.elementFromPoint(x, down);
            if (top && !el.contains(top)) found.add(`${top.tagName} ${top.className} ${y}`);
          }
      }
      return [...found].slice(0, 5);
    });
    expect(over, 'over the bar').toEqual([]);
    // In a window this low it would take a quarter of the page.
    await page.setViewportSize({ width: 800, height: 320 });
    await expect(bar).toHaveCSS('position', 'static');
  });

  test('explains every setting of the panel, under the name it has there', async ({ page }) => {
    await page.goto(url);
    const names = (await page.locator('.group h4').allTextContents()).map((n) => n.trim());
    const p = await openPanel(page);
    for (const tab of ['text', 'colour', 'reading', 'audio', 'navigation'] as const) {
      await goTo(p, tab);
      const text = (await p.locator(`#a11yw-g-${tab}`).textContent())!;
      const id = { audio: 'sound', navigation: 'controls' }[tab as string] ?? tab;
      const here = await page.locator(`[aria-labelledby="f-${id}"] h4`).allTextContents();
      // Not in the panel by these names: several buttons, a link on the page, and off unless a site wants it.
      const other = ['Read aloud', 'Page structure', 'Skip to main content', 'Voice commands'];
      for (const name of here.map((n) => n.trim()))
        if (!other.includes(name)) expect(text, name).toContain(name);
    }
    expect(names.length).toBe(29);
  });
});

test.describe('showing the widget', () => {
  test('every button on the page opens the panel where its setting is', async ({ page }) => {
    await page.goto('/');
    await expect(trigger(page)).toBeVisible();
    const buttons = page.locator('[data-a11yw-open]');
    const tabs = await buttons.evaluateAll((els) =>
      els.map((e) => (e as HTMLElement).dataset.a11ywOpen),
    );
    expect(tabs.length).toBeGreaterThan(8);
    for (const [i, tab] of tabs.entries()) {
      await buttons.nth(i).click();
      await expect(panel(page).locator(`#a11yw-g-${tab as Tab}`), `button ${i}`).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(buttons.nth(i)).toBeFocused();
    }
  });

  test('the settings it suggests exist under these names', async ({ page }) => {
    await page.goto('/');
    const p = await openPanel(page);
    await expect(
      p.locator('#a11yw-g-main').getByRole('button', { name: 'Stop moving content' }),
    ).toBeVisible();
    await goTo(p, 'audio');
    await expect(p.getByRole('button', { name: 'Show an alert when sound plays' })).toBeVisible();
    await goTo(p, 'navigation');
    await expect(p.getByRole('button', { name: 'Make buttons bigger' })).toBeVisible();
  });

  test('the button follows the options, and the line to paste gives the same button elsewhere', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(trigger(page)).toBeVisible();
    const middle = page.viewportSize()!.width / 2;
    const line = page.locator('#line');
    await expect(line).toHaveText('<script src="/accessibility-widget/accessibility.js"></script>');

    await page.getByLabel('Bottom left').check();
    await page.getByLabel('Button colour').fill('#7a1fa2');
    await page.getByLabel('Address of your accessibility statement').fill('/help/"access"');
    await expect(trigger(page)).toHaveCSS('background-color', 'rgb(122, 31, 162)');
    expect((await trigger(page).boundingBox())!.x).toBeLessThan(middle);

    const text = (await line.textContent())!;
    await page.route('**/elsewhere', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><title>Elsewhere</title>${text}<h1>Elsewhere</h1>`,
      }),
    );
    await page.goto('/elsewhere');
    await expect(trigger(page)).toHaveCSS('background-color', 'rgb(122, 31, 162)');
    expect((await trigger(page).boundingBox())!.x).toBeLessThan(middle);
    await trigger(page).click();
    await expect(
      panel(page).getByRole('link', { name: 'Accessibility statement' }),
    ).toHaveAttribute('href', /\/help\/%22access%22$/);
  });

  test('a colour that white letters cannot be read on is refused', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Button colour').fill('#ffe000');
    await expect(page.locator('#o-colour-error')).toContainText('too light');
    await expect(page.locator('#line')).not.toContainText('ffe000');
  });

  test('copies the line, or selects it where copying is blocked', async ({
    page,
    context,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'only Chromium can be told to allow or block copying');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/');
    await page.getByRole('button', { name: 'Copy this line' }).click();
    await expect(page.locator('#copied')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      '<script src="/accessibility-widget/accessibility.js"></script>',
    );

    await page.evaluate(
      () => (navigator.clipboard.writeText = () => Promise.reject(new Error('blocked'))),
    );
    await page.getByRole('button', { name: 'Copy this line' }).click();
    await expect(page.locator('#copied')).toContainText('Select the line');
    expect(await page.evaluate(() => getSelection()!.toString())).toContain('accessibility.js');
  });
});
