// Phone-sized screen checks (Pixel 7 size, touch).
import { test, expect } from '@playwright/test';
import { openApp } from './helpers.mjs';

test('fits a phone screen: no sideways page scroll, tools reachable', async ({ page }) => {
  await openApp(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const lastTool = page.locator('#g-voice');
  await lastTool.scrollIntoViewIfNeeded();
  await expect(lastTool).toBeVisible();
  await lastTool.click();
  await expect(page.locator('#railPop')).toBeVisible();
  const pop = await page.locator('#railPop').boundingBox(), vw = page.viewportSize().width;
  expect(pop.x).toBeGreaterThanOrEqual(0);
  expect(pop.x + pop.width).toBeLessThanOrEqual(vw + 1);
});

test('dialogs fit on a phone', async ({ page }) => {
  await openApp(page);
  const vw = page.viewportSize().width;
  for (const open of ['#help', '#books']) {
    if (open === '#help' || open === '#pagecfg') await page.locator('#moreBtn').click(); // these live in the More menu
    await page.locator(open).click();
    const d = await page.locator('dialog[open]').boundingBox();
    expect(d.x).toBeGreaterThanOrEqual(0);
    expect(d.x + d.width).toBeLessThanOrEqual(vw + 1);
    await page.keyboard.press('Escape');
  }
});
