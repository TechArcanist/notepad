/* ================= properties panel ================= */
let editing = false;
function live(fn) { if (!editing) { commit(); editing = true; } fn(); endFast(); redraw(); }
function liveEnd() { if (editing) { editing = false; dirty(); } }
function change(fn, rebuild) { commit(); fn(); endFast(); redraw(); if (rebuild) buildProps(); }
const sec = (title, ...kids) => h('div', { class: 'sec' }, title ? h('h4', { text: title }) : null, ...kids);
const row = (...kids) => h('div', { class: 'row' }, ...kids);
const btn = (label, fn, cls, title) => h('button', { class: 'tb sm ' + (cls || ''), type: 'button', text: label, title: title || null, onclick: fn });
function slider(label, min, max, step, val, fmt, on) {
  const out = h('output', { text: fmt(val) });
  const inp = h('input', { type: 'range', min, max, step, value: val, 'aria-label': label });
  inp.addEventListener('input', () => { out.textContent = fmt(+inp.value); live(() => on(+inp.value)); });
  inp.addEventListener('change', liveEnd);
  return h('label', { class: 'sl' }, h('span', { text: label }), inp, out);
}
function select(opts, val, on, label) {
  const s = h('select', { 'aria-label': label || null });
  Object.keys(opts).forEach(k => s.append(h('option', { value: k, text: Array.isArray(opts[k]) ? opts[k][0] : opts[k] })));
  s.value = val; s.onchange = () => on(s.value); return s;
}
function labelOf(it) {
  if (it.k === 'stroke') return it.hl ? 'Highlight' : 'Handwriting';
  if (it.k === 'shape') return SHAPES[it.shape] || 'Shape';
  if (it.k === 'text') return hasBg(it) ? 'Sticky note' : 'Text';
  if (it.k === 'table') return 'Table';
  if (it.k === 'tape') return 'Study tape';
  if (it.k === 'badge') return 'Number';
  if (it.kind === 'sticker') return 'Sticker';
  return { math: 'Formula', graph: 'Graph', pdf: 'PDF page', photo: 'Picture' }[it.kind] || 'Picture';
}
function tableOp(it, op) {
  change(() => {
    if (op === 'addr') { it.cells.push(Array(it.cols).fill('')); it.rows++; }
    if (op === 'delr' && it.rows > 1) { it.cells.pop(); it.rows--; }
    if (op === 'addc') { it.cells.forEach(r => r.push('')); it.cols++; it.cw = it.cw.map(f => f * (it.cols - 1) / it.cols).concat(1 / it.cols); it.w += it.w / (it.cols - 1); }
    if (op === 'delc' && it.cols > 1) { it.cells.forEach(r => r.pop()); it.cols--; const last = it.cw.pop(); it.w -= last * it.w / (1 - last + last); const s = it.cw.reduce((a, b) => a + b, 0); it.cw = it.cw.map(f => f / s); }
    if (op === 'even') it.cw = Array(it.cols).fill(1 / it.cols);
    layTable(it);
  }, true);
}
let propsFor = [];
function placeProps() { // show the panel on whichever side doesn't hide what was just selected
  if (sel.length === propsFor.length && sel.every((v, i) => v === propsFor[i])) return; // same selection: leave it where it is
  propsFor = sel.slice();
  if (!sel.length) { document.body.classList.remove('props-left'); return; }
  const b = groupBox(sel), s = sheet.getBoundingClientRect(), d = desk.getBoundingClientRect(), W = 268;
  const overRight = s.left + b.x1 * zoom - (d.right - W), overLeft = d.left + W - (s.left + b.x0 * zoom);
  document.body.style.setProperty('--desk-left', desk.offsetLeft + 'px');
  document.body.classList.toggle('props-left', overRight > 0 && overLeft < overRight);
}
function buildProps() {
  const box = $('props'); box.innerHTML = '';
  sel = sel.filter(i => P().items.includes(i));
  document.body.classList.toggle('has-sel', sel.length > 0);
  placeProps();
  if (!sel.length) return;
  const one = sel.length === 1 ? sel[0] : null, grouped = sel.length > 1 && sel.every(i => i.gid && i.gid === sel[0].gid);
  box.append(h('div', { class: 'ph' }, h('strong', { text: one ? labelOf(one) + (one.lock ? ' (locked)' : '') : grouped ? 'Group of ' + sel.length : sel.length + ' items selected' }),
    h('button', { class: 'ib sm', type: 'button', title: 'Deselect (Esc)', html: icon('close'), onclick: () => { sel = []; buildProps(); redraw(); } })));

  const allLocked = sel.every(i => i.lock);
  box.append(sec('Arrange',
    row(btn('To front', () => order('front')), btn('Forward', () => order('fwd'), '', ']')),
    row(btn('Backward', () => order('bwd'), '', '['), btn('To back', () => order('back'))),
    row(btn('Duplicate', duplicate, '', 'Ctrl+D'), btn(allLocked ? 'Unlock' : 'Lock', toggleLock, '', 'Locked items cannot be moved or erased'), btn('Delete', delSel, 'danger', 'Delete key')),
    sel.length > 1 ? row(grouped ? btn('Ungroup', ungroup, '', 'Ctrl+Shift+G') : btn('Group', group, '', 'Ctrl+G'), sel.some(i => i.gid) && !grouped ? btn('Ungroup all', ungroup) : null) : (one && one.gid ? row(btn('Ungroup', ungroup, '', 'Ctrl+Shift+G')) : null),
    one && !one.lock ? row(
      h('label', { class: 'chk' }, 'Rotate', (() => { const i = h('input', { type: 'number', min: -360, max: 360, value: Math.round((one.rot || 0) * 180 / Math.PI), 'aria-label': 'Rotation in degrees' }); i.onchange = () => change(() => { one.rot = (+i.value || 0) * Math.PI / 180; }); return i; })(), '°'),
      btn('⟲ 90°', () => change(() => { one.rot = ((one.rot || 0) - Math.PI / 2 + TAU) % TAU; }, true)),
      btn('⟳ 90°', () => change(() => { one.rot = ((one.rot || 0) + Math.PI / 2) % TAU; }, true))) : null,
    sel.some(i => i.k !== 'text' && i.k !== 'table') ? row(btn('Flip ↔', () => flip('h')), btn('Flip ↕', () => flip('v'))) : null));

  if (units(sel).length > 1) {
    box.append(sec('Align and space',
      row(btn('⇤ Left', () => align('l')), btn('↔ Centre', () => align('c')), btn('Right ⇥', () => align('r'))),
      row(btn('⤒ Top', () => align('t')), btn('↕ Middle', () => align('m')), btn('Bottom ⤓', () => align('b'))),
      row(btn('Space evenly ↔', () => distribute('h')), btn('Space evenly ↕', () => distribute('v')))));
  }
  const inks = sel.filter(i => i.k === 'stroke' || i.k === 'shape' || i.k === 'text' || i.k === 'table' || i.k === 'badge' || (i.k === 'image' && i.kind === 'math'));
  if (inks.length) {
    const sw = h('div', { class: 'grp', style: 'flex-wrap:wrap' });
    INK.forEach(c => sw.append(h('button', { class: 'sw', type: 'button', style: 'background:' + c[0], title: c[1], 'aria-label': c[1], 'aria-pressed': inks[0].color === c[0], onclick: () => applyColor(c[0]) })));
    const ci = h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(inks[0].color || '') ? inks[0].color : '#111827', 'aria-label': 'Custom colour' });
    ci.onchange = () => applyColor(ci.value);
    sw.append(ci); box.append(sec(one && one.k === 'table' ? 'Text colour' : 'Colour', sw));
  }
  const lines = sel.filter(i => (i.k === 'stroke' && !i.erase) || i.k === 'shape');
  if (lines.length) {
    const f = lines[0];
    box.append(sec('Line',
      slider('Thickness', 1, 60, 1, f.size, v => v, v => lines.forEach(i => { i.size = v; })),
      lines.some(i => !i.hl) ? slider('Opacity', 10, 100, 1, f.alpha == null ? 100 : f.alpha, v => v + '%', v => lines.forEach(i => { if (!i.hl) i.alpha = v; })) : null));
  }
  const shapes = sel.filter(i => i.k === 'shape' && !LINEY[i.shape] && i.shape !== 'axes');
  if (shapes.length) {
    const dash = h('input', { type: 'checkbox', checked: !!shapes[0].dash }); dash.onchange = () => change(() => shapes.forEach(i => { i.dash = dash.checked; }));
    box.append(sec('Shape', row(h('label', { class: 'chk' }, 'Fill'), select({ none: 'None', light: 'Light', solid: 'Solid' }, shapes[0].fill || 'none', v => change(() => shapes.forEach(i => { i.fill = v; })), 'Fill')),
      row(h('label', { class: 'chk' }, dash, 'Dashed outline'))));
  }
  const lns = sel.filter(i => i.k === 'shape' && LINEY[i.shape]);
  if (lns.length) {
    const dash = h('input', { type: 'checkbox', checked: !!lns[0].dash }); dash.onchange = () => change(() => lns.forEach(i => { i.dash = dash.checked; }));
    box.append(sec('Line ends', row(select({ line: 'No arrow', arrow: 'Arrow at end', darrow: 'Arrows at both ends' }, lns[0].shape, v => change(() => lns.forEach(i => { i.shape = v; })), 'Arrow heads')), row(h('label', { class: 'chk' }, dash, 'Dashed'))));
  }
  if (one && one.k === 'text') {
    const t = one;
    const bold = btn('B', () => change(() => { t.bold = !t.bold; }, true)); bold.setAttribute('aria-pressed', !!t.bold); bold.style.fontWeight = '700';
    const ital = btn('I', () => change(() => { t.italic = !t.italic; }, true)); ital.setAttribute('aria-pressed', !!t.italic); ital.style.fontStyle = 'italic';
    box.append(sec('Text',
      row(btn('Edit text', () => openText({ item: t }), 'primary', 'Or double-click the text')),
      row(select(Object.fromEntries(Object.entries(FONTS).map(([k, v]) => [k, v[0]])), t.font || 'sans', v => change(() => { t.font = v; }), 'Font')),
      slider('Size', 8, 120, 1, t.size, v => v + 'px', v => { t.size = v; }),
      row(bold, ital, select({ left: 'Left', center: 'Centre', right: 'Right' }, t.align || 'left', v => change(() => { t.align = v; }), 'Alignment')),
      row(h('span', { class: 'small muted', text: 'Note colour' }), select(STICKY, t.bg || 'none', v => change(() => { t.bg = v; if (v !== 'none' && t.w < 160) t.w = 200; }), 'Note colour'))));
  }
  if (one && one.k === 'table') {
    const t = one, hd = h('input', { type: 'checkbox', checked: !!t.head }); hd.onchange = () => change(() => { t.head = hd.checked; });
    const bc = h('input', { type: 'color', value: t.bcolor || '#64748b', 'aria-label': 'Line colour' }); bc.onchange = () => change(() => { t.bcolor = bc.value; });
    const hc = h('input', { type: 'color', value: t.hbg || '#e6edfb', 'aria-label': 'Header colour' }); hc.onchange = () => change(() => { t.hbg = hc.value; });
    box.append(sec('Table',
      h('p', { class: 'small muted', text: 'Double-click a cell to type. Tab moves to the next cell and adds a row at the end.' }),
      row(btn('+ Row', () => tableOp(t, 'addr')), btn('− Row', () => tableOp(t, 'delr')), btn('+ Column', () => tableOp(t, 'addc')), btn('− Column', () => tableOp(t, 'delc'))),
      row(btn('Even column widths', () => tableOp(t, 'even'))),
      row(h('label', { class: 'chk' }, hd, 'Header row')),
      slider('Text size', 8, 48, 1, t.size, v => v + 'px', v => { t.size = v; }),
      row(select(Object.fromEntries(Object.entries(FONTS).map(([k, v]) => [k, v[0]])), t.font || 'sans', v => change(() => { t.font = v; }), 'Font')),
      row(h('span', { class: 'small muted', text: 'Lines' }), bc, h('span', { class: 'small muted', text: 'Header' }), hc)));
  }
  const inkSel = sel.filter(i => i.k === 'stroke' && !i.erase && !i.hl);
  if (inkSel.length) {
    box.append(sec('Handwriting', row(btn('Convert to text…', convertInk, 'primary', 'Read the selected handwriting and turn it into typed text')),
      row(btn('Tidy handwriting', tidyInk, '', 'Smooth shaky strokes and straighten wobbly lines')),
      row(btn('Convert maths to formula…', convertMathInk, '', 'Read handwritten maths and turn it into a typed LaTeX formula (runs on your device)')),
      h('p', { class: 'small muted', text: 'Works best with neat, printed handwriting.' })));
  }
  const badges = sel.filter(i => i.k === 'badge');
  if (badges.length) {
    const b0 = badges[0], lab = h('input', { type: 'text', value: b0.label, maxlength: 12, 'aria-label': 'Number shown' });
    lab.onchange = () => change(() => badges.forEach(b => { b.label = lab.value.trim() || b.label; sizeBadge(b, b.h); }));
    box.append(sec('Number',
      badges.length === 1 ? row(h('label', { class: 'chk' }, 'Shows', lab)) : null,
      row(select({ circle: 'Circle', square: 'Square', plain: 'Just the number' }, b0.bs || 'circle', v => change(() => badges.forEach(b => { b.bs = v; sizeBadge(b, b.h); })), 'Number shape')),
      slider('Size', 14, 120, 1, Math.round(b0.h), v => v + 'px', v => badges.forEach(b => sizeBadge(b, v))),
      h('p', { class: 'small muted', text: 'Pick the Numbering tool (I) and tap to place the next number.' })));
  }
  const tapes = sel.filter(i => i.k === 'tape');
  if (tapes.length) {
    const sw = h('div', { class: 'grp', style: 'flex-wrap:wrap' });
    ['#f59e0b', '#2563eb', '#16a34a', '#db2777', '#7c3aed', '#475569'].forEach(c => sw.append(h('button', { class: 'sw', type: 'button', style: 'background:' + c, 'aria-label': 'Tape colour', onclick: () => change(() => tapes.forEach(t => { t.color = c; })) })));
    box.append(sec('Study tape', row(btn(tapes.every(t => t.open) ? 'Cover again' : 'Reveal', () => change(() => { const o = !tapes.every(t => t.open); tapes.forEach(t => { t.open = o; }); }, true))),
      row(btn('Reveal all on page', () => setAllTapes(true)), btn('Cover all on page', () => setAllTapes(false))), sw,
      h('p', { class: 'small muted', text: 'Tap a tape with the Tape tool, the Pan tool or while presenting to reveal what is under it.' })));
  }
  if (one) {
    const it = one, cur0 = it.link || '';
    const ls = h('select', { 'aria-label': 'Link to' });
    ls.append(h('option', { value: '', text: 'No link' }), h('option', { value: 'url', text: 'A web address…' }));
    pages.forEach((pg, i) => { if (i !== cur) ls.append(h('option', { value: 'page:' + pg.id, text: 'Page ' + (i + 1) + (pg.title ? ': ' + pg.title : '') })); });
    ls.value = cur0.startsWith('page:') ? ([...ls.options].some(o => o.value === cur0) ? cur0 : '') : cur0 ? 'url' : '';
    const url = h('input', { type: 'url', placeholder: 'https://…', value: cur0.startsWith('page:') ? '' : cur0, 'aria-label': 'Web address' });
    url.hidden = ls.value !== 'url';
    ls.onchange = () => {
      if (ls.value === 'url') { url.hidden = false; url.focus(); return; }
      url.hidden = true; change(() => { if (ls.value) it.link = ls.value; else delete it.link; }, true);
    };
    url.onchange = () => {
      let v = url.value.trim(); if (v && !/^[a-z]+:/i.test(v)) v = 'https://' + v;
      if (v && !/^(https?:|mailto:)/i.test(v)) { toast('Only web (http/https) and email links are allowed.'); return; }
      change(() => { if (v) it.link = v; else delete it.link; }, true);
    };
    box.append(sec('Link', row(ls), row(url), (it.link || autoLink(it)) ? row(btn('Open link', () => followLink(it))) : null,
      h('p', { class: 'small muted', text: 'Ctrl+click a linked item to open it, or click it with the Pan tool or while presenting.' })));
  }
  if (one && one.rec && (book.audio || []).some(a => a.id === one.rec)) {
    box.append(sec('Audio', row(btn('▶ Play from when this was written', () => playFromItem(one), 'primary'))));
  }
  if (one && one.k === 'image') {
    const it = one;
    if (it.kind === 'math') box.append(sec('Formula', row(btn('Edit formula…', () => openMath(it), 'primary'))));
    if (it.kind === 'graph') box.append(sec('Graph', row(btn('Edit graph…', () => openGraph(it), 'primary'))));
    if (it.kind !== 'math' && it.kind !== 'graph') {
      const fx = Object.assign({}, FX0, it.fx || {});
      const setFx = (k, v) => { it.fx = Object.assign({}, FX0, it.fx || {}, { [k]: v }); };
      box.append(sec('Picture',
        it.kind === 'sticker' ? null : row(btn('Straighten (scan)…', () => openScan(it), '', 'Flatten a photo of a page taken at an angle')),
        it.kind === 'sticker' ? null : row(btn('Remove background (AI)', () => removeBackground(it), '', 'Cut out the main subject of a photo. Runs on your device.')),
        it.kind === 'sticker' ? null : row(btn(it.ocr ? 'Show text in picture' : 'Read text in picture', () => readPicture(it), '', 'Find printed text in this picture so you can copy it and search for it')),
        row(btn('Crop…', () => openCrop(it), 'primary'), btn('Reset all', () => change(() => { it.fx = null; it.crop = null; it.flipH = it.flipV = false; it.border = 0; it.radius = 0; it.shadow = false; const im = getImg(it.src); if (im) it.h = it.w * im.naturalHeight / im.naturalWidth; }, true))),
        row(btn('Fit page width', () => change(() => { const r = it.h / it.w, vw = P().inf ? view.w : P().w; it.w = vw - 40; it.h = it.w * r; it.x = (P().inf ? view.x : 0) + 20; it.rot = 0; }, true)), P().inf ? null : btn('Fill page', () => change(() => { it.x = 0; it.y = 0; it.w = P().w; it.h = P().h; it.rot = 0; }, true), '', 'Stretch to cover the whole page'))));
      const ps = select(Object.fromEntries(Object.entries(PRESETS).map(([k, v]) => [k, v[0]])), '', v => change(() => { it.fx = Object.assign({}, FX0, PRESETS[v][1], { opacity: fx.opacity }); }, true), 'Filter preset');
      ps.prepend(h('option', { value: '', text: 'Choose a look…', disabled: true })); ps.value = '';
      box.append(sec('Quick looks', ps));
      box.append(sec('Adjust',
        slider('Brightness', 0, 250, 1, fx.bright, v => v + '%', v => setFx('bright', v)),
        slider('Contrast', 0, 300, 1, fx.contrast, v => v + '%', v => setFx('contrast', v)),
        slider('Saturation', 0, 300, 1, fx.sat, v => v + '%', v => setFx('sat', v)),
        slider('Hue', 0, 360, 1, fx.hue, v => v + '°', v => setFx('hue', v)),
        slider('Black & white', 0, 100, 1, fx.gray, v => v + '%', v => setFx('gray', v)),
        slider('Sepia', 0, 100, 1, fx.sepia, v => v + '%', v => setFx('sepia', v)),
        slider('Invert', 0, 100, 1, fx.invert, v => v + '%', v => setFx('invert', v)),
        slider('Blur', 0, 20, 0.5, fx.blur, v => v + 'px', v => setFx('blur', v)),
        slider('Remove white', 0, 100, 1, fx.knock, v => v + '%', v => setFx('knock', v)),
        slider('Opacity', 5, 100, 1, fx.opacity, v => v + '%', v => setFx('opacity', v)),
        !FILTER_OK ? h('p', { class: 'small muted', text: 'Your browser does not support every effect on canvas; some sliders may have no effect.' }) : null));
      const bc = h('input', { type: 'color', value: it.bcolor || '#111827', 'aria-label': 'Border colour' }); bc.onchange = () => change(() => { it.bcolor = bc.value; });
      const sh = h('input', { type: 'checkbox', checked: !!it.shadow }); sh.onchange = () => change(() => { it.shadow = sh.checked; });
      box.append(sec('Frame',
        slider('Border', 0, 30, 1, it.border || 0, v => v + 'px', v => { it.border = v; }),
        row(h('span', { class: 'small muted', text: 'Border colour' }), bc),
        slider('Round corners', 0, 100, 1, it.radius || 0, v => v + '%', v => { it.radius = v; }),
        row(h('label', { class: 'chk' }, sh, 'Drop shadow'))));
    }
    box.append(sec('', row(btn('Save picture as PNG', () => saveItemImage(it)))));
  }
}
function saveItemImage(it) {
  const c = document.createElement('canvas'), s = it.kind === 'math' ? 3 : Math.max(1, (it.nw || it.w) / it.w);
  c.width = Math.max(1, Math.round(it.w * s)); c.height = Math.max(1, Math.round(it.h * s));
  const g = c.getContext('2d'); g.scale(s, s); g.translate(-it.x, -it.y); drawImg(g, Object.assign({}, it, { rot: 0, shadow: false }));
  c.toBlob(b => b && download(b, safeName(labelOf(it)) + '.png'));
}

