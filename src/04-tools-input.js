/* ================= tools ================= */
// The left toolbar: everyday tools stay visible; the rest live in three groups so it isn't crowded.
const TOOLS = [['select', 'Select, move, resize, rotate (V)'], ['lasso', 'Lasso: draw around things to select them (Q)'], ['hand', 'Pan the page (H, or hold Space)'], '|',
  ['pen', 'Pen (P)'], ['brush', 'Fountain pen: thicker when slow (B)'], ['hl', 'Highlighter (M)'], ['erase', 'Eraser (E)'], '|',
  ['shape', 'Shapes and lines (S)'], ['text', 'Text: click and type (T)'], ['sticky', 'Sticky note (N)'], '|',
  { group: 'insert', icon: 'image', label: 'Insert', title: 'Insert: pictures, camera, paste, table, stickers, formula, graph', items: [['@image', 'Pictures from your device'], ['@camera', 'Take a photo (straightens like a scanner)'], ['@paste', 'Paste', 'Ctrl+V'], ['@table', 'Table'], ['@sticker', 'Stickers and symbols'], ['stamp', 'Numbering: tap to place 1, 2, 3…', 'I'], ['@formula', 'Formula / equation', 'F'], ['@graph', 'Graph plotter', 'G'], ['snip', 'Screenshot part of the page', 'X'], ['@screen', 'Capture your screen or a window']] },
  { group: 'study', icon: 'study', label: 'Study', title: 'Study: tape, flashcards, zoom writing box, laser pointer', items: [['tape', 'Study tape: cover and reveal', 'U'], ['@study', 'Quiz me with flashcards'], ['@zoombox', 'Zoom writing box'], ['laser', 'Laser pointer', 'K']] },
  { group: 'voice', icon: 'audio', label: 'Voice', title: 'Voice: record audio, voice typing, read aloud', items: [['@audio', 'Record audio notes'], ['@dictate', 'Voice typing'], ['@speak', 'Read typed text aloud']] }];
