import type { Page } from '@playwright/test';
import { expect, host, openPanel, panel, saved, test, trigger } from './fixtures';

const NAME = 'Accessibility: bigger text, colours, read aloud';

test.describe('the button says what it is for', () => {
  const uses = (page: Page) => trigger(page).locator('.trigger-uses');
  const mark = async (page: Page) => {
    const at = async (sel: string) => (await trigger(page).locator(sel).boundingBox())!;
    const [icon, word] = [await at('svg'), await at('.trigger-label')];
    return [icon.x, icon.y, word.x, word.y].map(Math.round);
  };

  test('at the top of the page; reading on makes it small, and nothing on it jumps', async ({
    page,
  }) => {
    await page.goto('/e2e/everything.html');
    await expect(uses(page)).toBeVisible();
    await expect(uses(page)).toHaveText('bigger text, colours, read aloud');
    await expect(trigger(page)).toHaveAccessibleName(NAME);
    const before = await mark(page);
    await page.evaluate(() => scrollTo(0, 600));
    await expect(uses(page)).toBeHidden();
    expect(await mark(page)).toEqual(before);
    // The name stays the same: voice control and screen readers find it by the same words.
    await expect(trigger(page)).toHaveAccessibleName(NAME);
    await page.evaluate(() => scrollTo(0, 0));
    await expect(uses(page)).toBeVisible();
  });

  test('not any more once the panel was opened, or with a setting on', async ({ page }) => {
    await page.goto('/e2e/everything.html');
    await openPanel(page);
    await page.keyboard.press('Escape');
    await expect(uses(page)).toBeHidden();
    await page.reload();
    await expect(trigger(page)).toBeVisible();
    await expect(uses(page)).toBeHidden();
  });

  test('shows how many settings are on instead', async ({ page }) => {
    await saved(page, { contrast: 'dark', boldText: true });
    await page.goto('/e2e/everything.html');
    await expect(trigger(page)).toHaveAccessibleName(`${NAME}, 2 settings on`);
    await expect(uses(page)).toBeHidden();
  });
});

test.describe('hiding the button for good', () => {
  const hide = async (page: Page) => {
    const p = await openPanel(page);
    await p.getByRole('button', { name: 'Hide this button for this visit' }).click();
  };
  const always = (page: Page) => host(page).getByRole('button', { name: "Don't show it again" });

  test('it stays away, the page link opens the panel, and the panel brings it back', async ({
    page,
  }) => {
    await page.goto('/e2e/gov.html');
    await hide(page);
    await always(page).click();
    await expect(trigger(page)).toBeHidden();
    await expect(host(page).locator('[part="undo"]')).toContainText('“Accessibility options”');

    // Another day: a new window, where the visit's own memory is empty.
    const later = await page.context().newPage();
    await later.goto('/e2e/gov.html');
    await later.waitForTimeout(3500);
    await expect(trigger(later)).toBeHidden();
    await later.locator('[data-a11yw-open]').click();
    await expect(panel(later)).toBeVisible();
    await panel(later).getByRole('button', { name: 'Show the accessibility button again' }).click();
    await later.keyboard.press('Escape');
    await expect(trigger(later)).toBeVisible();
    await later.close();
  });

  test('never strands anyone: on a phone page without another way in, it shows', async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'With a keyboard there is always the shortcut');
    await page.goto('/e2e/px.html');
    await hide(page);
    await expect(trigger(page)).toBeHidden();
    await expect(always(page)).toBeHidden(); // not offered here

    await page.evaluate(() =>
      localStorage.setItem('a11yw:v1', JSON.stringify({ v: 1, hidden: 'always' })),
    );
    await page.reload();
    await expect(trigger(page)).toBeVisible({ timeout: 8000 });
  });
});

test.describe("with Bhashini, the government's translation plugin", () => {
  const LINK = 'Change page language';
  const pick = async (page: Page, name: string) => {
    await page.locator('.bhashini-dropdown-btn').click();
    await page.getByRole('option', { name }).click();
  };

  for (const [how, url] of [
    ['a new page load', '/e2e/bhashini.html'],
    ['no page load', '/e2e/bhashini.html?still'],
  ] as const)
    test(`the panel speaks the language chosen there (${how})`, async ({ page }) => {
      await page.goto(url);
      await expect(trigger(page)).toHaveAccessibleName(NAME);
      await pick(page, 'Hindi');
      await expect(page.locator('h1')).toHaveText('राशन कार्ड');
      await expect(trigger(page)).toHaveAccessibleName('सुलभता: बड़े अक्षर, रंग, आवाज़');
      expect(await page.evaluate(() => document.documentElement.lang)).toBe('en');
      // A language the panel can't speak: the page's own.
      await pick(page, 'Tamil');
      await expect(trigger(page)).toHaveAccessibleName(NAME);
      // What people choose in the panel itself counts for more.
      const p = await openPanel(page);
      await p.locator('.lang').click();
      await expect(p).toHaveAttribute('lang', 'hi');
      await page.keyboard.press('Escape');
      await pick(page, 'English');
      await expect(trigger(page)).toHaveAccessibleName(/^सुलभता/);
    });

  test('without the plugin, its stored choice means nothing', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('preferredLanguage', 'hi'));
    await page.goto('/e2e/gov.html');
    await expect(trigger(page)).toHaveAccessibleName(/^Accessibility/);
  });

  test('"Change page language" leads to its list and opens it', async ({ page }) => {
    await page.goto('/e2e/bhashini.html');
    const button = page.locator('.bhashini-dropdown-btn');
    await expect(button).toBeVisible();
    const p = await openPanel(page);
    await p.getByRole('button', { name: LINK }).click();
    await expect(p).toBeHidden();
    await expect(button).toBeFocused();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('option', { name: 'Hindi' })).toBeVisible();

    // Pages without a language switch don't offer it.
    await page.goto('/e2e/gov.html');
    await openPanel(page);
    await expect(panel(page).getByRole('button', { name: 'Reader view' }).first()).toBeVisible();
    await expect(panel(page).getByRole('button', { name: LINK })).toHaveCount(0);
  });
});
