/* ================= pen presets ================= */
const DEF_PRESETS = [{ tool: 'pen', color: '#111827', size: 2, alpha: 100 }, { tool: 'pen', color: '#1d4ed8', size: 3, alpha: 100 }, { tool: 'pen', color: '#dc2626', size: 3, alpha: 100 },
  { tool: 'brush', color: '#15803d', size: 5, alpha: 100 }, { tool: 'hl', color: '#facc15', size: 20, alpha: 100 }, { tool: 'hl', color: '#22c55e', size: 20, alpha: 100 }];
let presets = null;
try { presets = JSON.parse(lsGet('np-presets')); } catch (_) { presets = null; }
if (!Array.isArray(presets)) presets = DEF_PRESETS.map(p => Object.assign({}, p));
const TNAME = { pen: 'Pen', brush: 'Fountain pen', hl: 'Highlighter', shape: 'Shapes' };
function markSwatches() { [...$('colors').children].forEach(x => { const ink = INK.find(i => i[1] === x.title); x.setAttribute('aria-pressed', !!ink && ink[0] === st.color); }); }
function buildPresets() {
  const box = $('presets'); box.innerHTML = '';
  presets.forEach((p, i) => {
    const r = clamp(p.size / (p.tool === 'hl' ? 3 : 1), 2, 9);
    const svg = p.tool === 'hl' ? '<svg width="20" height="20" viewBox="0 0 20 20"><rect x="2" y="7" width="16" height="6" rx="2" fill="' + p.color + '" opacity=".65"/></svg>'
      : '<svg width="20" height="20" viewBox="0 0 20 20"><circle cx="10" cy="10" r="' + r + '" fill="' + p.color + '" stroke="#0003"/>' + (p.tool === 'brush' ? '<path d="M14 15l3 3" stroke="#555" stroke-width="1.5"/>' : '') + '</svg>';
    const b = h('button', { class: 'pre', type: 'button', title: TNAME[p.tool] + ' · size ' + p.size + ' (right-click to remove)', 'aria-label': TNAME[p.tool] + ' preset, size ' + p.size, html: svg });
    b.onclick = () => usePreset(p);
    b.oncontextmenu = e => { e.preventDefault(); if (confirm('Remove this pen preset?')) { presets.splice(i, 1); savePresets(); } };
    box.append(b);
  });
  box.append(h('button', { class: 'pre add', type: 'button', title: 'Save the current pen as a preset', 'aria-label': 'Save current pen as a preset', text: '+', onclick: addPreset }));
}
function savePresets() { lsSet('np-presets', JSON.stringify(presets)); buildPresets(); }
function usePreset(p) { st.color = p.color; $('ccolor').value = p.color; st.alpha = p.alpha || 100; $('alpha').value = st.alpha; sizes[SIZEKEY[p.tool]] = p.size; markSwatches(); setTool(p.tool); }
function addPreset() {
  const t = SIZEKEY[tool] && tool !== 'erase' ? tool : 'pen';
  presets.push({ tool: t, color: st.color, size: sizes[SIZEKEY[t]], alpha: st.alpha }); if (presets.length > 12) presets.shift();
  savePresets(); toast('Saved as a preset. Right-click a preset to remove it.');
}

/* ================= links ================= */
function autoLink(it) { if (it.k !== 'text') return null; const m = String(it.text || '').trim().match(/^(https?:\/\/\S+)$/i); return m ? m[1] : null; }
function linkHit(p) { const items = P().items; for (let i = items.length - 1; i >= 0; i--) { const it = items[i]; if ((it.link || autoLink(it)) && hitItem(it, p, 5 / zoom)) return it; } return null; }
function followLink(it) {
  const l = it.link || autoLink(it); if (!l) return false;
  if (l.startsWith('page:')) { const i = pages.findIndex(p => p.id === l.slice(5)); if (i >= 0) goto(i); else toast('That page no longer exists.'); return true; }
  if (/^(https?:|mailto:)/i.test(l)) { window.open(l, '_blank', 'noopener'); return true; }
  return false;
}

