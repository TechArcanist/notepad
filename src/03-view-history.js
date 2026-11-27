/* ================= ruler and protractor ================= */
function rulerFrame(R) { const d = [Math.cos(R.rot), Math.sin(R.rot)]; return { o: [R.x, R.y], d, n: [-d[1], d[0]] }; }
function rulerLocal(R, p) { const f = rulerFrame(R), q = [p[0] - f.o[0], p[1] - f.o[1]]; return [q[0] * f.d[0] + q[1] * f.d[1], q[0] * f.n[0] + q[1] * f.n[1]]; }
function rulerKnob(R) { const f = rulerFrame(R), u = R.len - 26, v = R.w / 2; return [f.o[0] + f.d[0] * u + f.n[0] * v, f.o[1] + f.d[1] * u + f.n[1] * v]; }
function protKnob(Pr) { return [Pr.x + Math.cos(Pr.rot) * (Pr.r + 20), Pr.y + Math.sin(Pr.rot) * (Pr.r + 20)]; }
function instHit(p) {
  const kr = Math.max(13, 16 / zoom);
  const R = inst.ruler, Pr = inst.prot;
  if (Pr) {
    if (dist(p, protKnob(Pr)) < kr) return { which: 'prot', part: 'rot' };
    const q = rotPt(p, [Pr.x, Pr.y], -Pr.rot);
    if (dist(q, [Pr.x, Pr.y]) <= Pr.r && q[1] <= Pr.y + 4) return { which: 'prot', part: 'body' };
  }
  if (R) {
    if (dist(p, rulerKnob(R)) < kr) return { which: 'ruler', part: 'rot' };
    const [u, v] = rulerLocal(R, p);
    if (u >= 0 && u <= R.len && v >= 0 && v <= R.w) return { which: 'ruler', part: 'body' };
  }
  return null;
}
function rulerSnap(p) {
  const R = inst.ruler; if (!R) return false;
  const [u, v] = rulerLocal(R, p);
  return v >= -Math.max(22, 26 / zoom) && v <= 1 && u >= -10 && u <= R.len + 10;
}
function projectRuler(p, size) {
  const R = inst.ruler, f = rulerFrame(R), u = clamp(rulerLocal(R, p)[0], 0, R.len), off = size / 2 + 0.5;
  return [f.o[0] + f.d[0] * u - f.n[0] * off, f.o[1] + f.d[1] * u - f.n[1] * off, p[2]];
}
function degLabel(rot) { let d = Math.round(rot * 180 / Math.PI) % 360; if (d < 0) d += 360; return d + '°'; }
function drawInstruments(g, k) {
  const R = inst.ruler, Pr = inst.prot;
  g.save(); g.shadowColor = 'transparent';
  if (R) {
    g.save(); g.translate(R.x, R.y); g.rotate(R.rot);
    g.fillStyle = 'rgba(232,240,255,.82)'; g.strokeStyle = '#5b7bd6'; g.lineWidth = 1.2 * k;
    g.fillRect(0, 0, R.len, R.w); g.strokeRect(0, 0, R.len, R.w);
    g.strokeStyle = '#1f2a44'; g.fillStyle = '#1f2a44'; g.lineWidth = Math.max(0.6, 1 * k); g.beginPath();
    for (let i = 0; i * MM <= R.len; i++) { const x = i * MM, L = i % 10 === 0 ? 15 : i % 5 === 0 ? 10 : 6; g.moveTo(x, 0); g.lineTo(x, L); }
    g.stroke(); g.font = '600 10px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
    for (let cm = 0; cm * 10 * MM <= R.len; cm++) g.fillText(String(cm), cm * 10 * MM, 17);
    g.font = '700 13px system-ui,sans-serif'; g.fillStyle = '#2f5bea'; g.fillText(degLabel(R.rot), R.len / 2, R.w - 22);
    g.fillStyle = '#fff'; g.strokeStyle = '#2f5bea'; g.lineWidth = 1.5 * k; g.beginPath(); g.arc(R.len - 26, R.w / 2, 10, 0, TAU); g.fill(); g.stroke();
    g.beginPath(); g.arc(R.len - 26, R.w / 2, 5, -2.4, 1.6); g.stroke();
    g.restore();
  }
  if (Pr) {
    g.save(); g.translate(Pr.x, Pr.y); g.rotate(Pr.rot);
    g.fillStyle = 'rgba(232,240,255,.78)'; g.strokeStyle = '#5b7bd6'; g.lineWidth = 1.2 * k;
    g.beginPath(); g.arc(0, 0, Pr.r, Math.PI, TAU); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = '#1f2a44'; g.lineWidth = Math.max(0.6, 1 * k); g.beginPath();
    for (let d = 0; d <= 180; d++) {
      const a = -d * Math.PI / 180, L = d % 10 === 0 ? 16 : d % 5 === 0 ? 10 : 5, c = Math.cos(a), s = Math.sin(a);
      g.moveTo(c * Pr.r, s * Pr.r); g.lineTo(c * (Pr.r - L), s * (Pr.r - L));
    }
    g.moveTo(-Pr.r, 0); g.lineTo(Pr.r, 0); g.moveTo(0, 0); g.lineTo(0, -12); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let d = 0; d <= 180; d += 10) {
      const a = -d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      g.save(); g.translate(c * (Pr.r - 26), s * (Pr.r - 26)); g.rotate(a + Math.PI / 2); g.font = '600 10px system-ui,sans-serif'; g.fillStyle = '#1f2a44'; g.fillText(String(d), 0, 0); g.restore();
      g.save(); g.translate(c * (Pr.r - 40), s * (Pr.r - 40)); g.rotate(a + Math.PI / 2); g.font = '9px system-ui,sans-serif'; g.fillStyle = '#7a869c'; g.fillText(String(180 - d), 0, 0); g.restore();
    }
    g.fillStyle = '#2f5bea'; g.beginPath(); g.arc(0, 0, 3, 0, TAU); g.fill();
    g.font = '700 12px system-ui,sans-serif'; g.fillText(degLabel(Pr.rot), 0, -Pr.r * 0.42);
    g.fillStyle = '#fff'; g.strokeStyle = '#2f5bea'; g.lineWidth = 1.5 * k; g.beginPath(); g.arc(Pr.r + 20, 0, 10, 0, TAU); g.fill(); g.stroke();
    g.beginPath(); g.arc(Pr.r + 20, 0, 5, -2.4, 1.6); g.stroke();
    g.restore();
  }
  g.restore();
}
function toggleInst(which) {
  if (inst[which]) inst[which] = null;
  else {
    const c = viewCenter();
    inst[which] = which === 'ruler' ? { x: c[0] - 280, y: c[1] - 30, len: 560, w: 64, rot: 0 } : { x: c[0], y: c[1] + 90, r: 170, rot: 0 };
  }
  $(which === 'ruler' ? 'bRuler' : 'bProt').setAttribute('aria-pressed', !!inst[which]);
  if (inst[which] && which === 'ruler') toast('Draw along the ruler\'s top edge for a straight line. Drag it to move; use the round knob to turn it.');
  endFast(); redraw();
}
function snapAngle(rot) {
  let d = rot * 180 / Math.PI; const r15 = Math.round(d / 15) * 15;
  d = Math.abs(d - r15) < 1.5 ? r15 : Math.round(d);
  return d * Math.PI / 180;
}

