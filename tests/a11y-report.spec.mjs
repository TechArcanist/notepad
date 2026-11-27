// Prints every accessibility finding (including minor ones) without failing. Run: npx playwright test a11y-report
import { test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { openApp } from './helpers.mjs';

test('accessibility report (informational)', async ({ page }) => {
  await openApp(page);
  const r = await new AxeBuilder({ page }).analyze();
  for (const v of r.violations) console.log('[' + v.impact + '] ' + v.id + ': ' + v.help + ' (' + v.nodes.length + ') e.g. ' + v.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | '));
  if (!r.violations.length) console.log('No accessibility findings.');
});