/* ================= pages ================= */
const thumbLayer = document.createElement('canvas');
let thT = 0;
function sizeThumb(c, pg) {
  const v = pageView(pg), tw = 132, k = tw / v.w;
  c.width = Math.round(v.w * k * 1.5); c.height = Math.round(v.h * k * 1.5); c.style.width = tw + 'px'; c.style.height = Math.round(v.h * k) + 'px';
  return { v, k };
}
function paintThumb(c, pg) { const { v, k } = sizeThumb(c, pg); paintPage(c.getContext('2d'), pg, k * 1.5, { layer: thumbLayer, view: v }); }
// Big notebooks: only draw a page thumbnail when it scrolls into view.
const thumbIO = window.IntersectionObserver ? new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; const c = e.target; thumbIO.unobserve(c); const pg = pages[+c.dataset.i]; if (pg) paintThumb(c, pg);
}), { root: $('plist'), rootMargin: '400px' }) : null;
function buildPages() {
  ui();
  if (!document.body.classList.contains('show-pages')) return;
  const list = $('plist'); if (thumbIO) thumbIO.disconnect(); list.innerHTML = '';
  const fs = $('pfilter'), fv = fs.value, tags = [...new Set(pages.flatMap(p => p.tags || []))].sort();
  fs.innerHTML = ''; fs.append(h('option', { value: '', text: 'All pages (' + pages.length + ')' }), h('option', { value: '★', text: '★ Bookmarked pages' }));
  tags.forEach(t => fs.append(h('option', { value: '#' + t, text: '#' + t })));
  fs.value = [...fs.options].some(o => o.value === fv) ? fv : '';
  const f = fs.value;
  pages.forEach((pg, i) => {
    if (f === '★' && !pg.mark) return;
    if (f.startsWith('#') && !(pg.tags || []).includes(f.slice(1))) return;
    const c = document.createElement('canvas'); c.dataset.i = i;
    if (thumbIO) { sizeThumb(c, pg); thumbIO.observe(c); } else paintThumb(c, pg);
    const el = h('div', { class: 'thumb' + (i === cur ? ' on' : ''), 'data-i': i, draggable: 'true', tabindex: '0', role: 'button', title: 'Double-click to name this page', 'aria-label': 'Page ' + (i + 1) + (pg.title ? ', ' + pg.title : '') + (i === cur ? ' (current)' : '') }, c, h('span', { text: (pg.mark ? '★ ' : '') + (i + 1) + (pg.inf ? ' ∞' : '') + (pg.title ? ' · ' + pg.title.slice(0, 18) : '') + ((pg.tags || []).length ? ' #' + pg.tags.join(' #') : '') }));
    el.onclick = () => goto(i);
    el.ondblclick = () => { if (viewOnly) return; const t = prompt('Name for page ' + (i + 1) + ' (leave empty for none)', pg.title || ''); if (t === null) return; pg.title = t.trim(); buildPages(); dirty(); };
    el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goto(i); } };
    el.ondragstart = e => { e.dataTransfer.setData('text/x-page', String(i)); e.dataTransfer.effectAllowed = 'move'; };
    el.ondragover = e => { if ([...e.dataTransfer.types].includes('text/x-page')) { e.preventDefault(); el.classList.add('over'); } };
    el.ondragleave = () => el.classList.remove('over');
    el.ondrop = e => { e.preventDefault(); el.classList.remove('over'); const from = +e.dataTransfer.getData('text/x-page'); if (!isNaN(from) && from !== i) movePage(from, i); };
    list.append(el);
  });
  const on = list.querySelector('[data-i="' + cur + '"]'); if (on) on.scrollIntoView({ block: 'nearest' });
}
function thumbSoon() {
  clearTimeout(thT);
  thT = setTimeout(() => {
    if (!document.body.classList.contains('show-pages')) return;
    const el = $('plist').querySelector('[data-i="' + cur + '"]'); if (!el) return;
    paintThumb(el.querySelector('canvas'), P());
  }, 500);
}
function goto(i) {
  if (i < 0 || i >= pages.length) return;
  finishEdit();
  cur = i; sel = []; drag = null; buildProps(); fit = true; setup(); desk.scrollTop = 0; desk.scrollLeft = 0; updateView(); focusContent(); draw();
  [...$('plist').children].forEach(el => el.classList.toggle('on', +el.dataset.i === i));
  const on = $('plist').querySelector('[data-i="' + i + '"]'); if (on) on.scrollIntoView({ block: 'nearest' });
  if (LV.host && LV.classroom) lvSend({ t: 'goto', page: P().id });
}
function addPage() { finishEdit(); if (!allowPages(pages.length + 1)) return; pages.splice(cur + 1, 0, newPage(P())); goto(cur + 1); buildPages(); dirty(); toast('Page ' + (cur + 1) + ' added'); }
function dupPage() {
  finishEdit(); if (!allowPages(pages.length + 1)) return;
  const p = P(), c = newPage(p); c.w = p.w; c.h = p.h; c.items = p.items.map(clone);
  pages.splice(cur + 1, 0, c); goto(cur + 1); buildPages(); dirty(); toast('Page duplicated');
}
function delPage() {
  finishEdit();
  if (pages.length < 2) { if (!P().items.length) return; if (!confirm('Clear the only page? You can undo this.')) return; commit(); P().items = []; sel = []; buildProps(); endFast(); redraw(); return; }
  const idx = cur, removed = pages.splice(idx, 1)[0];
  cur = Math.min(idx, pages.length - 1); goto(cur); buildPages(); dirty();
  toast('Page ' + (idx + 1) + ' deleted', 'Undo', () => { pages.splice(idx, 0, removed); goto(idx); buildPages(); dirty(); });
}
function movePage(from, to) { const [p] = pages.splice(from, 1); pages.splice(to, 0, p); cur = to; buildPages(); setup(); dirty(); }
function ui() {
  if (!P()) return;
  $('plabel').textContent = (cur + 1) + ' / ' + pages.length; $('pnlabel').textContent = (cur + 1) + ' / ' + pages.length;
  $('prev').disabled = cur === 0; $('next').disabled = cur === pages.length - 1;
  $('undo').disabled = !P().undo.length && !ed; $('redo').disabled = !P().redo.length;
  $('pmark').setAttribute('aria-pressed', !!P().mark);
  const marks = pages.map((p, i) => [p, i]).filter(([p]) => p.mark), sig = marks.map(([p, i]) => i + ':' + p.title).join('|') + '#' + cur;
  const bs = $('bmsel');
  if (bs.dataset.sig !== sig) {
    bs.dataset.sig = sig; bs.hidden = !marks.length; bs.innerHTML = '';
    bs.append(h('option', { value: '', text: '★ Bookmarks' }));
    marks.forEach(([p, i]) => bs.append(h('option', { value: i, text: (i + 1) + '. ' + (p.title || 'Page ' + (i + 1)) })));
    bs.value = '';
  }
}
function toggleBookmark() {
  const pg = P();
  if (pg.mark) { pg.mark = false; toast('Bookmark removed'); }
  else { const t = prompt('Name this bookmark', pg.title || 'Page ' + (cur + 1)); if (t === null) return; pg.title = t.trim(); pg.mark = true; toast('Page bookmarked. Jump to it from ★ Bookmarks at the top.'); }
  buildPages(); ui(); dirty();
}