/* ================= layout, scrolling and zoom ================= */
function setup() {
  const pg = P(); if (!pg) return; endFast();
  if (fit) {
    if (pg.inf) zoom = clamp((desk.clientWidth - 40) / 1100, 0.3, 1);
    else {
      zoom = clamp((desk.clientWidth - (innerWidth < 760 ? 18 : 42)) / pg.w, 0.1, present ? 4 : 2);
      if (present) zoom = Math.min(zoom, (desk.clientHeight - 30) / pg.h);
    }
  }
  dpr = window.devicePixelRatio || 1;
  sheet.style.width = pg.w * zoom + 'px'; sheet.style.height = pg.h * zoom + 'px';
  sheet.style.background = (PCOLORS[pg.pcolor] || PCOLORS.white)[1];
  $('zlabel').textContent = Math.round(zoom * 100) + '%';
  updateView(); styleEditor(); updCursor(); draw();
}
function setZoom(z, cx, cy) {
  const r = sheet.getBoundingClientRect(), d = desk.getBoundingClientRect();
  if (cx == null) { cx = d.left + desk.clientWidth / 2; cy = d.top + desk.clientHeight / 2; }
  const wx = (cx - r.left) / zoom, wy = (cy - r.top) / zoom;
  fit = false; zoom = clamp(z, 0.1, 6); setup();
  const r2 = sheet.getBoundingClientRect();
  desk.scrollLeft += (r2.left + wx * zoom) - cx; desk.scrollTop += (r2.top + wy * zoom) - cy;
  updateView(); draw();
}
function fitZoom() { fit = true; setup(); if (P().inf) focusContent(); }
let zoomInput = false; // true while handling input from the zoom writing box
function pos(e) {
  if (zoomInput) { const r = $('zcv').getBoundingClientRect(); return [ZB.x + (e.clientX - r.left) / ZB.s, ZB.y + (e.clientY - r.top) / ZB.s]; }
  const r = sheet.getBoundingClientRect(); return [(e.clientX - r.left) / zoom, (e.clientY - r.top) / zoom];
}
function viewCenter() { return [view.x + view.w / 2, view.y + view.h / 2]; }
function placeBox(w, h, at) {
  const pg = P(), c = at || viewCenter();
  let x = clamp(c[0] - w / 2, 0, Math.max(0, pg.w - w)), y = clamp(c[1] - h / 2, 0, Math.max(0, pg.h - h));
  for (let n = 0; n < 12 && pg.items.some(i => Math.abs(i.x - x) < 6 && Math.abs(i.y - y) < 6); n++) {
    x = clamp(x + 24, 0, Math.max(0, pg.w - w)); y = clamp(y + 24, 0, Math.max(0, pg.h - h));
  }
  return { x, y };
}
function scrollToWorld(x, y) { desk.scrollLeft = sheet.offsetLeft + x * zoom - desk.clientWidth / 2; desk.scrollTop = sheet.offsetTop + y * zoom - desk.clientHeight / 3; updateView(); redraw(); }
function focusContent() {
  const pg = P(); if (!pg.inf) return;
  if (!pg.items.length) scrollToWorld(pg.w / 2, pg.h / 3);
  else { const b = groupBox(pg.items); scrollToWorld((b.x0 + Math.min(b.x1, b.x0 + 900)) / 2, b.y0 + 200); }
}
/* infinite whiteboard: grow (and shift content) whenever work gets near an edge */
function growInf() {
  const pg = P(); if (!pg || !pg.inf || drag || ed || !pg.items.length) return;
  const M = 700, CH = 800, b = groupBox(pg.items);
  const dx = b.x0 < M ? Math.ceil((M - b.x0) / CH) * CH : 0, dy = b.y0 < M ? Math.ceil((M - b.y0) / CH) * CH : 0;
  const w = Math.max(pg.w + dx, Math.ceil((b.x1 + dx + M) / CH) * CH), hh = Math.max(pg.h + dy, Math.ceil((b.y1 + dy + M) / CH) * CH);
  if (!dx && !dy && w === pg.w && hh === pg.h) return;
  if (dx || dy) { const sh = i => { i.x += dx; i.y += dy; }; pg.items.forEach(sh); pg.undo.forEach(s => s.forEach(sh)); pg.redo.forEach(s => s.forEach(sh)); }
  const sl = desk.scrollLeft, stp = desk.scrollTop;
  pg.w = w; pg.h = hh; setup();
  desk.scrollLeft = sl + dx * zoom; desk.scrollTop = stp + dy * zoom; updateView(); draw();
}