/* ================= password-protected notebooks (AES-GCM, key from PBKDF2) ================= */
const keys = {};
function b64e(buf) { let s = ''; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); }
function b64d(s) { const bin = atob(s), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; }
async function deriveKey(pw, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const audioData = new Map();
async function audioToData(list) { return Promise.all(list.map(async a => { let d = audioData.get(a.id); if (!d) { d = await blobToDataURL(a.blob); audioData.set(a.id, d); } return { id: a.id, name: a.name, mime: a.mime, dur: a.dur, data: d, text: a.text, chunks: a.chunks }; })); }
async function audioFromData(list) { const out = []; for (const a of list) { try { out.push({ id: a.id, name: a.name, mime: a.mime, dur: a.dur, text: typeof a.text === 'string' ? a.text : undefined, chunks: Array.isArray(a.chunks) ? a.chunks : undefined, blob: await (await fetch(a.data)).blob() }); audioData.set(a.id, a.data); } catch (_) { /* skip */ } } return out; }
async function sealBook(b, k) {
  const payload = JSON.stringify({ pages: b.pages, audio: await audioToData(b.audio || []) });
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k.key, new TextEncoder().encode(payload));
  return { id: b.id, name: b.name, folder: b.folder, tags: b.tags, created: b.created, updated: b.updated, gh: b.gh, pages: [], audio: [], lock: { v: 1, salt: b64e(k.salt), iv: b64e(iv), data: b64e(ct) } };
}
async function unsealWith(rec, k) {
  let pt;
  try { pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(rec.lock.iv) }, k.key, b64d(rec.lock.data)); } catch (_) { throw new Error('Wrong password'); }
  const p = JSON.parse(new TextDecoder().decode(pt)), audio = await audioFromData(p.audio || []);
  keys[rec.id] = k;
  const out = Object.assign({}, rec, { pages: p.pages, audio }); delete out.lock; return out;
}
async function unsealBook(rec, pw) { const salt = b64d(rec.lock.salt); return unsealWith(rec, { key: await deriveKey(pw, salt), salt }); }
function askPassword(o) {
  return new Promise(res => {
    const d = $('dPass');
    $('pwT').textContent = o.title; $('pwM').textContent = o.msg || ''; $('pw1').value = ''; $('pw2').value = '';
    $('pw2').hidden = !o.confirm; $('pwE').textContent = o.err || ''; $('pwOk').textContent = o.ok || 'OK';
    $('pw1').autocomplete = o.confirm ? 'new-password' : 'current-password';
    const done = () => { d.removeEventListener('close', done); res(d.returnValue === 'ok' ? $('pw1').value : null); $('pw1').value = ''; $('pw2').value = ''; };
    d.addEventListener('close', done); d.returnValue = ''; d.showModal(); $('pw1').focus();
  });
}
async function openRecord(rec) {
  if (!rec.lock) { loadBook(rec); return true; }
  let err = '';
  for (;;) {
    const pw = await askPassword({ title: '🔒 “' + (rec.name || 'Notebook') + '” is locked', msg: 'Enter its password to open it.', err, ok: 'Unlock' });
    if (pw == null) return false;
    try { toast('Unlocking…'); loadBook(await unsealBook(rec, pw)); $('toast').hidden = true; return true; }
    catch (_) { err = 'Wrong password. Try again.'; }
  }
}
async function setPassword() {
  const had = !!keys[book.id];
  const pw = await askPassword({ title: had ? 'Change password' : 'Protect this notebook with a password', confirm: true, ok: had ? 'Change password' : 'Lock notebook',
    msg: 'Pages, pictures and recordings are encrypted in this browser, in downloaded notebook files and in your GitHub copy. If you forget the password the notebook cannot be recovered, and nobody can reset it.' });
  if (!pw) return;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  keys[book.id] = { key: await deriveKey(pw, salt), salt }; unsaved = true; await saveNow();
  toast('🔒 Notebook protected. You will need the password to open it again.'); if ($('dBooks').open) listBooks();
}
async function removePassword() {
  if (!confirm('Remove the password? The notebook will be stored without encryption.')) return;
  delete keys[book.id]; unsaved = true; await saveNow(); toast('Password removed'); if ($('dBooks').open) listBooks();
}
async function lockNow() {
  const id = book.id; await saveNow(); delete keys[id]; await openNewest(id);
  toast('Locked. Open it again from Notebooks with its password.'); if ($('dBooks').open) listBooks();
}

