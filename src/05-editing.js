/* ================= typing directly on the page ================= */
function openText(o) {
  finishEdit();
  let it = o.item; const isNew = !it;
  if (isNew) {
    const sticky = o.sticky, bg = sticky ? (st.stickyBg !== 'none' ? st.stickyBg : 'yellow') : st.textBg;
    it = stamp({ k: 'text', text: '', font: st.tfont, size: sticky ? Math.max(14, st.tsize - 2) : st.tsize, color: bg !== 'none' ? '#111827' : st.color, bold: st.tbold, italic: st.tital, align: st.talign, bg, rot: 0, x: o.at[0], y: o.at[1], w: bg !== 'none' ? 220 : 40 });
    if (sticky) { it.x -= 24; it.y -= 18; }
    it.y -= it.size * 0.65;
    layText(it);
  }
  if (sel.length) { sel = []; buildProps(); }
  ed = { kind: 'text', it, isNew, snap: snap(), orig: JSON.stringify(serItem(it)), auto: isNew && !hasBg(it) };
  hideItem = it; syncTextBar(it);
  const ta = $('ted'); ta.value = it.text; ta.hidden = false; styleEditor(); endFast(); redraw();
  setTimeout(() => { if (ed && ed.it === it) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } }, 0);
}
function openCell(it, r, c) {
  finishEdit();
  if (sel.length) { sel = []; buildProps(); }
  ed = { kind: 'cell', it, r, c, snap: snap(), orig: JSON.stringify(it.cells) };
  it.editCell = [r, c];
  const ta = $('ted'); ta.value = it.cells[r][c] || ''; ta.hidden = false; styleEditor(); endFast(); redraw();
  setTimeout(() => { if (ed && ed.it === it) { ta.focus(); ta.select(); } }, 0);
}
function styleEditor() {
  if (!ed) return;
  const ta = $('ted'), it = ed.it, z = zoom;
  if (ed.kind === 'text') {
    layText(it);
    const pad = it.pad, fam = (FONTS[it.font] || FONTS.sans)[1];
    Object.assign(ta.style, {
      left: it.x * z + 'px', top: it.y * z + 'px', width: Math.max(20, it.w * z) + 'px',
      font: (it.italic ? 'italic ' : '') + (it.bold ? '700 ' : '400 ') + (it.size * z) + 'px ' + fam,
      lineHeight: it.size * 1.3 * z + 'px', padding: pad * z + 'px', color: it.color,
      background: hasBg(it) ? STICKY[it.bg][1] : 'transparent', textAlign: it.align || 'left',
      transform: it.rot ? 'rotate(' + it.rot + 'rad)' : '', transformOrigin: 'center center'
    });
    ta.className = 'ted' + (hasBg(it) ? ' sticky' : '');
    ta.style.height = '0px'; ta.style.height = Math.max(it.h * z, ta.scrollHeight) + 'px';
  } else {
    layTable(it);
    const r = cellRect(it, ed.r, ed.c), head = it.head && ed.r === 0, c = center(it);
    Object.assign(ta.style, {
      left: r.x * z + 'px', top: r.y * z + 'px', width: r.w * z + 'px',
      font: (head ? '700 ' : '400 ') + (it.size * z) + 'px ' + (FONTS[it.font] || FONTS.sans)[1],
      lineHeight: it.size * 1.3 * z + 'px', padding: it.pad * z + 'px', color: it.color,
      background: head ? (it.hbg || '#e6edfb') : '#ffffff', textAlign: 'left',
      transform: it.rot ? 'rotate(' + it.rot + 'rad)' : '', transformOrigin: ((c[0] - r.x) * z) + 'px ' + ((c[1] - r.y) * z) + 'px'
    });
    ta.className = 'ted cell';
    ta.style.height = '0px'; ta.style.height = Math.max(r.h * z, ta.scrollHeight) + 'px';
  }
}
function edInput() {
  if (!ed) return;
  const ta = $('ted'), it = ed.it;
  if (ed.kind === 'text') {
    it.text = ta.value;
    if (ed.auto) {
      mctx.font = fontOf(it); let wd = 0;
      it.text.split('\n').forEach(l => { wd = Math.max(wd, mctx.measureText(l).width); });
      it.w = clamp(Math.ceil(wd) + it.size * 0.6 + 6, 40, Math.max(160, Math.min(700, P().w - it.x - 10)));
    }
  } else { it.cells[ed.r][ed.c] = ta.value; redraw(); }
  styleEditor();
}
function moveCell(dir) {
  const it = ed.it; let r = ed.r, c = ed.c + dir;
  if (c >= it.cols) { c = 0; r++; } if (c < 0) { c = it.cols - 1; r--; }
  if (r < 0) return;
  if (r >= it.rows) { it.cells.push(Array(it.cols).fill('')); it.rows++; }
  ed.r = r; ed.c = c; it.editCell = [r, c];
  const ta = $('ted'); ta.value = it.cells[r][c] || ''; styleEditor(); redraw(); ta.select();
}
function finishEdit() {
  if (!ed) return;
  if (dict) { try { dict.stop(); } catch (_) { /* already stopped */ } }
  const e2 = ed; ed = null; hideItem = null;
  const ta = $('ted'); ta.hidden = true; if (document.activeElement === ta) ta.blur();
  const it = e2.it, p = P();
  if (e2.kind === 'text') {
    it.text = it.text.replace(/\s+$/, '');
    if (e2.isNew) { if (it.text.trim()) { pushUndo(e2.snap); p.items.push(it); layText(it); } }
    else if (!it.text.trim()) { pushUndo(e2.snap); p.items = p.items.filter(i => i !== it); }
    else if (JSON.stringify(serItem(it)) !== e2.orig) pushUndo(e2.snap);
  } else {
    delete it.editCell; layTable(it);
    if (JSON.stringify(it.cells) !== e2.orig) pushUndo(e2.snap);
  }
  endFast(); redraw(); ui();
  if (LV.queue.length) { const q = LV.queue; LV.queue = []; q.forEach(lvApply); }
}
$('ted').addEventListener('input', edInput);
$('ted').addEventListener('keydown', e => {
  if (!ed) return;
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (e.key === 'Escape' || (e.key === 'Enter' && mod)) { e.preventDefault(); finishEdit(); return; }
  if (ed.kind === 'cell' && e.key === 'Tab') { e.preventDefault(); moveCell(e.shiftKey ? -1 : 1); return; }
  if (ed.kind === 'text' && mod && (k === 'b' || k === 'i')) { e.preventDefault(); applyTextProp(k === 'b' ? 'bold' : 'italic', !ed.it[k === 'b' ? 'bold' : 'italic']); }
});
function syncTextBar(it) {
  $('tfont').value = it ? it.font || 'sans' : st.tfont;
  $('tsize').value = it ? it.size : st.tsize;
  $('tbold').setAttribute('aria-pressed', !!(it ? it.bold : st.tbold));
  $('tital').setAttribute('aria-pressed', !!(it ? it.italic : st.tital));
  $('talign').value = it ? it.align || 'left' : st.talign;
  $('tbg').value = it ? it.bg || 'none' : (tool === 'sticky' ? st.stickyBg : st.textBg);
}
function applyTextProp(key, val) {
  if (ed && ed.kind === 'text') {
    ed.it[key] = val;
    if (key === 'bg' && val !== 'none') { ed.auto = false; if (ed.it.w < 160) ed.it.w = 220; if (ed.it.color === '#ffffff') ed.it.color = '#111827'; }
    edInput(); syncTextBar(ed.it); setTimeout(() => $('ted').focus(), 0); return;
  }
  const map = { font: 'tfont', size: 'tsize', bold: 'tbold', italic: 'tital', align: 'talign' };
  if (key === 'bg') st[tool === 'sticky' ? 'stickyBg' : 'textBg'] = val; else st[map[key]] = val;
  if (key === 'font') lsSet('np-font', val);
  syncTextBar(null);
}