/* ================= history and saving ================= */
function snapItem(i) { const c = Object.assign({}, i); if (i.k === 'table') { c.cells = i.cells.map(r => r.slice()); c.cw = i.cw.slice(); } return c; }
function snap() { return P().items.map(snapItem); }
function pushUndo(s) { const p = P(); p.undo.push(s); if (p.undo.length > 150) p.undo.shift(); p.redo = []; dirty(); }
function commit() { pushUndo(snap()); }
function undo() { finishEdit(); const p = P(); if (!p.undo.length) return; p.redo.push(snap()); p.items = p.undo.pop(); sel = []; buildProps(); endFast(); redraw(); dirty(); }
function redo() { finishEdit(); const p = P(); if (!p.redo.length) return; p.undo.push(snap()); p.items = p.redo.pop(); sel = []; buildProps(); endFast(); redraw(); dirty(); }
function serItem(i) { const o = {}; for (const k in i) if (!RUNTIME[k]) o[k] = i[k]; return o; }
function serPage(p) {
  const o = { id: p.id, w: p.w, h: p.h, paper: p.paper, pcolor: p.pcolor, items: p.items.map(serItem) };
  if (p.inf) o.inf = true; if (p.pt) o.pt = p.pt; if (p.ptext) o.ptext = p.ptext;
  if (p.title) o.title = p.title; if (p.mark) o.mark = true; if (p.htext) o.htext = p.htext; if (p.tags && p.tags.length) o.tags = p.tags;
  return o;
}
let saveT = 0, saving = false, unsaved = false;
function dirty() { unsaved = true; $('saved').textContent = viewOnly ? 'View only' : 'Saving…'; clearTimeout(saveT); saveT = setTimeout(saveNow, 700); thumbSoon(); lvChanged(); }
async function saveNow() {
  clearTimeout(saveT); if (!book) return;
  if (viewOnly) { $('saved').textContent = 'View only'; return; }
  growInf();
  if (unsaved || !book.updated) { book.updated = Date.now(); unsaved = false; }
  book.pages = pages.map(serPage); book.name = $('bookname').value.trim() || 'Untitled notebook';
  if (!DB.db) { $('saved').textContent = 'Not saved'; return; }
  if (saving) { saveT = setTimeout(saveNow, 300); return; }
  saving = true;
  try {
    const rec = keys[book.id] ? await sealBook(book, keys[book.id]) : book;
    await DB.put(rec); $('saved').textContent = keys[book.id] ? 'Saved 🔒' : 'Saved'; lsSet('np-last', book.id); ghSoon();
  }
  catch (e) { $('saved').textContent = 'Not saved'; toast('Could not save: ' + (e && e.name === 'QuotaExceededError' ? 'this browser is out of space. Download a notebook file to keep your work.' : (e && e.message || 'unknown error'))); }
  saving = false;
}
function loadBook(b) {
  finishEdit(); stopRec(); stopPlay();
  if (LV.peer && !LV.loading) lvStop();
  delete b.lock; unsaved = false;
  book = b; cur = 0; sel = []; drag = null; endFast();
  book.audio = book.audio || []; book.tags = book.tags || []; book.folder = book.folder || '';
  pages = (b.pages && b.pages.length ? b.pages : [serPage(newPage())]).map(p => Object.assign({}, p, { items: cleanItems(p.items), undo: [], redo: [] }));
  $('bookname').value = b.name || 'My notes';
  document.title = (b.name || 'Notes') + ' · NotePad Studio';
  fit = true; buildProps(); setup(); buildPages(); desk.scrollTop = 0; desk.scrollLeft = 0; focusContent();
  if (!$('abar').hidden) refreshAudio();
  lsSet('np-last', b.id);
}

/* Notebooks can come from other people (share links, live sessions, files, GitHub).
   Only keep pictures that are embedded in the notebook itself, so opening one never contacts
   another server, and only keep safe link types. */
function cleanItems(list) {
  return (Array.isArray(list) ? list : []).map(i => (i && typeof i === 'object') ? Object.assign({}, i) : null).filter(it => {
    if (!it || typeof it.k !== 'string') return false;
    if (it.k === 'image' && !(typeof it.src === 'string' && /^data:image\//i.test(it.src))) return false;
    if (it.link && !(typeof it.link === 'string' && /^(https?:|mailto:|page:)/i.test(it.link))) delete it.link;
    return true;
  });
}
