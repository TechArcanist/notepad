// Core flows. Run with: npm test
import { test, expect } from '@playwright/test';
import { openApp, drawStroke, cspViolations } from './helpers.mjs';

test('loads cleanly, with no errors and nothing blocked', async ({ page }) => {
  const problems = await openApp(page);
  await expect(page.locator('#plabel')).toHaveText('1 / 1');
  await expect(page.locator('#rail .ib')).toHaveCount(13);
  expect(await cspViolations(page)).toEqual([]);
  expect(problems).toEqual([]);
});

test('drawing, undo and redo', async ({ page }) => {
  await openApp(page);
  await expect(page.locator('#undo')).toBeDisabled();
  await drawStroke(page, [[100, 100], [200, 140], [300, 100]]);
  await expect(page.locator('#undo')).toBeEnabled();
  await page.locator('#undo').click();
  await expect(page.locator('#redo')).toBeEnabled();
  await page.locator('#redo').click();
  await expect(page.locator('#undo')).toBeEnabled();
});

test('typing on the page is saved and still there after a reload', async ({ page }) => {
  await openApp(page);
  await page.keyboard.press('t');
  const box = await page.locator('#sheet').boundingBox();
  await page.mouse.click(box.x + 120, box.y + 120);
  await page.locator('#ted').fill('Photosynthesis needs light');
  await page.keyboard.press('Escape');
  await expect(page.locator('#saved')).toHaveText('Saved', { timeout: 5000 });
  await page.reload();
  await page.locator('#searchBtn').click();
  await page.locator('#sq').fill('photosynthesis');
  await expect(page.locator('#sres .where')).toHaveCount(1);
});

test('templates, flashcards and the page list', async ({ page }) => {
  await openApp(page);
  await page.locator('#tplBtn').click();
  await page.locator('#tpls button', { hasText: 'Flashcards (study mode)' }).click();
  await expect(page.locator('#plabel')).toHaveText('1 / 1'); // the empty first page is replaced
  await page.locator('#addpage').click();
  await expect(page.locator('#plabel')).toHaveText('2 / 2');
  await page.locator('#g-study').click();
  await page.locator('#t-study').click();
  await expect(page.locator('#stCount')).toContainText('No cards');
});

test('command palette runs a command', async ({ page }) => {
  await openApp(page);
  await page.keyboard.press('Control+k');
  await page.locator('#cmdq').fill('daily planner');
  await page.keyboard.press('Enter');
  await expect(page.locator('#plabel')).toHaveText('1 / 1');
  await expect(page.locator('#toastt')).toContainText('Daily planner added');
});

test('exports a PDF', async ({ page }) => {
  await openApp(page);
  await drawStroke(page, [[100, 100], [250, 160]]);
  const download = page.waitForEvent('download');
  await page.locator('#exportBtn').click();
  await page.locator('[data-act="pdf1"]').click();
  const d = await download;
  expect(d.suggestedFilename()).toMatch(/\.pdf$/);
});

