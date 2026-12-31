import type { Page } from '@playwright/test';
import {
  TABS,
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

const htmlClass = (page: Page) => page.evaluate(() => document.documentElement.className);

test.describe('opening and closing', () => {
  test('never opens by itself, works with the keyboard, and returns focus on Escape', async ({
    page,
  }) => {
    await page.goto('/e2e/gov.html');
    await expect(trigger(page)).toBeVisible();
    await expect(panel(page)).toBeHidden();

    await page.keyboard.press('Alt+Shift+A');
    await expect(panel(page)).toBeVisible();
    await expect(page.locator('#a11yw-title')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(panel(page)).toBeHidden();
    await expect(trigger(page)).toBeFocused();
  });

  test('the button has a picture and a word on every screen, and stays small on phones', async ({
    page,
  }) => {
    await page.goto('/e2e/gov.html');
    const word = trigger(page).locator('.trigger-label');
    for (const width of [320, 412, 1280]) {
      await page.setViewportSize({ width, height: 760 });
      // Further down, where people read. At the top it also says what it is for: button.spec.ts.
      await page.evaluate(() => scrollTo(0, 300));
      await expect(trigger(page).locator('.trigger-uses')).toBeHidden();
      await expect(word).toHaveText('Accessibility');
      await expect(word).toBeInViewport({ ratio: 0.98 });
      // Browsers may report the old screen for a moment. Then the button measures again.
      await expect(async () => {
        const { width: w, height: h } = (await trigger(page).boundingBox())!;
        expect(h).toBeGreaterThanOrEqual(48);
        if (width < 640) expect(w * h).toBeLessThan(120 * 60);
      }).toPass({ timeout: 2000 });
    }
  });

  test('Tab stays inside the open panel', async ({ page }) => {
    await page.goto('/e2e/gov.html');
    await openPanel(page);
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press(i < 30 ? 'Tab' : 'Shift+Tab');
      expect(await page.evaluate(() => document.activeElement?.id)).toBe('a11yw-host');
    }
  });

  test('a press on the page beside the panel closes it', async ({ page }) => {
    await page.goto('/e2e/gov.html');
    await openPanel(page);
    await page.mouse.click(10, 100);
    await expect(panel(page)).toBeHidden();
  });

  test('a link of the page opens it on the right tab and gets the focus back', async ({ page }) => {
    await page.goto('/');
    const link = page.getByRole('button', { name: 'Colours hard to tell apart?' });
    await link.focus();
    await page.keyboard.press('Enter');
    await expect(panel(page).getByRole('tab', { name: 'Colour' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await page.keyboard.press('Escape');
    await expect(link).toBeFocused();
  });

  test('the link to a statement on the same page closes the panel and goes there', async ({
    page,
  }) => {
    await page.goto('/e2e/gov.html');
    const p = await openPanel(page);
    await p.getByRole('link', { name: 'Accessibility statement' }).click();
    await expect(p).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Accessibility statement' })).toBeInViewport();
  });

  test('hiding the button is for this visit only, can be undone, and a page link still opens the panel', async ({
    page,
  }) => {
    await page.goto('/e2e/gov.html');
    const hide = { name: 'Hide this button for this visit' };
    await (await openPanel(page)).getByRole('button', hide).click();
    await expect(trigger(page)).toBeHidden();
    const undo = host(page).getByRole('button', { name: 'Undo' });
    await expect(undo).toBeFocused();
    await undo.click();
    await expect(trigger(page)).toBeVisible();

    // Hidden again: a link on the page opens the panel on any device, without a keyboard shortcut.
    await (await openPanel(page)).getByRole('button', hide).click();
    await expect(trigger(page)).toBeHidden();
    await page.locator('[data-a11yw-open]').click();
    await expect(panel(page)).toBeVisible();

    // A new visit brings the button back.
    const fresh = await page.context().newPage();
    await fresh.goto('/e2e/gov.html');
    await expect(trigger(fresh)).toBeVisible();
    await fresh.close();
  });

  test('the button can sit on the other side', async ({ page }) => {
    await page.goto('/e2e/gov.html');
    const middle = page.viewportSize()!.width / 2;
    const p = await openPanel(page);
    await p.getByRole('button', { name: 'Move this button to the left' }).click();
    await page.keyboard.press('Escape');
    expect((await trigger(page).boundingBox())!.x).toBeLessThan(middle);
    await page.goto('/e2e/px.html');
    expect((await trigger(page).boundingBox())!.x).toBeLessThan(middle);
  });
});

test.describe('settings', () => {
  for (const [method, next] of [
    ['two files', '/e2e/px.html'],
    ['one line', '/'],
  ] as const) {
    test(`stay from page to page with no flash (${method})`, async ({ page }) => {
      await page.goto('/e2e/gov.html');
      const p = await openPanel(page);
      await p.getByRole('radio', { name: '150%' }).check();
      await expect(page.locator('html')).toHaveClass(/a11yw-text-150/);

      // On the next page it must be there before the widget itself has arrived.
      let widget = () => {};
      await page.route('**/a11yw.js*', async (route) => {
        await new Promise<void>((go) => (widget = go));
        await route.continue();
      });
      await page.goto(next, { waitUntil: 'commit' });
      await expect(page.locator('h1')).toBeVisible();
      expect(await htmlClass(page)).toContain('a11yw-text-150');
      await expect(host(page)).toHaveCount(0);
      widget();
      await expect(trigger(page)).toBeVisible();
      expect(await htmlClass(page)).toContain('a11yw-text-150');
    });
  }

  test('text size grows real text on sites sized in rem, in px, and on very old ones', async ({
    page,
  }) => {
    for (const url of ['/e2e/gov.html', '/e2e/px.html', '/e2e/old.htm']) {
      await page.goto(url);
      const p = page.locator('main p, td p').first();
      const size = () => p.evaluate((el) => el.getBoundingClientRect().height);
      const before = await size();
      await (await openPanel(page)).getByRole('radio', { name: '175%' }).check();
      await expect.poll(size, url).toBeGreaterThan(before * 1.3);
      await panel(page).getByRole('button', { name: 'Reset all' }).click();
      await expect.poll(size, url).toBe(before);
    }
  });

  test('every setting can be switched on, and Reset all returns the page to its original state', async ({
    page,
  }) => {
    await page.goto('/e2e/gov.html');
    const original = await htmlClass(page);
    const p = await openPanel(page);
    for (const tab of TABS.slice(1)) {
      await goTo(p, tab);
      const pane = p.locator(`#a11yw-g-${tab}`);
      for (const t of await pane.locator('button.toggle').all()) await t.click();
      for (const set of await pane.locator('fieldset:visible').all())
        await set.getByRole('radio').last().check();
    }
    await expect.poll(async () => (await htmlClass(page)).split(' ').length).toBeGreaterThan(12);
    await expect(page.locator('[data-a11yw="alt"]').first()).toBeAttached();
    await p.getByRole('button', { name: 'Reset all' }).click();
    await expect.poll(() => htmlClass(page)).toBe(original);
    await expect(page.locator('[data-a11yw="alt"]')).toHaveCount(0);
  });

  test('Undo takes back one step, also a reset', async ({ page }) => {
    await page.goto('/e2e/gov.html');
    const p = await openPanel(page);
    await p.getByRole('radio', { name: '150%' }).check();
    await p.getByRole('radio', { name: 'Peach' }).check();
    await expect(p.getByText('2 settings on', { exact: true })).toBeVisible();
    await p.getByRole('button', { name: 'Reset all' }).click();
    await expect(page.locator('html')).not.toHaveClass(/a11yw-/);
    const undo = p.getByRole('button', { name: 'Undo' });
    await undo.click();
    await expect(page.locator('html')).toHaveClass(
      /a11yw-text-150.*a11yw-contrast-peach|a11yw-contrast-peach.*a11yw-text-150/,
    );
    await undo.click();
    await expect(page.locator('html')).not.toHaveClass(/a11yw-contrast/);
    await expect(page.locator('html')).toHaveClass(/a11yw-text-150/);
  });

  test('stopping movement also stops a carousel that asks for reduced motion', async ({ page }) => {
    await page.goto('/e2e/gov.html');
    const active = () => page.locator('.carousel .active').textContent();
    const first = await active();
    await expect.poll(active, { timeout: 3000 }).not.toBe(first);
    const p = await openPanel(page);
    await p.locator('#a11yw-g-main').getByRole('button', { name: 'Stop moving content' }).click();
    const stoppedAt = await active();
    await page.waitForTimeout(2200);
    expect(await active()).toBe(stoppedAt);
  });

  test('forced colours switch the colour settings off and say why', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto('/e2e/gov.html');
    const p = await openPanel(page, 'colour');
    // Disabled for assistive tech too: the radios inside the disabled fieldset report disabled.
    for (const r of await p.getByRole('group', { name: 'Page colours' }).getByRole('radio').all())
      await expect(r).toBeDisabled();
    await expect(p.getByRole('note').filter({ visible: true }).first()).toContainText(
      'high contrast mode',
    );
  });

  test('the panel switches to Hindi, and follows the page when its language changes', async ({
    page,
  }) => {
    await page.goto('/e2e/gov.html');
    const p = await openPanel(page);
    await p.getByRole('button', { name: 'हिन्दी' }).click();
    await expect(p.getByRole('heading', { level: 2 })).toHaveText('सुलभता विकल्प');
    await expect(p).toHaveAttribute('lang', 'hi');

    await page.evaluate(() => localStorage.clear());
    await page.goto('/e2e/spa.html');
    await expect(trigger(page)).toHaveAccessibleName(/^Accessibility: /);
    await page.getByRole('button', { name: 'हिन्दी' }).click();
    await expect(trigger(page)).toHaveAccessibleName(/^सुलभता: /);
  });

  test('single-page app: settings survive a new view, and pictures that arrive later are covered too', async ({
    page,
  }) => {
    await page.goto('/e2e/spa.html');
    const p = await openPanel(page, 'reading');
    await p.getByRole('radio', { name: 'Hide all' }).check();
    await page.keyboard.press('Escape');
    await page.getByRole('link', { name: 'Reports' }).click();
    await expect(
      page.locator('[data-a11yw="alt"]', { hasText: 'Chart of monthly visits' }),
    ).toBeVisible();
  });
});

test.describe('fits', () => {
  test('a 320px screen on every tab, in both languages and with the largest text (WCAG 1.4.10)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    for (const lang of ['en', 'hi']) {
      for (const textSize of [100, 200]) {
        await page.goto('/e2e/gov.html');
        await page.evaluate((s) => localStorage.setItem('a11yw:v1', JSON.stringify(s)), {
          v: 1,
          lang,
          textSize,
        });
        await page.reload();
        const p = await openPanel(page);
        for (const tab of TABS) {
          await goTo(p, tab);
          const over = await p.evaluate((dlg) =>
            [dlg, dlg.querySelector('.body')!, dlg.querySelector('.tabs')!].map(
              (el) => el.scrollWidth - el.clientWidth,
            ),
          );
          expect(Math.max(...over), `${lang} ${textSize}% ${tab}`).toBeLessThanOrEqual(0);
        }
        expect((await p.boundingBox())!.width).toBeLessThanOrEqual(320);
      }
    }
  });

  test('a finger: every control is at least 44 by 44 px (WCAG 2.5.8 asks for 24)', async ({
    page,
  }) => {
    await page.goto('/e2e/gov.html');
    const p = await openPanel(page);
    for (const tab of TABS) {
      await goTo(p, tab);
      const small = await p.evaluate((dlg) =>
        [...dlg.querySelectorAll<HTMLElement>('button, select, a, label.opt')]
          .map((el) => ({ t: el.textContent?.trim().slice(0, 30), r: el.getBoundingClientRect() }))
          .filter(({ r }) => r.width > 0 && (r.height < 44 || r.width < 44))
          .map(({ t, r }) => `${t} ${Math.round(r.width)}x${Math.round(r.height)}`),
      );
      expect(small, tab).toEqual([]);
    }
  });

  test('a low window, such as a laptop zoomed to 400%: everything can be reached by scrolling', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 256 });
    await page.goto('/e2e/gov.html');
    const p = await openPanel(page);
    const reset = p.getByRole('button', { name: 'Reset all' });
    await reset.scrollIntoViewIfNeeded();
    await expect(reset).toBeInViewport();
  });

  test('the page itself, with every way of making text bigger', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await saved(page, { textSize: 200, textSpacing: 3, font: 'dyslexia', lineHeight: 2 });
    await page.goto('/');
    await expect(trigger(page)).toBeVisible();
    expect(await sideways(page)).toBeLessThanOrEqual(0);
  });
});
