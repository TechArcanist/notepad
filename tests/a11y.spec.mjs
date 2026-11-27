// Accessibility checks with axe-core: fails on serious or critical problems.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { openApp } from './helpers.mjs';

async function scan(page) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  return r.violations.filter(v => ['serious', 'critical'].includes(v.impact))
    .map(v => v.id + ': ' + v.help + ' → ' + v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | '));
}

test('main screen has no serious accessibility problems', async ({ page }) => {
  await openApp(page);
  expect(await scan(page)).toEqual([]);
});

test('dialogs have no serious accessibility problems', async ({ page }) => {
  await openApp(page);
  for (const open of ['#help', '#pagecfg', '#books', '#searchBtn']) {
    if (open === '#help' || open === '#pagecfg') await page.locator('#moreBtn').click(); // these live in the More menu
    await page.locator(open).click();
    await page.waitForTimeout(200);
    expect(await scan(page), 'dialog opened by ' + open).toEqual([]);
    await page.keyboard.press('Escape');
  }
});

test('every button has a name screen readers can read', async ({ page }) => {
  await openApp(page);
  const unnamed = await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => {
    const r = b.getBoundingClientRect(); if (!r.width && !b.closest('#railPop,#shapeMenu,#stickerMenu,.menu')) return false;
    return !(b.getAttribute('aria-label') || b.title || b.textContent.trim());
  }).map(b => b.id || b.outerHTML.slice(0, 80)));
  expect(unnamed).toEqual([]);
});