const GROUP_OF = {};
function railAction(name, act, anchor) { if (act) ACTIONS[name](anchor); else if (name === 'shape') toggleShapeMenu(anchor); else setTool(name); }
function buildRail() {
  const rail = $('rail'), pop = $('railPop');
  TOOLS.forEach(t => {
    if (t === '|') { rail.append(h('hr')); return; }
    if (t.group) {
      const gb = h('button', { class: 'ib grp-btn', id: 'g-' + t.group, title: t.title, 'aria-label': t.title, 'aria-haspopup': 'true', 'aria-pressed': 'false', html: icon(t.icon) });
      const box = h('div', { 'data-group': t.group, hidden: true }, h('h5', { text: t.label }));
      t.items.forEach(([id, label, key]) => {
        const act = id[0] === '@', name = act ? id.slice(1) : id;
        GROUP_OF[name] = t.group;
        const b = h('button', { type: 'button', id: 't-' + name, 'data-tool': act ? null : name, role: 'menuitem', html: icon(name) + '<span>' + label + '</span>' + (key ? '<kbd>' + key + '</kbd>' : '') });
        b.onclick = () => { pop.hidden = true; railAction(name, act, gb); };
        box.append(b);
      });
      pop.append(box);
      gb.onclick = () => {
        if (!pop.hidden && pop.dataset.open === t.group) { pop.hidden = true; return; }
        [...pop.children].forEach(c => { c.hidden = c.dataset.group !== t.group; }); pop.dataset.open = t.group; popNear(pop, gb);
      };
      rail.append(gb);
      return;
    }
    const [id, title] = t, act = id[0] === '@', name = act ? id.slice(1) : id;
    const b = h('button', { class: 'ib', id: 't-' + name, title, 'aria-label': title, html: icon(name), 'data-tool': act ? null : name });
    if (!act) b.setAttribute('aria-pressed', 'false');
    b.onclick = () => railAction(name, act, b);
    rail.append(b);
  });
  // show a red dot on a group while something inside it is recording or switched on
  new MutationObserver(() => {
    TOOLS.filter(t => t.group).forEach(t => { $('g-' + t.group).classList.toggle('rec', !!pop.querySelector('[data-group="' + t.group + '"] .recording, [data-group="' + t.group + '"] .on')); });
  }).observe(pop, { subtree: true, attributes: true, attributeFilter: ['class'] });
  document.addEventListener('pointerdown', e => { if (!pop.hidden && !e.target.closest('#railPop,.grp-btn')) pop.hidden = true; });
  const menu = $('shapeMenu');
  Object.keys(SHAPES).forEach(s => {
    menu.append(h('button', { 'data-s': s, role: 'menuitem', html: icon(s) + '<span>' + SHAPES[s] + '</span>', onclick: () => { menu.hidden = true; setShape(s); } }));
  });
  const grid = $('tgrid');
  for (let r = 1; r <= 8; r++) for (let c = 1; c <= 8; c++) {
    const s = h('span', { 'data-r': r, 'data-c': c, role: 'button', 'aria-label': r + ' by ' + c + ' table' });
    s.onmouseenter = () => { [...grid.children].forEach(x => x.classList.toggle('on', +x.dataset.r <= r && +x.dataset.c <= c)); $('tglabel').textContent = r + ' rows × ' + c + ' columns'; };
    s.onclick = () => { $('tableMenu').hidden = true; insertTable(r, c); };
    grid.append(s);
  }
}
function popNear(m, b) {
  const r = b.getBoundingClientRect(); m.hidden = false;
  m.style.left = Math.min(r.right + 6, innerWidth - m.offsetWidth - 8) + 'px'; m.style.top = Math.max(8, Math.min(r.top, innerHeight - m.offsetHeight - 10)) + 'px';
}
function toggleShapeMenu(b) {
  const m = $('shapeMenu'); if (!m.hidden) { m.hidden = true; return; }
  popNear(m, b); [...m.children].forEach(x => x.setAttribute('aria-pressed', x.dataset.s === st.shape));
}
function nextStampN() { // carry on after the highest number already on this page
  let m = 0; for (const i of P().items) if (i.k === 'badge' && i.ns === st.stampStyle) m = Math.max(m, i.n || 0);
  return m + 1;
}
function setStampN(n) { st.stampN = clamp(Math.floor(n) || 1, 1, 999); $('stmNext').value = st.stampN; $('stmNext').title = 'Next: ' + numLabel(st.stampStyle, st.stampN); }
function setShape(s) { st.shape = s; $('t-shape').innerHTML = icon(s); setTool('shape'); }
function setTool(t) {
  finishEdit();
  tool = t;
  document.body.className = document.body.className.replace(/\bt-\w+/g, '').trim() + ' t-' + t;
  document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === t));
  document.querySelectorAll('.grp-btn').forEach(b => b.setAttribute('aria-pressed', 'g-' + GROUP_OF[t] === b.id));
  if (t !== 'select' && t !== 'lasso' && sel.length) { sel = []; buildProps(); }
  const sk = SIZEKEY[t]; if (sk) { $('size').max = t === 'erase' || t === 'hl' || t === 'stamp' ? 80 : 40; $('size').value = sizes[sk]; $('sizev').textContent = sizes[sk]; }
  if (t === 'text' || t === 'sticky') syncTextBar(null);
  if (t === 'stamp') setStampN(nextStampN());
  $('shapeMenu').hidden = true; $('tableMenu').hidden = true;
  updCursor(); redraw();
}
function cursorFor() {
  if (spaceDown || tool === 'hand') return drag && drag.m === 'pan' ? 'grabbing' : 'grab';
  if (tool === 'select') return 'default';
  if (tool === 'text' || tool === 'sticky') return 'text';
  if (tool === 'erase' || tool === 'pen' || tool === 'brush' || tool === 'hl') {
    const d = clamp(Math.round(sizes[SIZEKEY[tool]] * zoom), 4, 120), r = d / 2 + 1, s = d + 4;
    const fill = tool === 'erase' ? 'rgba(255,255,255,.6)' : tool === 'hl' ? st.color + '66' : st.color;
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + s + '" height="' + s + '"><circle cx="' + (s / 2) + '" cy="' + (s / 2) + '" r="' + (r - 1) + '" fill="' + fill + '" stroke="' + (tool === 'erase' ? '#333' : '#fff') + '" stroke-width="1"/></svg>';
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '") ' + Math.round(s / 2) + ' ' + Math.round(s / 2) + ', crosshair';
  }
  return 'crosshair';
}
function updCursor(p) {
  if (p && tool !== 'hand' && !spaceDown) {
    const ih = instHit(p); if (ih) { cv.style.cursor = ih.part === 'rot' ? 'grab' : 'move'; return; }
  }
  if ((tool === 'select' || tool === 'lasso') && p && sel.length) {
    if (sel.length === 1 && !sel[0].lock) {
      const hd = handleAt(sel[0], p);
      if (hd) { cv.style.cursor = hd.m === 'rot' ? 'grab' : (hd.hx === hd.hy ? 'nwse-resize' : 'nesw-resize'); return; }
    }
    if (sel.length > 1 && groupHandleAt(p)) { cv.style.cursor = 'nwse-resize'; return; }
    if (sel.some(i => !i.lock && hitItem(i, p, 4 / zoom))) { cv.style.cursor = 'move'; return; }
  }
  cv.style.cursor = cursorFor();
}

