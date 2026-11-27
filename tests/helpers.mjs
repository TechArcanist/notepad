// Shared helpers for the tests.
import { expect } from '@playwright/test';

/** Open the app fresh (no saved notes), and collect page errors and blocked requests. */
export async function openApp(page, path = '/') {
  const problems = [];
  page.on('pageerror', e => problems.push('page error: ' + e.message));
  page.on('console', m => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (/netlify\/scripts\/hud|favicon/i.test(t)) return; // not ours
    problems.push('console: ' + t);
  });
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('np-test-started')) { sessionStorage.setItem('np-test-started', '1'); localStorage.clear(); localStorage.setItem('np-toured', '1'); indexedDB.deleteDatabase('notepad-studio'); }
    window.__csp = [];
    document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI));
  });
  await page.goto(path);
  await expect(page.locator('#rail .ib').first()).toBeVisible();
  await page.waitForFunction(() => document.getElementById('plabel').textContent.includes('/'));
  return problems;
}

/** Draw a stroke on the page, in page coordinates. */
export async function drawStroke(page, points) {
  const box = await page.locator('#sheet').boundingBox();
  const z = parseInt(await page.locator('#zlabel').textContent(), 10) / 100;
  const at = ([x, y]) => [box.x + x * z, box.y + y * z];
  await page.mouse.move(...at(points[0])); await page.mouse.down();
  for (const p of points.slice(1)) await page.mouse.move(...at(p), { steps: 4 });
  await page.mouse.up();
}

export async function cspViolations(page) { return page.evaluate(() => window.__csp || []); }