test('a share link opens view-only, and outside pictures are removed', async ({ page }) => {
  await openApp(page);
  const link = await page.evaluate(async () => {
    const nb = { name: 'Shared test', pages: [{ id: 'p', w: 794, h: 1123, paper: 'plain', pcolor: 'white', items: [
      { k: 'text', text: 'Hello class', x: 50, y: 50, w: 200, font: 'sans', size: 20, color: '#000', bold: false, italic: false, align: 'left', bg: 'none', rot: 0 },
      { k: 'image', kind: 'photo', src: 'https://example.com/tracker.png', x: 50, y: 150, w: 100, h: 100, rot: 0 }] }] };
    const z = new Uint8Array(await new Response(new Blob([JSON.stringify(nb)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
    let s = ''; z.forEach(b => { s += String.fromCharCode(b); });
    return '/#nb=' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  });
  const outside = [];
  page.on('request', r => { if (r.url().includes('example.com')) outside.push(r.url()); });
  await page.goto(link);
  await expect(page.locator('#vbar')).toBeVisible();
  await expect(page.locator('body')).toHaveClass(/viewonly/);
  await expect(page.locator('#bookname')).toHaveValue('Shared test');
  expect(outside).toEqual([]);
});

test('page settings: infinite whiteboard grows', async ({ page }) => {
  await openApp(page);
  await page.locator('#moreBtn').click();
  await page.locator('#pagecfg').click();
  await page.locator('#psz').selectOption('inf');
  await page.locator('#dPage button[value="ok"]').click();
  const w = await page.locator('#sheet').evaluate(e => e.getBoundingClientRect().width);
  expect(w).toBeGreaterThan(1500);
});

test('numbering: each tap places the next number', async ({ page }) => {
  await openApp(page);
  await page.keyboard.press('i');
  await expect(page.locator('#stmNext')).toBeVisible();
  const box = await page.locator('#sheet').boundingBox();
  for (let i = 0; i < 3; i++) await page.mouse.click(box.x + 100 + i * 60, box.y + 120);
  await expect(page.locator('#stmNext')).toHaveValue('4');
  await page.locator('#undo').click();
  await page.locator('#stmReset').click();
  await expect(page.locator('#stmNext')).toHaveValue('1');
});

test('screenshot: drag a box to capture part of the page', async ({ page }) => {
  await openApp(page);
  await drawStroke(page, [[100, 100], [200, 140], [300, 100]]);
  await page.keyboard.press('x');
  const box = await page.locator('#sheet').boundingBox();
  await page.mouse.move(box.x + 60, box.y + 60); await page.mouse.down();
  await page.mouse.move(box.x + 320, box.y + 200, { steps: 6 }); await page.mouse.up();
  await expect(page.locator('#dSnip')).toBeVisible();
  expect(await page.locator('#snipImg').getAttribute('src')).toMatch(/^data:image\/png/);
  await page.locator('#snipAdd').click();
  await expect(page.locator('#props')).toContainText('Picture');
});

for (const width of [1280, 1366, 1920]) {
  test('toolbars fit without sideways scrolling at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await openApp(page);
    for (const bar of ['.top', '.stylebar']) {
      const m = await page.locator(bar).evaluate(e => [e.scrollWidth, e.clientWidth]);
      expect(m[0], bar + ' overflows').toBeLessThanOrEqual(m[1]);
    }
    expect((await page.locator('.top').boundingBox()).height, 'top bar is one row').toBeLessThan(60);
  });
}

test('crop tool: big view, zoom, exact numbers and arrow-key nudging', async ({ page }) => {
  await openApp(page);
  const png = await page.evaluate(() => { // a made-up 3000 x 2000 picture with a marked corner
    const c = document.createElement('canvas'); c.width = 3000; c.height = 2000; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 3000, 2000); g.fillStyle = '#c00'; g.fillRect(2400, 1500, 400, 300);
    return c.toDataURL('image/png').split(',')[1];
  });
  await page.locator('#fImage').setInputFiles({ name: 'big.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await page.locator('#props button', { hasText: /^Crop/ }).first().click();
  await expect(page.locator('#dCrop')).toBeVisible();
  // the view is large and has one canvas pixel per screen pixel (sharp)
  const sz = await page.locator('#ccv').evaluate(c => { const r = c.getBoundingClientRect(); return { w: r.width, h: r.height, px: c.width, dpr: devicePixelRatio }; });
  expect(sz.w).toBeGreaterThan(700); expect(sz.h).toBeGreaterThan(300);
  expect(Math.abs(sz.px - sz.w * sz.dpr)).toBeLessThan(2);
  // all 3000 x 2000 pixels are kept (nothing was shrunk on the way in)
  await expect(page.locator('#cW')).toHaveValue('3000'); await expect(page.locator('#cH')).toHaveValue('2000');
  // scrolling over the picture zooms in
  const before = await page.locator('#cZoomLbl').textContent();
  const b = await page.locator('#ccv').boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.wheel(0, -400);
  await expect(page.locator('#cZoomLbl')).not.toHaveText(before);
  // exact numbers, then arrow keys move the box one pixel (Shift: ten)
  await page.locator('#cW').fill('1000'); await page.locator('#cW').dispatchEvent('change');
  await page.locator('#cH').fill('800'); await page.locator('#cH').dispatchEvent('change');
  await page.locator('#cX').fill('100'); await page.locator('#cX').dispatchEvent('change');
  await page.locator('#cY').fill('50'); await page.locator('#cY').dispatchEvent('change');
  await page.locator('#ccv').focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Shift+ArrowDown');
  await expect(page.locator('#cX')).toHaveValue('101'); await expect(page.locator('#cY')).toHaveValue('60');
  await page.locator('#cok').click();
  await expect(page.locator('#dCrop')).toBeHidden();
});

test('selecting something never zooms or moves the page', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openApp(page);
  // two rectangles: one in the middle, one at the right edge where the panel appears
  for (const x of [200, 620]) { await page.keyboard.press('r'); await drawStroke(page, [[x, 150], [x + 130, 260]]); }
  await page.keyboard.press('v');
  const state = () => page.evaluate(() => { const r = document.getElementById('sheet').getBoundingClientRect(); return [document.getElementById('zlabel').textContent, Math.round(r.left), Math.round(r.top), Math.round(r.width), document.getElementById('desk').clientWidth]; });
  await page.mouse.click(5 + (await page.locator('#desk').boundingBox()).x, 400); // nothing selected
  const before = await state();
  const sheet = await page.locator('#sheet').boundingBox(), z = parseInt(before[0], 10) / 100;
  for (const x of [200, 620]) {
    await page.mouse.click(sheet.x + x * z, sheet.y + 205 * z); // the rectangle's left edge
    await expect(page.locator('#props .ph')).toBeVisible();
    expect(await state(), 'nothing moved when selecting').toEqual(before);
    // the panel does not cover what was selected
    const p = await page.locator('#props').boundingBox(), l = sheet.x + x * z, r = sheet.x + (x + 130) * z;
    expect(p.x >= r - 1 || p.x + p.width <= l + 1, 'panel is beside the selection').toBe(true);
    await page.keyboard.press('Escape');
    expect(await state()).toEqual(before);
  }
});

// what Google Sheets puts on the clipboard: an HTML table plus tab-separated text
const paste = (page, selector, html, text) => page.evaluate(([selector, html, text]) => {
  const dt = new DataTransfer(); if (html) dt.setData('text/html', html); dt.setData('text/plain', text);
  (selector ? document.querySelector(selector) : document.body).dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
}, [selector, html, text]);
const SHEET_HTML = '<meta charset="utf-8"><google-sheets-html-origin><style>td{border:1px solid}</style><table xmlns="http://www.w3.org/1999/xhtml"><tbody><tr><td>Name</td><td>Marks</td><td>Note</td></tr><tr><td>Asha</td><td>91</td><td>good<br>work</td></tr><tr><td>Ravi</td><td>78</td><td></td></tr></tbody></table>';
const SHEET_TEXT = 'Name\tMarks\tNote\nAsha\t91\t"good\nwork"\nRavi\t78\t';

test('pasting spreadsheet cells on the page makes a table', async ({ page }) => {
  await openApp(page);
  await paste(page, null, SHEET_HTML, SHEET_TEXT);
  await expect(page.locator('#props .ph strong')).toHaveText('Table');
  await expect(page.locator('#toast')).toContainText('3 × 3');
  // plain tab-separated text (no HTML) works too
  await page.keyboard.press('Escape');
  await paste(page, null, '', 'a\tb\nc\td');
  await expect(page.locator('#toast')).toContainText('2 × 2');
});

test('pasting several cells into a table cell fills the cells and grows the table', async ({ page }) => {
  await openApp(page);
  await page.locator('#g-insert').click(); await page.locator('#t-table').click();
  await page.locator('#tgrid span[data-r="2"][data-c="2"]').click();
  await expect(page.locator('#ted')).toBeVisible();
  await paste(page, '#ted', SHEET_HTML, SHEET_TEXT);
  await expect(page.locator('#ted')).toBeHidden();
  await expect(page.locator('#props .ph strong')).toHaveText('Table');
  // the 2 x 2 table grew to 3 x 3: typing in cells shows what landed there
  await page.locator('#searchBtn').click(); await page.locator('#dSearch input[type=search]').first().fill('Ravi');
  await expect(page.locator('#dSearch')).toContainText('Name · Marks · Note');
});