/* ================= hit testing ================= */
function hitItem(it, p, t, outline) {
  const q = toLocal(it, p);
  if (q[0] < it.x - t || q[0] > it.x + it.w + t || q[1] < it.y - t || q[1] > it.y + it.h + t) return false;
  if (it.k === 'stroke') {
    if (it.erase) return false;
    const pts = spts(it), r = it.size * 0.55 + t;
    if (pts.length === 1) return dist(pts[0], q) <= r;
    for (let i = 1; i < pts.length; i++) if (segDist(q, pts[i - 1], pts[i]) <= r) return true;
    return false;
  }
  if (it.k === 'shape') {
    if (LINEY[it.shape]) { const [a, b] = lineEnds(it); return segDist(q, a, b) <= it.size / 2 + t + 2; }
    if (outline && (!it.fill || it.fill === 'none')) { const e = it.size / 2 + t; return q[0] < it.x + e || q[0] > it.x + it.w - e || q[1] < it.y + e || q[1] > it.y + it.h - e; }
  }
  return true;
}
function hitTest(p) {
  const items = P().items, t = 5 / zoom;
  for (let pass = 0; pass < 2; pass++)
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      if (!!it.lock !== (pass === 1)) continue;
      if (hitItem(it, p, t)) return it;
    }
  return null;
}
function handleAt(it, p) {
  const r = 11 / zoom;
  if (dist(rotHandle(it), p) < r) return { m: 'rot' };
  const cs = corners(it), HX = [0, 1, 1, 0], HY = [0, 0, 1, 1];
  for (let i = 0; i < 4; i++) if (dist(cs[i], p) < r) return { m: 'resize', hx: HX[i], hy: HY[i] };
  return null;
}
function groupHandleAt(p) { if (sel.length < 2 || sel.some(i => i.lock)) return false; const b = groupBox(sel), k = 1 / zoom; return dist(p, [b.x1 + 4 * k, b.y1 + 4 * k]) < 11 * k; }
function expand(list) {
  const gids = new Set(list.filter(i => i.gid).map(i => i.gid));
  if (!gids.size) return list.slice();
  return P().items.filter(i => list.includes(i) || (i.gid && gids.has(i.gid)));
}
function onSelection(p) {
  if (!sel.length) return false;
  if (sel.length === 1 && !sel[0].lock && handleAt(sel[0], p)) return true;
  if (groupHandleAt(p)) return true;
  return sel.some(i => hitItem(i, p, 5 / zoom));
}