/* ================= selection actions ================= */
let bpT = 0;
function buildPropsSoon() { clearTimeout(bpT); bpT = setTimeout(buildProps, 120); }
function delSel() { if (!sel.length) return; commit(); P().items = P().items.filter(i => !sel.includes(i)); sel = []; buildProps(); endFast(); redraw(); }
function clone(i) {
  const c = snapItem(i); if (c.fx) c.fx = Object.assign({}, c.fx); if (c.crop) c.crop = Object.assign({}, c.crop);
  delete c.editCell; c.id = uid(); return c;
}
function regroup(copies) { const m = {}; copies.forEach(c => { if (c.gid) c.gid = m[c.gid] || (m[c.gid] = uid()); }); return copies; }
function duplicate() {
  if (!sel.length) return; commit();
  const copies = regroup(sel.map(i => { const c = clone(i); c.x += 18; c.y += 18; c.lock = false; return c; }));
  P().items.push(...copies); sel = copies; buildProps(); redraw();
}
function order(dir) {
  if (!sel.length) return; commit();
  let items = P().items;
  if (dir === 'front') items = items.filter(i => !sel.includes(i)).concat(items.filter(i => sel.includes(i)));
  else if (dir === 'back') items = items.filter(i => sel.includes(i)).concat(items.filter(i => !sel.includes(i)));
  else if (dir === 'fwd') { for (let i = items.length - 2; i >= 0; i--) if (sel.includes(items[i]) && !sel.includes(items[i + 1])) [items[i], items[i + 1]] = [items[i + 1], items[i]]; }
  else if (dir === 'bwd') { for (let i = 1; i < items.length; i++) if (sel.includes(items[i]) && !sel.includes(items[i - 1])) [items[i], items[i - 1]] = [items[i - 1], items[i]]; }
  P().items = items; endFast(); redraw();
}
function toggleLock() { commit(); const lock = !sel.every(i => i.lock); sel.forEach(i => { i.lock = lock; }); buildProps(); redraw(); }
function selectAll() { setTool('select'); sel = P().items.filter(i => !i.lock && !(i.k === 'stroke' && i.erase)); buildProps(); redraw(); }
function group() { if (sel.length < 2) return toast('Select two or more things to group them.'); commit(); const g = uid(); sel.forEach(i => { i.gid = g; }); buildProps(); redraw(); toast('Grouped. Click any part to select the whole group.'); }
function ungroup() { if (!sel.some(i => i.gid)) return; commit(); sel.forEach(i => { delete i.gid; }); buildProps(); redraw(); toast('Ungrouped'); }
function units(list) {
  const m = new Map();
  list.forEach(i => { const k = i.gid || i; if (!m.has(k)) m.set(k, []); m.get(k).push(i); });
  return [...m.values()].map(items => ({ items, b: groupBox(items) }));
}
function align(how) {
  const us = units(sel.filter(i => !i.lock)); if (us.length < 2) return toast('Select two or more separate things to align them.');
  commit(); const B = groupBox(us.flatMap(u => u.items));
  us.forEach(u => {
    const b = u.b; let dx = 0, dy = 0;
    if (how === 'l') dx = B.x0 - b.x0; if (how === 'r') dx = B.x1 - b.x1; if (how === 'c') dx = (B.x0 + B.x1 - b.x0 - b.x1) / 2;
    if (how === 't') dy = B.y0 - b.y0; if (how === 'b') dy = B.y1 - b.y1; if (how === 'm') dy = (B.y0 + B.y1 - b.y0 - b.y1) / 2;
    u.items.forEach(i => { i.x += dx; i.y += dy; });
  });
  endFast(); redraw();
}
function distribute(axis) {
  const us = units(sel.filter(i => !i.lock)); if (us.length < 3) return toast('Select at least three separate things to space them evenly.');
  commit(); const a0 = axis === 'h' ? 'x0' : 'y0', a1 = axis === 'h' ? 'x1' : 'y1';
  us.sort((p, q) => p.b[a0] - q.b[a0]);
  const total = us[us.length - 1].b[a1] - us[0].b[a0], sum = us.reduce((s, u) => s + u.b[a1] - u.b[a0], 0), gap = (total - sum) / (us.length - 1);
  let at = us[0].b[a0];
  us.forEach(u => { const d = at - u.b[a0]; u.items.forEach(i => { if (axis === 'h') i.x += d; else i.y += d; }); at += u.b[a1] - u.b[a0] + gap; });
  endFast(); redraw();
}
function flip(axis) {
  commit();
  sel.forEach(it => {
    if (it.k === 'stroke') it.pts = it.pts.map(q => { const n = axis === 'h' ? [r1(it.ow - q[0]), q[1]] : [q[0], r1(it.oh - q[1])]; if (q[2] != null) n.push(q[2]); return n; });
    else if (it.k === 'text' || it.k === 'table') return;
    else if (axis === 'h') it.flipH = !it.flipH; else it.flipV = !it.flipV;
  });
  endFast(); redraw();
}
function nudge(dx, dy) { commit(); sel.forEach(i => { if (!i.lock) { i.x += dx; i.y += dy; } }); endFast(); redraw(); }
function applyColor(c) {
  const list = sel.filter(i => i.k === 'stroke' || i.k === 'shape' || i.k === 'text' || i.k === 'table' || i.k === 'badge' || (i.k === 'image' && i.kind === 'math'));
  if (!list.length) return false;
  commit();
  list.forEach(i => { if (i.k === 'image') recolorMath(i, c); else i.color = c; });
  endFast(); redraw(); buildProps(); return true;
}