/* ================= handwriting to text ================= */
let ocrWorker = null, ocrCtx = null;
async function getOcr() {
  if (ocrWorker) return ocrWorker;
  toast('Loading the handwriting reader. The first time takes a moment (about 10 MB)…', null, null, 60000);
  await loadScript(CDN.tesseract);
  ocrWorker = await window.Tesseract.createWorker('eng');
  return ocrWorker;
}
function inkCanvas(list) {
  const b = groupBox(list), pad = 16, w = b.x1 - b.x0 + pad * 2, hh = b.y1 - b.y0 + pad * 2, s = Math.min(2.5, 2400 / Math.max(w, 1), 2400 / Math.max(hh, 1));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(hh * s));
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.setTransform(s, 0, 0, s, (pad - b.x0) * s, (pad - b.y0) * s);
  list.forEach(it => drawItem(g, Object.assign({}, it, { color: '#000', alpha: 100 })));
  return c;
}
async function recognizeInk(list) {
  const strokes = list.filter(i => i.k === 'stroke' && !i.erase && !i.hl);
  if (!strokes.length) throw new Error('Select some handwriting first.');
  if ('createHandwritingRecognizer' in navigator && window.HandwritingStroke) {
    try { // built-in recognizer (some Chromebooks and Android): the best quality
      const r = await navigator.createHandwritingRecognizer({ languages: ['en'] }), d = r.startDrawing({ recognitionType: 'text' }); let t = 0;
      strokes.forEach(it => { const s = new window.HandwritingStroke(), c = center(it); spts(it).forEach(q => { const w = it.rot ? rotPt(q, c, it.rot) : q; s.addPoint({ x: w[0], y: w[1], t: t += 8 }); }); d.addStroke(s); });
      const pr = await d.getPrediction(); if (r.finish) r.finish();
      if (pr && pr[0] && pr[0].text) return pr[0].text;
    } catch (_) { /* fall back to OCR */ }
  }
  const w = await getOcr(), res = await w.recognize(inkCanvas(strokes));
  return ((res && res.data && res.data.text) || '').trim();
}
async function convertInk() {
  const list = sel.slice();
  try {
    toast('Reading handwriting…', null, null, 60000);
    const text = await recognizeInk(list); $('toast').hidden = true;
    if (!text) { toast('No words could be read. Try writing a little larger and neater.'); return; }
    ocrCtx = { list }; $('ocrT').value = text; $('ocrReplace').hidden = false; $('dOcr').returnValue = ''; $('dOcr').showModal(); $('ocrT').focus();
  } catch (e) { toast(e.message || 'Could not read the handwriting.'); }
}
$('dOcr').addEventListener('close', () => {
  const o = ocrCtx, v = $('dOcr').returnValue; ocrCtx = null;
  if (!o || (v !== 'add' && v !== 'replace')) return;
  const text = $('ocrT').value.trim(); if (!text) return;
  const strokes = o.list.filter(i => i.k === 'stroke'), b = groupBox(o.picture ? o.list : strokes), lines = text.split('\n').length;
  const it = { k: 'text', text, font: st.tfont, size: o.picture ? 18 : clamp(Math.round((b.y1 - b.y0) / lines / 1.45), 14, 48), color: (strokes[0] && strokes[0].color) || st.color, bold: false, italic: false, align: 'left', bg: 'none', rot: 0, x: b.x0, y: v === 'replace' ? b.y0 : b.y1 + 8, w: 400 };
  fitTextWidth(it, Math.max(b.x1 - b.x0 + 60, 220));
  commit(); if (v === 'replace') P().items = P().items.filter(i => !strokes.includes(i));
  P().items.push(it); setTool('select'); sel = [it]; buildProps(); endFast(); redraw();
});
async function indexHandwriting() {
  finishEdit(); const b = $('sidx'); b.disabled = true; let n = 0;
  try {
    let pics = 0;
    for (let i = 0; i < pages.length; i++) {
      const pg = pages[i], strokes = pg.items.filter(it => it.k === 'stroke' && !it.erase && !it.hl);
      $('sidxMsg').textContent = 'Reading page ' + (i + 1) + ' of ' + pages.length + '…';
      if (strokes.length) {
        const w = await getOcr(); $('toast').hidden = true;
        const res = await w.recognize(inkCanvas(strokes));
        pg.htext = ((res && res.data && res.data.text) || '').replace(/\s+/g, ' ').trim(); n++;
      } else delete pg.htext;
      for (const it of pg.items) { // printed text inside photos and screenshots (not PDF pages: their text is already known)
        if (it.k !== 'image' || it.ocr || ['math', 'graph', 'sticker', 'pdf'].includes(it.kind)) continue;
        const src = processed(it); if (!src) continue;
        const w = await getOcr(); $('toast').hidden = true;
        const c = document.createElement('canvas'), s = Math.min(1, 2400 / Math.max(src.width, src.height)); c.width = Math.round(src.width * s); c.height = Math.round(src.height * s);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height);
        const res = await w.recognize(c); it.ocr = ((res && res.data && res.data.text) || '').replace(/\s+/g, ' ').trim(); pics++;
      }
    }
    unsaved = true; dirty();
    $('sidxMsg').textContent = (n || pics) ? 'Done: ' + n + ' page' + (n === 1 ? '' : 's') + ' of handwriting and ' + pics + ' picture' + (pics === 1 ? '' : 's') + ' can now be searched. Run this again after adding more.' : 'This notebook has no handwriting or pictures yet.';
    runSearch();
  } catch (e) { $('sidxMsg').textContent = 'Could not read handwriting: ' + (e.message || e); }
  b.disabled = false;
}
