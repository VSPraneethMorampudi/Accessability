import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { TABS, expect, goTo, host, openPanel, saved, test, trigger } from './fixtures';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function check(page: Page, what: string): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .include('#a11yw-host')
    .withTags(TAGS)
    .analyze();
  const found = violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  );
  expect(found, what).toEqual([]);
}

/**
 * Automated WCAG checks on the widget's own UI, in every language and colour scheme.
 * Automation catches roughly a third of issues: manual screen-reader testing is still a release
 * gate (docs/qa/release-checklist.md).
 */
for (const colorScheme of ['light', 'dark'] as const) {
  for (const lang of ['en', 'hi'] as const) {
    test(`every tab and the search pass axe (${colorScheme}, ${lang})`, async ({ page }) => {
      test.slow();
      await page.emulateMedia({ colorScheme });
      await saved(page, { lang });
      await page.goto('/e2e/gov.html');
      const p = await openPanel(page);
      for (const tab of TABS) {
        await goTo(p, tab);
        await check(page, tab);
      }
      await p.locator('.find').click();
      await p.getByRole('searchbox').fill(lang === 'en' ? 'text' : 'अक्षर');
      await check(page, 'search');
      await p.getByRole('searchbox').fill('xyz');
      await check(page, 'search without a match');
    });
  }
}

for (const contrast of ['dark', 'light', 'peach', 'invert'] as const) {
  test(`the panel passes axe in the visitor's own page colours (${contrast})`, async ({ page }) => {
    test.slow();
    await saved(page, { contrast, textSize: 150, highlightLinks: true, profile: 'screenReader' });
    await page.goto('/e2e/gov.html');
    const p = await openPanel(page);
    for (const tab of ['main', 'text', 'colour'] as const) {
      await goTo(p, tab);
      await check(page, tab);
    }
  });
}

test('the closed button passes axe on every kind of page', async ({ page }) => {
  for (const url of ['/', '/e2e/gov.html', '/e2e/px.html', '/e2e/spa.html', '/e2e/old.htm']) {
    await page.goto(url);
    await expect(trigger(page)).toBeVisible();
    await check(page, url);
  }
});

test('page structure and reader view pass axe', async ({ page }) => {
  await page.goto('/e2e/gov.html');
  const p = await openPanel(page, 'navigation');
  await p.getByRole('button', { name: 'Show page structure' }).click();
  await expect(host(page).getByRole('dialog', { name: 'Page structure' })).toBeVisible();
  await check(page, 'page structure');
  await page.keyboard.press('Escape');
  await goTo(p, 'reading');
  await p.getByRole('button', { name: 'Reader view' }).click();
  const reader = host(page).getByRole('dialog', { name: 'Reader view' });
  for (const colours of ['Light', 'Peach', 'Dark']) {
    await reader.getByRole('radio', { name: colours }).check();
    await check(page, `reader, ${colours}`);
  }
});