/* ================= inserting ================= */
function addItem(it) { stamp(it); commit(); P().items.push(it); setTool('select'); sel = [it]; buildProps(); endFast(); redraw(); }
async function prepImage(src, maxSide) {
  const im = await loadImage(src), m = maxSide || 3600; // keep enough detail to crop a small part later
  let w = im.naturalWidth, hh = im.naturalHeight;
  const big = Math.max(w, hh) > m, heavy = src.length > 5e6;
  if (!big && !heavy) return { src, w, h: hh };
  const s = Math.min(1, m / Math.max(w, hh)); w = Math.round(w * s); hh = Math.round(hh * s);
  const c = document.createElement('canvas'); c.width = w; c.height = hh; c.getContext('2d').drawImage(im, 0, 0, w, hh);
  const png = /^data:image\/(png|gif|webp)/.test(src) && !heavy;
  return { src: png ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.92), w, h: hh };
}
async function addImageSrc(src, at, kind) {
  try {
    const r = await prepImage(src), pg = P(), vw = pg.inf ? Math.min(view.w, 1100) : pg.w;
    let w = Math.min(r.w, vw * 0.7), hh = w * r.h / r.w;
    const vh = pg.inf ? view.h : pg.h;
    if (hh > vh * 0.75) { hh = vh * 0.75; w = hh * r.w / r.h; }
    const b = placeBox(w, hh, at);
    addItem({ k: 'image', kind: kind || 'photo', src: r.src, x: b.x, y: b.y, w, h: hh, rot: 0, nw: r.w });
  } catch (e) { toast(e.message || 'That picture could not be added.'); }
}
async function addImageFile(f, at) { if (!f) return; try { await addImageSrc(await readAsDataURL(f), at); } catch (_) { toast('That picture could not be read.'); } }
function fitTextWidth(it, max) {
  max = max || Math.min(600, P().w - 40);
  mctx.font = fontOf(it); let wd = 0;
  String(it.text).split('\n').forEach(l => { wd = Math.max(wd, mctx.measureText(l).width); });
  const pad = hasBg(it) ? Math.round(it.size * 0.55) * 2 : 0;
  it.w = clamp(Math.ceil(wd) + pad + 4, hasBg(it) ? 160 : 30, max); layText(it);
}
function addPlainText(t, at) {
  const it = { k: 'text', text: t, font: st.tfont, size: 22, color: st.color, bold: false, italic: false, align: 'left', bg: 'none', rot: 0, x: 0, y: 0, w: 600 };
  fitTextWidth(it); const b = placeBox(it.w, it.h, at); it.x = b.x; it.y = b.y; addItem(it);
}
function looksMath(t) { return /^\$\$?[\s\S]+\$\$?$/.test(t) || /^\\\[[\s\S]+\\\]$/.test(t) || /^\\\([\s\S]+\\\)$/.test(t) || (/\\(frac|sqrt|sum|int|alpha|beta|gamma|theta|pi|cdot|times|left|begin|lim|infty|vec|hat|over|partial|Delta|sigma|mu|lambda)\b/.test(t) && t.length < 600); }
function stripMath(t) { return t.trim().replace(/^\$\$?|\$\$?$/g, '').replace(/^\\\[|\\\]$/g, '').replace(/^\\\(|\\\)$/g, '').trim(); }
async function addTextOrMath(t, at) {
  if (looksMath(t)) {
    try { const r = await texToImage(stripMath(t), 26, st.color, true); const b = placeBox(r.w, r.h, at); addItem(Object.assign({ k: 'image', kind: 'math', x: b.x, y: b.y, rot: 0 }, r)); }
    catch (e) { toast(e.message); addPlainText(t, at); }
  } else addPlainText(t, at);
}
function insertTable(rows, cols) {
  const pg = P(), w = Math.min(cols * 120, (pg.inf ? view.w : pg.w) - 60);
  const it = { k: 'table', rows, cols, cells: Array.from({ length: rows }, () => Array(cols).fill('')), cw: Array(cols).fill(1 / cols), size: 16, color: '#111827', bcolor: '#64748b', head: true, hbg: '#e6edfb', font: 'sans', rot: 0, x: 0, y: 0, w };
  layTable(it); const b = placeBox(it.w, it.h); it.x = b.x; it.y = b.y;
  addItem(it); openCell(it, 0, 0);
}
/* ---- spreadsheet data (Google Sheets, Excel, any tab-separated text) becomes table cells ---- */
const GRID_MAXR = 500, GRID_MAXC = 30;
function parseTSV(t) {
  const rows = []; let row = [], cell = '', quoted = false;
  t = t.replace(/\r\n?/g, '\n').replace(/\n+$/, '');
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (quoted) { if (ch !== '"') cell += ch; else if (t[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (ch === '"' && cell === '') quoted = true;
    else if (ch === '\t') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  row.push(cell); rows.push(row); return rows;
}
function htmlGrid(html) { // only when the copied thing is a table and nothing else; DOMParser runs no scripts and loads nothing
  const doc = new DOMParser().parseFromString(html, 'text/html'), tables = doc.querySelectorAll('table');
  if (tables.length !== 1) return null;
  doc.querySelectorAll('style,script,meta,title').forEach(n => n.remove());
  const rest = doc.body.cloneNode(true); rest.querySelector('table')?.remove(); if (rest.textContent.trim()) return null;
  const grid = [];
  [...tables[0].rows].slice(0, GRID_MAXR + 1).forEach((tr, r) => {
    let c = 0; grid[r] = grid[r] || [];
    for (const td of tr.cells) {
      while (grid[r][c] !== undefined) c++;
      td.querySelectorAll('br').forEach(b => b.replaceWith('\u0001'));
      const text = td.textContent.replace(/\s+/g, ' ').replace(/ ?\u0001 ?/g, '\n').trim();
      for (let i = 0; i < Math.min(td.rowSpan || 1, 100); i++) for (let j = 0; j < Math.min(td.colSpan || 1, GRID_MAXC); j++) (grid[r + i] = grid[r + i] || [])[c + j] = i || j ? '' : text; // merged cells: text in the first one
      c += td.colSpan || 1;
    }
  });
  return grid;
}
function getGrid(html, text) {
  let g = html && /<table/i.test(html) ? htmlGrid(html) : null;
  if (!g && text && text.includes('\t')) { g = parseTSV(text); if (g.every(r => r[0] === '')) g = null; } // indented text is not a table
  if (!g) return null;
  while (g.length && !(g[g.length - 1] || []).some(v => v)) g.pop();
  if (!g.length) return null;
  const cols = Math.max(...g.map(r => (r ? r.length : 0)));
  return Array.from(g, r => Array.from({ length: cols }, (_, i) => String((r && r[i]) || '')));
}
const manyCells = g => !!g && g.length * g[0].length > 1;
function trimGrid(g) {
  if (g.length > GRID_MAXR || g[0].length > GRID_MAXC) toast(t('Only the first 500 rows and 30 columns were pasted.'));
  return g.slice(0, GRID_MAXR).map(r => r.slice(0, GRID_MAXC));
}
function insertGrid(grid, at) { // a new table, with columns sized to their contents
  const g = trimGrid(grid), pg = P(), rows = g.length, cols = g[0].length, base = 16;
  mctx.font = '400 ' + base + 'px ' + FONTS.sans[1];
  const widths = Array.from({ length: cols }, (_, c) => clamp(Math.max(...g.slice(0, 200).map(r => Math.max(...r[c].split('\n').map(l => mctx.measureText(l).width)))) + base * 1.3, 44, 320));
  const total = widths.reduce((a, b) => a + b, 0), room = Math.max(200, (pg.inf ? Math.max(view.w, 900) : pg.w) - 40);
  const size = total > room ? Math.max(10, Math.floor(base * room / total)) : base;
  const it = { k: 'table', rows, cols, cells: g, cw: widths.map(w => w / total), size, color: '#111827', bcolor: '#64748b', head: rows > 1, hbg: '#e6edfb', font: 'sans', rot: 0, x: 0, y: 0, w: Math.min(total * size / base, room) };
  layTable(it);
  const b = at ? { x: clamp(at[0], 0, Math.max(0, pg.w - it.w)), y: clamp(at[1], 0, Math.max(0, pg.h - it.h)) } : placeBox(it.w, it.h);
  it.x = b.x; it.y = b.y; addItem(it);
  toast(!pg.inf && it.h > pg.h ? t('The table is longer than the page. Make the text smaller, or use an infinite whiteboard.') : t('Table added') + ' (' + rows + ' × ' + cols + ')');
}
function fillGrid(it, r0, c0, grid) { // fill cells from (r0, c0), adding rows and columns as needed
  const g = trimGrid(grid);
  change(() => {
    const rows = Math.min(GRID_MAXR, r0 + g.length), cols = Math.min(GRID_MAXC, c0 + g[0].length);
    while (it.cols < cols) { it.cells.forEach(r => r.push('')); it.cols++; it.cw = it.cw.map(f => f * (it.cols - 1) / it.cols).concat(1 / it.cols); it.w += it.w / (it.cols - 1); }
    while (it.rows < rows) { it.cells.push(Array(it.cols).fill('')); it.rows++; }
    const room = P().w - it.x - 10; if (it.w > room && room > 200) it.w = room;
    g.forEach((row, i) => row.forEach((v, j) => { if (r0 + i < it.rows && c0 + j < it.cols) it.cells[r0 + i][c0 + j] = v; }));
    layTable(it);
  }, true);
}
let lastCell = null; // the cell last clicked in a selected table: pasting starts there
cv.addEventListener('pointerup', e => { if (sel.length === 1 && sel[0].k === 'table') { const c = cellAt(sel[0], pos(e)); if (c) lastCell = { it: sel[0], r: c[0], c: c[1] }; } });
function pasteGrid(html, text) { // true if the clipboard was used as table data
  let g = getGrid(html, text);
  const it = sel.length === 1 && sel[0].k === 'table' && !sel[0].lock ? sel[0] : null;
  if (it) {
    const one = String(text || '').trim();
    if (!g && one && !one.includes('\n') && one.length < 500) g = [[one]];
    if (g) { const at = lastCell && lastCell.it === it ? lastCell : { r: 0, c: 0 }; fillGrid(it, at.r, at.c, g); return true; }
  }
  if (!manyCells(g)) return false;
  insertGrid(g); return true;
}
$('ted').addEventListener('paste', e => { // pasting several cells while typing in a cell, or into an empty new text box
  const cd = e.clipboardData; if (!ed || !cd) return;
  const g = getGrid(cd.getData('text/html'), cd.getData('text/plain')); if (!manyCells(g)) return;
  if (ed.kind === 'cell') { e.preventDefault(); const { it, r, c } = ed; finishEdit(); setTool('select'); sel = [it]; fillGrid(it, r, c, g); }
  else if (!ed.it.text) { e.preventDefault(); const at = [ed.it.x, ed.it.y]; finishEdit(); insertGrid(g, at); }
});
const CLIPMARK = '⁣notepad-studio-clip:';
document.addEventListener('copy', e => {
  if (isTyping(e.target) || !sel.length) return;
  e.preventDefault(); clip = sel.map(clone); clipN = 0; e.clipboardData.setData('text/plain', CLIPMARK + Date.now());
  toast(sel.length + (sel.length === 1 ? ' item' : ' items') + ' copied');
});
document.addEventListener('cut', e => {
  if (isTyping(e.target) || !sel.length) return;
  e.preventDefault(); clip = sel.map(clone); clipN = 0; e.clipboardData.setData('text/plain', CLIPMARK + Date.now()); delSel();
});
function pasteClip() {
  if (!clip) return; clipN++; commit();
  const copies = regroup(clip.map(i => { const c = clone(i); c.x += 18 * clipN; c.y += 18 * clipN; return c; }));
  P().items.push(...copies); setTool('select'); sel = copies; buildProps(); redraw();
}
document.addEventListener('paste', e => {
  if (viewOnly || isTyping(e.target) || document.querySelector('dialog[open]')) return;
  const cd = e.clipboardData; if (!cd) return;
  const files = [...cd.files || []];
  const img = files.find(f => f.type.startsWith('image/')) || [...cd.items].filter(i => i.type.startsWith('image/')).map(i => i.getAsFile())[0];
  // table data first: Excel also puts a picture of the cells on the clipboard
  const t0 = cd.getData('text/plain');
  if (!(t0 && t0.startsWith(CLIPMARK)) && pasteGrid(cd.getData('text/html'), t0)) { e.preventDefault(); return; }
  if (img) { e.preventDefault(); addImageFile(img); return; }
  const pdf = files.find(f => f.type === 'application/pdf'); if (pdf) { e.preventDefault(); importPdf(pdf); return; }
  const t = cd.getData('text/plain');
  if (t && t.startsWith(CLIPMARK)) { e.preventDefault(); pasteClip(); return; }
  const html = cd.getData('text/html'), m = html && html.match(/<img[^>]+src="(data:image\/[^"]+)"/i);
  if (m && !(t && t.trim())) { e.preventDefault(); addImageSrc(m[1]); return; }
  if (t && t.trim()) { e.preventDefault(); addTextOrMath(t.trim()); }
});
async function pasteButton() {
  const hint = 'Press Ctrl+V (Cmd+V on Mac) to paste.';
  if (!navigator.clipboard || !navigator.clipboard.read) { if (clip) pasteClip(); else toast(hint); return; }
  try {
    const list = await navigator.clipboard.read();
    let html = '', plain = '';
    for (const it of list) {
      if (it.types.includes('text/html')) html = await (await it.getType('text/html')).text();
      if (it.types.includes('text/plain')) plain = await (await it.getType('text/plain')).text();
    }
    if (!plain.startsWith(CLIPMARK) && pasteGrid(html, plain)) return;
    for (const it of list) { const ty = it.types.find(t => t.startsWith('image/')); if (ty) { await addImageFile(await it.getType(ty)); return; } }
    for (const it of list) if (it.types.includes('text/plain')) {
      const t = (await (await it.getType('text/plain')).text()).trim();
      if (t.startsWith(CLIPMARK)) { pasteClip(); return; }
      if (t) { addTextOrMath(t); return; }
    }
    if (clip) pasteClip(); else toast('The clipboard is empty.');
  } catch (_) { if (clip) pasteClip(); else toast(hint); }
}
function isTyping(t) { return t && t.closest && !!t.closest('input,textarea,select,[contenteditable="true"]'); }

desk.addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); desk.classList.add('drop'); } });
desk.addEventListener('dragleave', e => { if (e.target === desk) desk.classList.remove('drop'); });
desk.addEventListener('drop', async e => {
  desk.classList.remove('drop'); if (!e.dataTransfer || !e.dataTransfer.files.length) return; e.preventDefault();
  if (viewOnly) return toast('This shared notebook is view-only. Save a copy first.');
  const at = pos(e);
  for (const f of e.dataTransfer.files) {
    if (f.type.startsWith('image/')) await addImageFile(f, at);
    else if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) await importPdf(f);
    else if (/\.json$/i.test(f.name)) await openBookFile(f);
    else if (f.type.startsWith('text/')) addPlainText((await f.text()).slice(0, 20000), at);
  }
});
