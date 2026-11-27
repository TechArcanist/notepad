// Takes the screenshots used on the About page and in link previews.
// Run after a build, with the test server running:  node tests/serve.mjs 8799  then  node tests/screens.mjs
import { chromium, devices } from '@playwright/test';
import fs from 'node:fs';

const BASE = 'http://localhost:8799/';
fs.mkdirSync('screens', { recursive: true });
const browser = await chromium.launch();

async function fresh(ctxOpts) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const phone = !!ctxOpts.isMobile;
  await page.addInitScript(ph => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.clear(); localStorage.setItem('np-toured', '1'); localStorage.setItem('np-pages', ph ? '' : '1'); indexedDB.deleteDatabase('notepad-studio'); } }, phone);
  await page.goto(BASE); await page.waitForTimeout(800);
  await page.addStyleTag({ content: '#toast{display:none!important}' }); // keep notifications out of the pictures
  return { ctx, page };
}
async function stroke(page, pts) {
  const b = await page.locator('#sheet').boundingBox(), z = parseInt(await page.locator('#zlabel').textContent(), 10) / 100;
  await page.mouse.move(b.x + pts[0][0] * z, b.y + pts[0][1] * z); await page.mouse.down();
  for (const p of pts.slice(1)) await page.mouse.move(b.x + p[0] * z, b.y + p[1] * z, { steps: 3 });
  await page.mouse.up();
}
const wave = (x, y, n, a) => Array.from({ length: n }, (_, i) => [x + i * 7, y + Math.sin(i / 2.2) * a]);

// 1) Main screen: a daily planner with handwriting, a highlight and a sticky note
{
  const { ctx, page } = await fresh({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 });
  await page.locator('#tplBtn').click(); await page.locator('#tpls button', { hasText: 'Daily planner' }).click(); await page.waitForTimeout(300);
  await page.keyboard.press('p');
  await stroke(page, wave(150, 250, 30, 5)); await stroke(page, wave(150, 293, 24, 4)); await stroke(page, wave(150, 336, 34, 5));
  await page.locator('#presets .pre').nth(4).click(); await stroke(page, [[140, 336], [400, 336]]);
  await page.keyboard.press('n'); const b = await page.locator('#sheet').boundingBox();
  await page.mouse.click(b.x + 520, b.y + 620); await page.locator('#ted').fill('Revise chapter 4 before Friday!'); await page.keyboard.press('Escape');
  await page.keyboard.press('v'); await page.mouse.click(b.x + 5, b.y + 5);
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'screens/main.png' });
  await page.setViewportSize({ width: 1200, height: 630 }); await page.waitForTimeout(400);
  await page.screenshot({ path: 'og-image.png' });
  await ctx.close();
}
// 2) Study: flashcard quiz
{
  const { ctx, page } = await fresh({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 });
  await page.locator('#tplBtn').click(); await page.locator('#tpls button', { hasText: 'Flashcards (study mode)' }).click(); await page.waitForTimeout(300);
  await page.keyboard.press('v');
  const b = await page.locator('#sheet').boundingBox(), z = parseInt(await page.locator('#zlabel').textContent(), 10) / 100;
  await page.mouse.dblclick(b.x + 91 * z, b.y + 212 * z);
  const qa = ['What gas do plants absorb?', 'Carbon dioxide', 'Speed of light?', 'About 300,000 km/s', 'Who wrote Hamlet?', 'William Shakespeare'];
  for (const s of qa) { await page.locator('#ted').fill(s); await page.keyboard.press('Tab'); }
  await page.keyboard.press('Escape');
  await page.locator('#g-study').click(); await page.locator('#t-study').click();
  await page.locator('#stShuffle').uncheck(); await page.locator('#stStart').click(); await page.locator('#stShow').click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'screens/study.png' });
  await ctx.close();
}
// 3) Phone
{
  const { ctx, page } = await fresh({ ...devices['Pixel 7'] });
  await page.locator('#tplBtn').click(); await page.locator('#tpls button b', { hasText: /^To-do list$/ }).click(); await page.waitForTimeout(300);
  await page.keyboard.press('p');
  const tick = (x, y) => [[x, y], [x + 6, y + 7], [x + 18, y - 10]];
  for (const y of [150, 188, 226]) await stroke(page, tick(56, y));
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'screens/phone.png' });
  await ctx.close();
}
await browser.close();
console.log('Screenshots saved: screens/main.png, screens/study.png, screens/phone.png, og-image.png');
