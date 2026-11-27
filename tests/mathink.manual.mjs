// Manual end-to-end check of "Convert maths to formula" (downloads the ~120 MB model, so it is not part of npm test).
// Run after a build, with the test server running:  node tests/serve.mjs 8799   then   node tests/mathink.manual.mjs
import { chromium } from '@playwright/test';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.clear(); localStorage.setItem('np-toured', '1'); localStorage.setItem('np-mathocr-ok', '1'); } });
await page.goto('http://localhost:8799/'); await page.waitForTimeout(800);

const box = await page.locator('#sheet').boundingBox(), z = parseInt(await page.locator('#zlabel').textContent(), 10) / 100;
const at = (x, y) => [box.x + x * z, box.y + y * z];
async function stroke(pts) { await page.mouse.move(...at(...pts[0])); await page.mouse.down(); for (const p of pts.slice(1)) await page.mouse.move(...at(...p), { steps: 6 }); await page.mouse.up(); }

await page.keyboard.press('p');
// "x" (two crossing strokes), then a small raised "2", then "+ 1"
await stroke([[100, 160], [160, 240]]); await stroke([[160, 160], [100, 240]]);
await stroke([[175, 125], [182, 112], [196, 110], [204, 120], [198, 134], [176, 156], [208, 156]]);
await stroke([[240, 200], [290, 200]]); await stroke([[265, 175], [265, 225]]);
await stroke([[320, 168], [334, 158], [334, 240]]);

await page.keyboard.press('Control+a');
await page.waitForTimeout(300);
const panel = await page.locator('#props').innerText();
console.log('panel:', panel.slice(0, 300).split('\n').join(' | '));
console.log('errors so far:', errors.length ? errors : 'none');
const btn = page.locator('#props button', { hasText: 'Convert maths to formula' });
if (!(await btn.count())) { await browser.close(); process.exit(1); }
await btn.click();
await page.locator('#dMath').waitFor({ state: 'visible', timeout: 600000 });
console.log('Read as LaTeX:', await page.locator('#fx').inputValue());
await page.locator('#dMath button[value="ok"]').click();
await page.waitForTimeout(2500);
console.log('Selected after insert:', await page.locator('#props .ph strong').textContent());
console.log('Page errors:', errors.length ? errors : 'none');
await page.screenshot({ path: 'test-results/mathink.png' });
await browser.close();