/* ================= smart shapes ================= */
function recognize(it) {
  const p = it.pts; if (p.length < 6) return null;
  let L = 0; for (let i = 1; i < p.length; i++) L += dist(p[i - 1], p[i]);
  const a = p[0], b = p[p.length - 1], chord = dist(a, b);
  const base = { k: 'shape', color: it.color, size: it.size, alpha: it.alpha, fill: 'none', dash: false, rot: 0, rec: it.rec, rt: it.rt };
  if (chord > 25 && chord / L > 0.93) {
    let dev = 0; for (const q of p) dev = Math.max(dev, segDist(q, a, b));
    if (dev < Math.max(5, chord * 0.06)) {
      const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.max(1, Math.abs(b[0] - a[0])), hh = Math.max(1, Math.abs(b[1] - a[1]));
      return Object.assign(base, { shape: 'line', x, y, w, h: hh, ln: [(a[0] - x) / w, (a[1] - y) / hh, (b[0] - x) / w, (b[1] - y) / hh] });
    }
  }
  if (chord < Math.max(22, L * 0.18) && L > 60) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const q of p) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }
    const rx = (x1 - x0) / 2, ry = (y1 - y0) / 2; if (rx < 8 || ry < 8) return null;
    const cx = x0 + rx, cy = y0 + ry, m = Math.min(rx, ry);
    let eE = 0, eR = 0;
    for (const q of p) {
      eE += Math.abs(Math.hypot((q[0] - cx) / rx, (q[1] - cy) / ry) - 1);
      eR += Math.min(Math.abs(q[0] - x0), Math.abs(q[0] - x1), Math.abs(q[1] - y0), Math.abs(q[1] - y1)) / m;
    }
    eE /= p.length; eR /= p.length;
    if (eR < 0.07 && eR < eE) return Object.assign(base, { shape: 'rect', x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
    if (eE < 0.11) return Object.assign(base, { shape: 'ellipse', x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
  }
  return null;
}

/* ================= pointer input ================= */
const touches = new Map(); let pinch = null;
function startPan(e) {
  drag = { m: 'pan', x: e.clientX, y: e.clientY, sl: desk.scrollLeft, st: desk.scrollTop };
  try { (e.currentTarget || cv).setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
  updCursor();
}
function cancelDrag() {
  if (drag && (drag.m === 'draw' || drag.m === 'shape')) { const p = P(); if (p.undo.length) p.items = p.undo.pop(); }
  drag = null; endFast(); redraw();
}
function snapPt(p) { if (!st.snap) return p; const s = 5 * MM; return [Math.round(p[0] / s) * s, Math.round(p[1] / s) * s]; }
function penFactor(e) { return e.pointerType === 'pen' && e.pressure > 0 ? clamp(0.25 + e.pressure * 1.35, 0.25, 1.6) : 1; }
function stamp(it) { if (rec) { it.rec = rec.id; it.rt = Math.round(performance.now() - rec.t0); } return it; }

function selectDown(e, p) {
  if (sel.length === 1 && !sel[0].lock) {
    const hd = handleAt(sel[0], p), it = sel[0];
    if (hd) { drag = { m: hd.m, hx: hd.hx, hy: hd.hy, it, o: { x: it.x, y: it.y, w: it.w, h: it.h, rot: it.rot || 0 }, c: false }; return; }
  }
  if (groupHandleAt(p)) {
    drag = { m: 'gscale', b: groupBox(sel), o: sel.map(i => ({ i, c: center(i), w: i.w, h: i.h, size: i.size })), c: false }; return;
  }
  const hit = hitTest(p);
  if (hit) {
    const grp = expand([hit]);
    if (e.shiftKey) { sel = sel.includes(hit) ? sel.filter(i => !grp.includes(i)) : sel.concat(grp.filter(i => !sel.includes(i))); buildProps(); redraw(); return; }
    if (!sel.includes(hit)) { sel = grp; buildProps(); }
    const movable = sel.filter(i => !i.lock);
    drag = movable.length ? { m: 'move', p, o: movable.map(i => [i, i.x, i.y]), c: false } : null;
  } else {
    drag = { m: 'band', a: p, b: p, base: e.shiftKey ? sel.slice() : [] };
    if (!e.shiftKey && sel.length) { sel = []; buildProps(); }
  }
  redraw();
}
function tapeHit(p) { const items = P().items; for (let i = items.length - 1; i >= 0; i--) { const it = items[i]; if (it.k === 'tape' && hitItem(it, p, 3 / zoom)) return it; } return null; }
function toggleTape(it) { it.open = !it.open; endFast(); redraw(); if (!viewOnly) { unsaved = true; dirty(); } }
function onDown(e) {
  $('shapeMenu').hidden = true; $('tableMenu').hidden = true; $('stickerMenu').hidden = true;
  // on small screens the page list covers the page, so touching the page closes it
  if (innerWidth < 760 && document.body.classList.contains('show-pages')) { document.body.classList.remove('show-pages'); $('togglePages').setAttribute('aria-pressed', 'false'); return; }
  if (ed) { finishEdit(); return; }
  const inZoom = e.currentTarget === $('zcv');
  if (e.pointerType === 'touch') {
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (touches.size === 2) { cancelDrag(); const [a, b] = [...touches.values()]; pinch = { d: dist(a, b) || 1, z: zoom, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; return; }
    if (touches.size > 2) return;
    if (st.stylus) { startPan(e); return; }
  }
  if (e.button === 0 && (e.ctrlKey || e.metaKey || tool === 'hand' || tool === 'laser' || tool === 'tape' || present || viewOnly)) {
    const q = pos(e), tp = tapeHit(q);
    if (tp && (tool !== 'tape' || !e.shiftKey)) { toggleTape(tp); return; }
    const lk = linkHit(q); if (lk && followLink(lk)) return;
  }
  if (e.button === 1 || (e.button === 0 && !inZoom && (spaceDown || tool === 'hand' || viewOnly))) { e.preventDefault(); startPan(e); return; }
  if (e.button !== 0 || (viewOnly && inZoom)) return;
  try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
  const p = pos(e), items = P().items;
  if (ZB.on && !inZoom) { // drag the zoom box's handle on the page
    const k = 1 / zoom;
    if (p[0] >= ZB.x && p[0] <= ZB.x + 64 * k && p[1] >= ZB.y - 18 * k && p[1] <= ZB.y) { drag = { m: 'zb-move', p, o: { x: ZB.x, y: ZB.y } }; return; }
  }
  if (tool === 'stamp') {
    commit();
    const it = stamp({ k: 'badge', n: st.stampN, ns: st.stampStyle, label: numLabel(st.stampStyle, st.stampN), bs: st.stampShape, color: st.color === '#ffffff' ? '#2563eb' : st.color, x: p[0], y: p[1], w: 1, h: 1, rot: 0 });
    sizeBadge(it, sizes.stamp); it.x = p[0] - it.w / 2; it.y = p[1] - it.h / 2;
    items.push(it); setStampN(st.stampN + 1); endFast(); redraw(); dirty(); return;
  }
  if (tool === 'snip') { drag = { m: 'snip', a: p, b: p }; return; }
  if (tool === 'tape') {
    commit(); const a = p;
    const it = stamp({ k: 'tape', x: a[0], y: a[1], w: 1, h: 1, rot: 0, color: st.color === '#111827' || st.color === '#ffffff' ? '#f59e0b' : st.color, open: false });
    items.push(it); drag = { m: 'shape', a, it, tape: true }; return;
  }

  const ih = instHit(p);
  if (ih) {
    const o = inst[ih.which];
    if (ih.part === 'body') drag = { m: 'inst-move', which: ih.which, p, o: { x: o.x, y: o.y } };
    else {
      const c = ih.which === 'ruler' ? (() => { const f = rulerFrame(o); return [o.x + f.d[0] * o.len / 2 + f.n[0] * o.w / 2, o.y + f.d[1] * o.len / 2 + f.n[1] * o.w / 2]; })() : [o.x, o.y];
      drag = { m: 'inst-rot', which: ih.which, c, a0: Math.atan2(p[1] - c[1], p[0] - c[0]), r0: o.rot, o0: [o.x, o.y] };
    }
    return;
  }
  if (tool === 'select' || (tool === 'lasso' && onSelection(p))) { selectDown(e, p); return; }
  if (tool === 'lasso') { if (sel.length) { sel = []; buildProps(); } drag = { m: 'lasso', pts: [p] }; redraw(); return; }
  if (tool === 'pen' || tool === 'brush' || tool === 'hl' || (tool === 'erase' && st.emode === 'pixel')) {
    commit();
    const size = sizes[SIZEKEY[tool]], snapR = tool !== 'erase' && rulerSnap(p);
    const p0 = snapR ? projectRuler([p[0], p[1], penFactor(e)], size) : [p[0], p[1], penFactor(e)];
    const it = stamp({ k: 'stroke', live: true, pts: [p0], color: st.color, size, alpha: tool === 'hl' ? 100 : st.alpha, rot: 0, x: 0, y: 0, w: 0, h: 0 });
    if (tool === 'hl') it.hl = true;
    if (tool === 'erase') it.erase = true;
    if (tool === 'brush' || e.pointerType === 'pen') it.var = true;
    if (tool === 'brush' && e.pointerType !== 'pen') it.pts[0][2] = 1.2;
    items.push(it); drag = { m: 'draw', it, t: e.timeStamp, f: 1.2, ruler: snapR, inZoom };
    if (!it.erase) beginFast(it);
    redraw(); return;
  }
  if (tool === 'erase') { drag = { m: 'erase', c: false }; eraseAt(p); return; }
  if (tool === 'laser') { drag = { m: 'laser' }; if (!fast) beginFast(null); laser.push({ x: p[0], y: p[1], t: performance.now() }); if (!laserRaf) laserRaf = requestAnimationFrame(laserLoop); return; }
  if (tool === 'shape') {
    commit(); const a = snapPt(p);
    const it = stamp({ k: 'shape', shape: st.shape, x: a[0], y: a[1], w: 1, h: 1, rot: 0, color: st.color, size: sizes.shape, alpha: st.alpha, fill: st.fill, dash: st.dash, ln: [0, 0, 1, 1] });
    items.push(it); drag = { m: 'shape', a, it }; beginFast(it); return;
  }
  if (tool === 'text' || tool === 'sticky') {
    const hit = hitTest(p);
    if (hit && hit.k === 'text') { openText({ item: hit }); return; }
    if (hit && hit.k === 'table') { const c = cellAt(hit, p); if (c) { openCell(hit, c[0], c[1]); return; } }
    openText({ at: p, sticky: tool === 'sticky' });
  }
}
cv.addEventListener('pointerdown', onDown);

function onMove(e) {
  if (e.pointerType === 'touch' && touches.has(e.pointerId)) {
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && touches.size === 2) {
      const [a, b] = [...touches.values()], d = dist(a, b), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      setZoom(pinch.z * d / pinch.d, m[0], m[1]);
      desk.scrollLeft -= m[0] - pinch.m[0]; desk.scrollTop -= m[1] - pinch.m[1]; pinch.m = m;
      return;
    }
  }
  const p = pos(e);
  if (LV.conns.length) lvPtr(p);
  if (!drag) { updCursor(p); if (e.ctrlKey || e.metaKey || tool === 'hand' || viewOnly) { if (linkHit(p)) cv.style.cursor = 'pointer'; } return; }
  const it = drag.it;
  switch (drag.m) {
    case 'pan':
      desk.scrollLeft = drag.sl - (e.clientX - drag.x); desk.scrollTop = drag.st - (e.clientY - drag.y); return;
    case 'draw': {
      const evs = (e.getCoalescedEvents && e.getCoalescedEvents().length) ? e.getCoalescedEvents() : [e];
      for (const ev of evs) {
        let q = pos(ev); const last = it.pts[it.pts.length - 1];
        if (drag.ruler) q = projectRuler(q, it.size);
        if (dist(q, last) < 0.6 / zoom) continue;
        let f = 1;
        if (it.var) {
          if (ev.pointerType === 'pen') f = penFactor(ev);
          else { const dt = Math.max(1, ev.timeStamp - drag.t), v = dist(q, last) * zoom / dt; f = clamp(1.7 - v * 0.55, 0.35, 1.7); drag.f = drag.f * 0.75 + f * 0.25; f = drag.f; }
        }
        drag.t = ev.timeStamp; it.pts.push([q[0], q[1], f]);
      }
      if (it.erase) endFast();
      redraw(); return;
    }
    case 'erase': eraseAt(p); return;
    case 'laser': laser.push({ x: p[0], y: p[1], t: performance.now() }); if (!laserRaf) laserRaf = requestAnimationFrame(laserLoop); return;
    case 'lasso': { const l = drag.pts[drag.pts.length - 1]; if (dist(l, p) * zoom > 3) { drag.pts.push(p); redraw(); } return; }
    case 'inst-move': { const o = inst[drag.which]; o.x = drag.o.x + p[0] - drag.p[0]; o.y = drag.o.y + p[1] - drag.p[1]; endFast(); redraw(); return; }
    case 'inst-rot': {
      const o = inst[drag.which], a = Math.atan2(p[1] - drag.c[1], p[0] - drag.c[0]);
      const rot = snapAngle(drag.r0 + a - drag.a0), delta = rot - drag.r0; o.rot = rot;
      if (drag.which === 'ruler') { const q = rotPt(drag.o0, drag.c, delta); o.x = q[0]; o.y = q[1]; }
      endFast(); redraw(); return;
    }
    case 'shape': {
      let b = snapPt(p); const a = drag.a;
      if (LINEY[it.shape]) {
        if (e.shiftKey) { const ang = Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) / (Math.PI / 12)) * (Math.PI / 12), L = dist(a, b); b = [a[0] + Math.cos(ang) * L, a[1] + Math.sin(ang) * L]; }
        const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.max(1, Math.abs(b[0] - a[0])), hh = Math.max(1, Math.abs(b[1] - a[1]));
        Object.assign(it, { x, y, w, h: hh, ln: [(a[0] - x) / w, (a[1] - y) / hh, (b[0] - x) / w, (b[1] - y) / hh] });
      } else {
        let dx = b[0] - a[0], dy = b[1] - a[1];
        if (e.shiftKey) { const s = Math.max(Math.abs(dx), Math.abs(dy)); dx = Math.sign(dx || 1) * s; dy = Math.sign(dy || 1) * s; }
        if (e.altKey) Object.assign(it, { x: a[0] - Math.abs(dx), y: a[1] - Math.abs(dy), w: Math.max(1, Math.abs(dx) * 2), h: Math.max(1, Math.abs(dy) * 2) });
        else Object.assign(it, { x: Math.min(a[0], a[0] + dx), y: Math.min(a[1], a[1] + dy), w: Math.max(1, Math.abs(dx)), h: Math.max(1, Math.abs(dy)) });
      }
      redraw(); return;
    }
    case 'move': {
      let dx = p[0] - drag.p[0], dy = p[1] - drag.p[1];
      if (!drag.c) { if (Math.hypot(dx, dy) * zoom < 3) return; commit(); drag.c = true; }
      if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
      drag.o.forEach(([i, x, y]) => { i.x = x + dx; i.y = y + dy; });
      redraw(); return;
    }
    case 'resize': {
      if (!drag.c) { commit(); drag.c = true; }
      const o = drag.o, c0 = [o.x + o.w / 2, o.y + o.h / 2], q = o.rot ? rotPt(p, c0, -o.rot) : p;
      const hx = drag.hx, hy = drag.hy, A0 = [o.x + (1 - hx) * o.w, o.y + (1 - hy) * o.h];
      let w = hx ? q[0] - A0[0] : A0[0] - q[0], hh = hy ? q[1] - A0[1] : A0[1] - q[1];
      const flowing = it.k === 'text' || it.k === 'table';
      const keep = (it.k === 'image' || it.k === 'stroke') !== e.shiftKey;
      if (keep && !flowing) { let s = Math.max(w / o.w, hh / o.h); s = Math.max(s, 6 / Math.min(o.w, o.h)); w = o.w * s; hh = o.h * s; }
      w = Math.max(6, w); hh = Math.max(6, hh);
      if (flowing) { it.w = Math.max(it.k === 'table' ? 40 * it.cols : 30, w); lay(it); hh = it.h; w = it.w; }
      const Aw = o.rot ? rotPt(A0, c0, o.rot) : A0, off = rotPt([(hx ? 1 : -1) * w / 2, (hy ? 1 : -1) * hh / 2], [0, 0], o.rot);
      it.w = w; it.h = hh; it.x = Aw[0] + off[0] - w / 2; it.y = Aw[1] + off[1] - hh / 2;
      redraw(); return;
    }
    case 'gscale': {
      if (!drag.c) { commit(); drag.c = true; }
      const b = drag.b, bw = Math.max(1, b.x1 - b.x0), bh = Math.max(1, b.y1 - b.y0);
      const s = Math.max(0.05, Math.max((p[0] - b.x0) / bw, (p[1] - b.y0) / bh));
      drag.o.forEach(o => {
        const i = o.i, cx = b.x0 + (o.c[0] - b.x0) * s, cy = b.y0 + (o.c[1] - b.y0) * s;
        i.w = o.w * s; i.h = o.h * s; if (o.size != null) i.size = Math.max(0.5, o.size * s);
        lay(i); i.x = cx - i.w / 2; i.y = cy - i.h / 2;
      });
      redraw(); return;
    }
    case 'rot': {
      if (!drag.c) { commit(); drag.c = true; }
      const c = center(it); let a = Math.atan2(p[1] - c[1], p[0] - c[0]) + Math.PI / 2;
      const step = Math.PI / 12, near = Math.round(a / (Math.PI / 2)) * (Math.PI / 2);
      if (e.shiftKey) a = Math.round(a / step) * step; else if (Math.abs(a - near) < 0.06) a = near;
      it.rot = ((a % TAU) + TAU) % TAU; if (Math.abs(it.rot - TAU) < 1e-6) it.rot = 0;
      redraw(); buildPropsSoon(); return;
    }
    case 'band': drag.b = p; redraw(); return;
    case 'snip': drag.b = p; endFast(); redraw(); return;
    case 'zb-move': ZB.x = clamp(drag.o.x + p[0] - drag.p[0], 0, P().w - ZB.w); ZB.y = clamp(drag.o.y + p[1] - drag.p[1], 0, P().h - ZB.h); endFast(); redraw(); return;
  }
}
cv.addEventListener('pointermove', onMove);
function endPointer(e) {
  if (e.pointerType === 'touch') { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; }
  if (!drag) return;
  const d = drag; drag = null;
  if (d.m === 'pan' || d.m === 'inst-move' || d.m === 'inst-rot' || d.m === 'zb-move') { updCursor(); return; }
  if (d.m === 'draw') {
    const it = d.it, items = P().items;
    if (st.smart && !it.erase && !it.hl && !d.ruler) { const sh = recognize(it); if (sh) items[items.indexOf(it)] = sh; }
    if (it.live) finalizeStroke(it);
    if (d.inZoom && it.x + it.w > ZB.x + ZB.w * 0.78) zbStep(ZB.w * 0.55); // writing reached the right side: slide along
    endFast(); redraw(); dirty(); return;
  }
  if (d.m === 'shape') {
    const it = d.it; endFast();
    const tiny = LINEY[it.shape] ? Math.hypot(it.w, it.h) < 4 : (it.w < 4 && it.h < 4);
    if (tiny) { const p = P(); p.items = p.undo.pop() || p.items; }
    redraw(); dirty(); return;
  }
  if (d.m === 'erase' || d.m === 'move' || d.m === 'resize' || d.m === 'rot' || d.m === 'gscale') { if (d.c) dirty(); buildProps(); redraw(); return; }
  if (d.m === 'snip') {
    redraw();
    const x0 = Math.min(d.a[0], d.b[0]), y0 = Math.min(d.a[1], d.b[1]), w = Math.abs(d.b[0] - d.a[0]), hh = Math.abs(d.b[1] - d.a[1]);
    if (w * zoom < 8 || hh * zoom < 8) { toast(t('Drag a box around the part you want to capture.')); return; }
    openSnip(renderPage(P(), 2, { x: x0, y: y0, w, h: hh }), t('Screenshot of part of the page'));
    return;
  }
  if (d.m === 'band') {
    const x0 = Math.min(d.a[0], d.b[0]), x1 = Math.max(d.a[0], d.b[0]), y0 = Math.min(d.a[1], d.b[1]), y1 = Math.max(d.a[1], d.b[1]);
    if ((x1 - x0) * zoom > 3 || (y1 - y0) * zoom > 3) {
      const got = P().items.filter(it => { if (it.lock || (it.k === 'stroke' && it.erase)) return false; const b = aabb(it); return b.x1 >= x0 && b.x0 <= x1 && b.y1 >= y0 && b.y0 <= y1; });
      const ex = expand(got); sel = d.base.concat(ex.filter(i => !d.base.includes(i)));
    }
    buildProps(); redraw(); return;
  }
  if (d.m === 'lasso') {
    const poly = d.pts;
    if (poly.length > 2) {
      const got = P().items.filter(it => {
        if (it.lock || (it.k === 'stroke' && it.erase)) return false;
        const c = center(it), rot = q => it.rot ? rotPt(q, c, it.rot) : q;
        if (it.k === 'stroke') { const pts = spts(it); let n = 0; for (const q of pts) if (inPoly(rot(q), poly)) n++; return n >= pts.length * 0.5; }
        if (it.k === 'shape' && LINEY[it.shape]) { const [a, b] = lineEnds(it); return inPoly(rot(a), poly) && inPoly(rot(b), poly); }
        return inPoly(c, poly);
      });
      sel = expand(got);
    }
    buildProps(); redraw();
  }
}
cv.addEventListener('pointerup', endPointer);
cv.addEventListener('pointercancel', endPointer);
cv.addEventListener('dblclick', e => {
  const p = pos(e), it = hitTest(p); if (!it) return;
  if (it.k === 'text') openText({ item: it });
  else if (it.k === 'table') { const c = cellAt(it, p); if (c) openCell(it, c[0], c[1]); }
  else if (it.k === 'image' && it.kind === 'math') openMath(it);
  else if (it.k === 'image' && it.kind === 'graph') openGraph(it);
  else if (it.k === 'image' && !it.lock) openCrop(it);
});
desk.addEventListener('wheel', e => {
  if (e.ctrlKey || e.metaKey) { e.preventDefault(); setZoom(zoom * Math.exp(-e.deltaY * 0.0022), e.clientX, e.clientY); }
}, { passive: false });
desk.addEventListener('scroll', () => { endFast(); updateView(); redraw(); }, { passive: true });
desk.addEventListener('pointerdown', e => {
  if (e.target !== desk && e.target !== $('wrap') && e.target !== sheet) return;
  if (ed) finishEdit();
  if (sel.length && (tool === 'select' || tool === 'lasso')) { sel = []; buildProps(); redraw(); }
});

function eraseAt(p) {
  const r = sizes.erase / 2, hits = [];
  for (const it of P().items) {
    if (it.lock || (it.k !== 'stroke' && it.k !== 'shape') || it.erase) continue;
    if (hitItem(it, p, r, true)) hits.push(it);
  }
  if (!hits.length) return;
  if (!drag.c) { commit(); drag.c = true; }
  P().items = P().items.filter(i => !hits.includes(i)); endFast(); redraw();
}
