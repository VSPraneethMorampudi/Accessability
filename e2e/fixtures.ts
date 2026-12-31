import { test as base, expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

/** Collects CSP violations and page errors; every test asserts there are none. */
export const test = base.extend<{ problems: string[] }>({
  page: async ({ page, browserName }, use) => {
    // Playwright's Safari engine for Windows can't open WebM films, and never reports a page that has
    // one as loaded. Every check here waits for what it needs anyway.
    if (browserName === 'webkit') {
      const [goto, reload] = [page.goto.bind(page), page.reload.bind(page)];
      page.goto = (url, options) => goto(url, { waitUntil: 'domcontentloaded', ...options });
      page.reload = (options) => reload({ waitUntil: 'domcontentloaded', ...options });
    }
    await use(page);
  },
  problems: [
    async ({ page }, use) => {
      const problems: string[] = [];
      await page.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', (e) => {
          (window as unknown as { __csp: string[] }).__csp ??= [];
          (window as unknown as { __csp: string[] }).__csp.push(
            `${e.violatedDirective} ${e.blockedURI}`,
          );
        });
      });
      page.on('pageerror', (err) => problems.push(`pageerror: ${err.message}`));
      page.on('console', (msg) => {
        // Firefox reports fonts it was still loading when the page was left (NS_BINDING_ABORTED).
        if (msg.type() === 'error' && !msg.text().includes('status=2152398850'))
          problems.push(`console: ${msg.text()}`);
      });
      await use(problems);
      const csp = await page
        .evaluate(() => (window as unknown as { __csp?: string[] }).__csp ?? [])
        .catch(() => []);
      expect([...problems, ...csp.map((c) => `csp: ${c}`)]).toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

export const TABS = ['main', 'text', 'colour', 'reading', 'audio', 'navigation'] as const;
export type Tab = (typeof TABS)[number];

export const host = (page: Page): Locator => page.locator('#a11yw-host');
export const trigger = (page: Page): Locator => host(page).locator('.trigger');
export const panel = (page: Page): Locator => host(page).locator('#a11yw-panel');
export const player = (page: Page): Locator =>
  host(page).getByRole('region', { name: /Reading aloud|पढ़/ });

export async function openPanel(page: Page, tab?: Tab): Promise<Locator> {
  await trigger(page).click();
  const p = panel(page);
  await expect(p).toBeVisible();
  if (tab) await goTo(p, tab);
  return p;
}

/** Chooses a tab. Its settings are then the only ones in view. */
export async function goTo(p: Locator, tab: Tab): Promise<void> {
  await p.locator(`#a11yw-t-${tab}`).click();
  await expect(p.locator(`#a11yw-g-${tab}`)).toBeVisible();
}

/** Starts the page as if the visitor had made these choices before. */
export async function saved(page: Page, settings: Record<string, unknown>): Promise<void> {
  await page.addInitScript((s) => {
    // Only on the first page, so that what a test changes afterwards stays.
    if (!localStorage.getItem('a11yw:v1'))
      localStorage.setItem('a11yw:v1', JSON.stringify({ v: 1, ...s }));
  }, settings);
}

/** How many pixels the page can be scrolled sideways. */
export const sideways = (page: Page): Promise<number> =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