/* ================= page settings ================= */
function pageSizeKey(pg) {
  if (pg.inf) return 'inf';
  const a = Math.min(pg.w, pg.h) / MM, b = Math.max(pg.w, pg.h) / MM;
  return Object.keys(SIZES).find(k => Math.abs(SIZES[k][1] - a) < 1 && Math.abs(SIZES[k][2] - b) < 1) || 'custom';
}
function openPageCfg() {
  finishEdit();
  const pg = P(), k = pageSizeKey(pg), sz = $('psz');
  sz.innerHTML = ''; sz.append(h('option', { value: 'inf', text: '∞ Infinite whiteboard' }));
  Object.keys(SIZES).forEach(s => sz.append(h('option', { value: s, text: SIZES[s][0] })));
  if (k === 'custom') sz.append(h('option', { value: 'custom', text: 'Custom (' + Math.round(pg.w / MM) + ' × ' + Math.round(pg.h / MM) + ' mm)' }));
  sz.value = k; $('por').value = pg.w > pg.h ? 'l' : 'p'; $('por').disabled = k === 'inf'; $('ppaper').value = pg.paper; $('pcol').value = pg.pcolor;
  $('dPage').showModal();
}
function applyPageCfg(pg) {
  const k = $('psz').value, land = $('por').value === 'l';
  if (k === 'inf') {
    if (!pg.inf) {
      pg.inf = true;
      if (pg.items.length) { const dx = 800, dy = 800; pg.items.forEach(i => { i.x += dx; i.y += dy; }); pg.undo = []; pg.redo = []; }
      pg.w = Math.max(pg.w + 1600, INF_W); pg.h = Math.max(pg.h + 1600, INF_H);
    }
  } else {
    if (pg.inf) {
      delete pg.inf;
      if (pg.items.length) { const b = groupBox(pg.items), dx = 40 - b.x0, dy = 40 - b.y0; pg.items.forEach(i => { i.x += dx; i.y += dy; }); pg.undo = []; pg.redo = []; }
    }
    if (k !== 'custom') { const a = SIZES[k][1] * MM, b = SIZES[k][2] * MM; pg.w = land ? b : a; pg.h = land ? a : b; }
    else if ((pg.w > pg.h) !== land) { const t = pg.w; pg.w = pg.h; pg.h = t; }
  }
  pg.paper = $('ppaper').value; pg.pcolor = $('pcol').value;
}
['psz', 'por', 'ppaper', 'pcol'].forEach(id => $(id).addEventListener('change', () => {
  applyPageCfg(P()); $('por').disabled = $('psz').value === 'inf'; fit = true; setup(); growInf(); focusContent(); dirty(); buildPages();
}));
$('pall').onclick = () => { pages.forEach(applyPageCfg); fit = true; setup(); focusContent(); dirty(); buildPages(); toast('Applied to all ' + pages.length + ' pages'); };
$('pclear').onclick = () => { if (!P().items.length) return; commit(); P().items = []; sel = []; buildProps(); endFast(); redraw(); $('dPage').close(); toast('Page cleared', 'Undo', undo); };

/* ================= templates ================= */
const TEMPLATES = {
  daily: ['Daily planner', 'Hour-by-hour schedule, top 3 priorities, to-do list and notes.'],
  weekly: ['Weekly planner', 'One box for each day of the week plus notes.'],
  todo: ['To-do list', 'A full page of tick boxes.'],
  maths: ['Maths worksheet', 'Name / class / date header and numbered questions on graph paper.'],
  cornell: ['Cornell notes', 'Cue column, notes area and summary, with a topic header.'],
  meeting: ['Meeting notes', 'Details, notes, decisions and an action-item table.'],
  graphws: ['Graph worksheet', 'Big X–Y axes on graph paper with a table of values.'],
  mindmap: ['Mind map', 'A central idea with six branches you can move.'],
  kanban: ['Kanban board', 'To do, Doing and Done columns with sticky notes.'],
  flash: ['Flashcards (to cut out)', 'Eight cards to cut out: question on the front.'],
  flashstudy: ['Flashcards (study mode)', 'A question / answer table you can quiz yourself on with the Study button.'],
  habits: ['Habit tracker', 'Track up to ten habits across a month.'],
  timetable: ['Class timetable', 'Monday to Friday, eight periods.'],
  story: ['Storyboard', 'Six frames with space for notes.']
};
function buildTemplate(key) {
  const A = SIZES.a4, land = ['weekly', 'mindmap', 'kanban', 'habits', 'timetable', 'story'].includes(key);
  const W = (land ? A[2] : A[1]) * MM, H = (land ? A[1] : A[2]) * MM, m = 14 * MM, items = [];
  const paper = { maths: 'grid', graphws: 'grid', cornell: 'cornell', daily: 'dots' }[key] || 'plain';
  const T = (text, x, y, o) => { const t = Object.assign({ k: 'text', text, x, y, font: 'sans', size: 15, color: '#1f2937', bold: false, italic: false, align: 'left', bg: 'none', rot: 0, w: 400 }, o || {}); if (o && o.w) layText(t); else fitTextWidth(t, W - x - m); items.push(t); return t; };
  const R = (x, y, w, hh, o) => { const s = Object.assign({ k: 'shape', shape: 'rect', x, y, w, h: hh, rot: 0, color: '#94a3b8', size: 1.4, alpha: 100, fill: 'none', dash: false, ln: [0, 0, 1, 1], lock: true }, o || {}); items.push(s); return s; };
  const L = (x1, y1, x2, y2, o) => { const x = Math.min(x1, x2), y = Math.min(y1, y2), w = Math.max(1, Math.abs(x2 - x1)), hh = Math.max(1, Math.abs(y2 - y1)); items.push(Object.assign({ k: 'shape', shape: 'line', x, y, w, h: hh, rot: 0, color: '#b6c2d4', size: 1.1, alpha: 100, fill: 'none', dash: false, ln: [(x1 - x) / w, (y1 - y) / hh, (x2 - x) / w, (y2 - y) / hh], lock: true }, o || {})); };
  const Tb = (x, y, w, cells, o) => { const t = Object.assign({ k: 'table', x, y, w, rows: cells.length, cols: cells[0].length, cells: cells.map(r => r.slice()), cw: Array(cells[0].length).fill(1 / cells[0].length), size: 13, color: '#1f2937', bcolor: '#94a3b8', head: true, hbg: '#e6edfb', font: 'sans', rot: 0 }, o || {}); layTable(t); items.push(t); return t; };
  const title = (s, sub) => { T(s, m, m, { size: 30, bold: true }); if (sub) T(sub, W - m - 70 * MM, m + 6, { size: 14, color: '#64748b', w: 70 * MM }); };
  const checks = (x, y, w, n, gap) => { for (let i = 0; i < n; i++) { const yy = y + i * gap; R(x, yy - 4.5 * MM, 4.5 * MM, 4.5 * MM, { color: '#64748b', size: 1.4 }); L(x + 8 * MM, yy, x + w, yy); } };
  const blank = (r, c) => Array.from({ length: r }, () => Array(c).fill(''));
  if (key === 'daily') {
    title('Daily plan', 'Date: ____________');
    const lw = (W - 2 * m) * 0.56, top = m + 20 * MM;
    const rows = [['Time', 'Plan']]; for (let hr = 7; hr <= 20; hr++) rows.push([(hr > 12 ? hr - 12 : hr) + (hr < 12 ? ' am' : ' pm'), '']);
    Tb(m, top, lw, rows, { cw: [0.24, 0.76], minRow: 11.5 * MM });
    const x2 = m + lw + 8 * MM, w2 = W - m - x2;
    T('Top 3 priorities', x2, top, { size: 16, bold: true });
    Tb(x2, top + 9 * MM, w2, [['1', ''], ['2', ''], ['3', '']], { head: false, cw: [0.13, 0.87], minRow: 11 * MM });
    T('To do', x2, top + 50 * MM, { size: 16, bold: true });
    checks(x2, top + 64 * MM, w2, 9, 10 * MM);
    T('Notes', x2, top + 160 * MM, { size: 16, bold: true });
    R(x2, top + 169 * MM, w2, H - m - (top + 169 * MM), { shape: 'round' });
  } else if (key === 'weekly') {
    title('Week of ____________');
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Notes'], top = m + 18 * MM;
    const cw = (W - 2 * m - 3 * 5 * MM) / 4, ch = (H - top - m - 5 * MM) / 2;
    days.forEach((d, i) => { const x = m + (i % 4) * (cw + 5 * MM), y = top + Math.floor(i / 4) * (ch + 5 * MM); R(x, y, cw, ch, { shape: 'round', color: '#9db2d6' }); T(d, x + 4 * MM, y + 3 * MM, { size: 15, bold: true, color: d === 'Notes' ? '#7c3aed' : '#1d4ed8' }); });
  } else if (key === 'todo') {
    title('To-do list', 'Date: ____________');
    checks(m, m + 30 * MM, W - 2 * m, 24, 10 * MM);
  } else if (key === 'maths') {
    Tb(m, m, W - 2 * m, [['Name:', '', 'Class:', '', 'Date:', '']], { head: false, cw: [0.1, 0.36, 0.1, 0.16, 0.09, 0.19], minRow: 10 * MM, size: 13 });
    T('Worksheet: ______________________', m, m + 16 * MM, { size: 22, bold: true });
    const top = m + 32 * MM, gap = (H - top - m) / 6;
    for (let i = 0; i < 6; i++) { T((i + 1) + '.', m, top + i * gap, { size: 18, bold: true, color: '#1d4ed8' }); if (i) L(m, top + i * gap - 4 * MM, W - m, top + i * gap - 4 * MM, { color: '#94a3b8', dash: true }); }
  } else if (key === 'cornell') {
    T('Topic: ______________________', 6 * MM, 8 * MM, { size: 18, bold: true });
    T('Date: __________', W - 60 * MM, 9 * MM, { size: 14, color: '#64748b', w: 55 * MM });
  } else if (key === 'meeting') {
    title('Meeting notes');
    const top = m + 18 * MM;
    Tb(m, top, W - 2 * m, [['Date', ''], ['Time', ''], ['Attendees', ''], ['Purpose', '']], { head: false, cw: [0.22, 0.78], minRow: 9 * MM, hbg: '#e6edfb' });
    T('Notes', m, top + 44 * MM, { size: 16, bold: true }); R(m, top + 52 * MM, W - 2 * m, 70 * MM, { shape: 'round' });
    T('Decisions', m, top + 128 * MM, { size: 16, bold: true }); R(m, top + 136 * MM, W - 2 * m, 32 * MM, { shape: 'round' });
    T('Action items', m, top + 174 * MM, { size: 16, bold: true });
    Tb(m, top + 182 * MM, W - 2 * m, [['Task', 'Owner', 'Due']].concat(blank(5, 3)), { cw: [0.6, 0.24, 0.16], minRow: 9 * MM });
  } else if (key === 'graphws') {
    T('Graph of: ______________________', m, m, { size: 20, bold: true });
    const s = W - 2 * m; R(m, m + 14 * MM, s, s, { shape: 'axes', color: '#1f2937', size: 2 });
    Tb(m, m + 20 * MM + s, s, [['x', '−3', '−2', '−1', '0', '1', '2', '3'], ['y', '', '', '', '', '', '', '']], { minRow: 10 * MM, size: 14 });
  } else if (key === 'mindmap') {
    const cx = W / 2, cy = H / 2 + 6 * MM, colors = ['#dc2626', '#ea580c', '#15803d', '#0891b2', '#7c3aed', '#db2777'];
    const nodes = colors.map((c, i) => { const a = -Math.PI / 2 + i * TAU / 6; return [cx + Math.cos(a) * 105 * MM, cy + Math.sin(a) * 62 * MM, c]; });
    nodes.forEach(n => L(cx, cy, n[0], n[1], { color: n[2], size: 2.5, lock: false }));
    R(cx - 36 * MM, cy - 17 * MM, 72 * MM, 34 * MM, { shape: 'ellipse', color: '#1d4ed8', size: 2.5, fill: 'light', lock: false });
    T('Main idea', cx - 34 * MM, cy - 5 * MM, { size: 22, bold: true, align: 'center', w: 68 * MM });
    nodes.forEach(n => { R(n[0] - 25 * MM, n[1] - 11 * MM, 50 * MM, 22 * MM, { shape: 'ellipse', color: n[2], size: 2, fill: 'light', lock: false }); T('Idea', n[0] - 23 * MM, n[1] - 3.5 * MM, { size: 15, align: 'center', w: 46 * MM }); });
    T('Mind map', m, m, { size: 24, bold: true });
  } else if (key === 'kanban') {
    title('Project board');
    const cols = [['To do', 'yellow'], ['Doing', 'blue'], ['Done', 'green']], top = m + 18 * MM, cw = (W - 2 * m - 2 * 6 * MM) / 3;
    cols.forEach((c, i) => { const x = m + i * (cw + 6 * MM); R(x, top, cw, H - top - m, { shape: 'round', color: '#9db2d6', fill: 'light' }); T(c[0], x + 5 * MM, top + 4 * MM, { size: 18, bold: true }); T('Task', x + 6 * MM, top + 18 * MM, { size: 16, bg: c[1], w: cw - 12 * MM }); });
  } else if (key === 'flash') {
    const cw = (W - 2 * m - 6 * MM) / 2, ch = (H - 2 * m - 3 * 6 * MM) / 4;
    for (let i = 0; i < 8; i++) { const x = m + (i % 2) * (cw + 6 * MM), y = m + Math.floor(i / 2) * (ch + 6 * MM); R(x, y, cw, ch, { dash: true, color: '#94a3b8' }); T('Q' + (i + 1), x + 4 * MM, y + 3 * MM, { size: 12, color: '#94a3b8' }); }
  } else if (key === 'flashstudy') {
    T('Flashcards', m, m, { size: 28, bold: true });
    T('Type questions and answers, then press Study (the cards button in the toolbar) to quiz yourself.', m, m + 12 * MM, { size: 12, color: '#64748b', w: W - 2 * m });
    Tb(m, m + 24 * MM, W - 2 * m, [['Question', 'Answer']].concat(blank(14, 2)), { cw: [0.5, 0.5], minRow: 12 * MM, size: 14 });
  } else if (key === 'habits') {
    title('Habit tracker', 'Month: ____________');
    const head = ['Habit']; for (let d = 1; d <= 31; d++) head.push(String(d));
    Tb(m, m + 18 * MM, W - 2 * m, [head].concat(blank(10, 32)), { size: 9, cw: [0.16].concat(Array(31).fill(0.84 / 31)), minRow: 12 * MM });
  } else if (key === 'timetable') {
    title('Timetable');
    const rows = [['Time', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']];
    for (let i = 0; i < 8; i++) rows.push([(8 + i) + ':00', '', '', '', '', '']);
    Tb(m, m + 18 * MM, W - 2 * m, rows, { cw: [0.1, 0.18, 0.18, 0.18, 0.18, 0.18], minRow: 17 * MM, size: 13 });
  } else if (key === 'story') {
    title('Storyboard', 'Project: ____________');
    const top = m + 18 * MM, fw = (W - 2 * m - 2 * 8 * MM) / 3, fh = fw * 9 / 16;
    for (let i = 0; i < 6; i++) { const x = m + (i % 3) * (fw + 8 * MM), y = top + Math.floor(i / 3) * (fh + 30 * MM); R(x, y, fw, fh, { color: '#475569', size: 1.6 }); T('Scene ' + (i + 1), x, y + fh + 2 * MM, { size: 12, bold: true, color: '#475569' }); L(x, y + fh + 14 * MM, x + fw, y + fh + 14 * MM); L(x, y + fh + 22 * MM, x + fw, y + fh + 22 * MM); }
  }
  const pg = newPage({ w: W, h: H, paper, pcolor: 'white' }); pg.items = items;
  return pg;
}
function openTemplates() {
  finishEdit(); const box = $('tpls'); box.innerHTML = '';
  Object.keys(TEMPLATES).forEach(k => box.append(h('button', { type: 'button', onclick: () => { $('dTpl').close('ok'); addTemplatePage(k); } }, h('b', { text: TEMPLATES[k][0] }), h('span', { text: TEMPLATES[k][1] }))));
  $('dTpl').showModal();
}
function addTemplatePage(k) {
  const replace = !P().items.length;
  if (!allowPages(replace ? pages.length : pages.length + 1)) return;
  const pg = buildTemplate(k); pg.title = TEMPLATES[k][0];
  if (replace) pages[cur] = pg; else pages.splice(cur + 1, 0, pg);
  goto(replace ? cur : cur + 1); buildPages(); dirty(); toast(TEMPLATES[k][0] + ' added. Double-click text or table cells to type.');
}
