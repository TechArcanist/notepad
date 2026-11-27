/* ================= zoom writing box ================= */
const ZB = { on: false, x: 0, y: 0, w: 320, h: 100, s: 2, left: 0 };
const zLayer = document.createElement('canvas');
function zoomLayout() {
  const c = $('zcv'), box = $('zoombox'), W = Math.max(200, box.clientWidth), H = Math.round(clamp(innerHeight * 0.26, 130, 240));
  c.style.width = W + 'px'; c.style.height = H + 'px'; c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
  ZB.w = clamp(ZB.w, 60, P().w); ZB.h = ZB.w * H / W; ZB.s = W / ZB.w;
  ZB.x = clamp(ZB.x, 0, Math.max(0, P().w - ZB.w)); ZB.y = clamp(ZB.y, 0, Math.max(0, P().h - ZB.h));
}
function zoomToggle(force) {
  ZB.on = force != null ? force : !ZB.on; $('zoombox').hidden = !ZB.on; $('t-zoombox').classList.toggle('on', ZB.on);
  if (ZB.on) {
    finishEdit();
    ZB.x = view.x + Math.min(40, view.w * 0.05); ZB.y = view.y + Math.min(80, view.h * 0.15); ZB.left = ZB.x;
    zoomLayout();
    if (!['pen', 'brush', 'hl', 'erase'].includes(tool)) setTool('pen');
  }
  endFast(); redraw();
}
function drawZoom() {
  if (!ZB.on || !P()) return;
  const c = $('zcv'), g = c.getContext('2d'), k = ZB.s * dpr;
  paintPage(g, P(), k, { view: { x: ZB.x, y: ZB.y, w: ZB.w, h: ZB.h }, layer: zLayer, screen: true });
  g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = 'rgba(47,91,234,.35)'; g.lineWidth = 1; g.setLineDash([6, 6]);
  g.beginPath(); g.moveTo(0, c.height * 0.72); g.lineTo(c.width, c.height * 0.72); g.stroke(); g.setLineDash([]); // writing guide line
}
function zbStep(dx) {
  ZB.x += dx;
  if (ZB.x + ZB.w > P().w - 4) { ZB.x = ZB.left; ZB.y = Math.min(P().h - ZB.h, ZB.y + ZB.h * 0.8); }
  ZB.x = clamp(ZB.x, 0, Math.max(0, P().w - ZB.w)); endFast(); redraw();
}
function wireZoom() {
  const z = $('zcv');
  const wrap = fn => e => { zoomInput = true; try { fn(e); } finally { zoomInput = false; } };
  z.addEventListener('pointerdown', wrap(onDown)); z.addEventListener('pointermove', wrap(onMove));
  z.addEventListener('pointerup', wrap(endPointer)); z.addEventListener('pointercancel', wrap(endPointer));
  $('zbLeft').onclick = () => zbStep(-ZB.w * 0.5); $('zbRight').onclick = () => zbStep(ZB.w * 0.5);
  $('zbUp').onclick = () => { ZB.y = Math.max(0, ZB.y - ZB.h * 0.8); endFast(); redraw(); };
  $('zbDown').onclick = () => { ZB.y = Math.min(P().h - ZB.h, ZB.y + ZB.h * 0.8); endFast(); redraw(); };
  $('zbNew').onclick = () => { ZB.x = ZB.left; ZB.y = Math.min(P().h - ZB.h, ZB.y + ZB.h * 0.8); endFast(); redraw(); };
  $('zbIn').onclick = () => { const c = [ZB.x + ZB.w / 2, ZB.y + ZB.h / 2]; ZB.w /= 1.25; zoomLayout(); ZB.x = c[0] - ZB.w / 2; ZB.y = c[1] - ZB.h / 2; zoomLayout(); endFast(); redraw(); };
  $('zbOut').onclick = () => { const c = [ZB.x + ZB.w / 2, ZB.y + ZB.h / 2]; ZB.w *= 1.25; zoomLayout(); ZB.x = c[0] - ZB.w / 2; ZB.y = c[1] - ZB.h / 2; zoomLayout(); endFast(); redraw(); };
  $('zbClose').onclick = () => zoomToggle(false);
  window.addEventListener('resize', () => { if (ZB.on) { zoomLayout(); drawZoom(); } });
}

/* ================= voice typing and read aloud ================= */
let dict = null;
function toggleDictate() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { toast('Voice typing is not available in this browser. Try Chrome, Edge or Safari.'); return; }
  if (dict) { dict.stop(); return; }
  if (!lsGet('np-dictate-ok')) {
    if (!confirm('Voice typing uses your browser\'s speech service. Chrome and Edge send the audio to Google or Microsoft to turn it into text; Safari uses Apple. Continue?')) return;
    lsSet('np-dictate-ok', '1');
  }
  if (!ed || ed.kind !== 'text') { const c = viewCenter(); if (tool !== 'text' && tool !== 'sticky') setTool('text'); openText({ at: [c[0] - 160, c[1] - 40] }); }
  const r = new SR(), ta = $('ted');
  r.lang = navigator.language || 'en-US'; r.continuous = true; r.interimResults = true;
  let base = ta.value, fin = '';
  r.onresult = e => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) fin += t; else interim += t; }
    if (!ed) return;
    ta.value = (base ? base.replace(/\s*$/, ' ') : '') + (fin + interim).replace(/^\s+/, ''); edInput();
  };
  r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast('The microphone could not be used for voice typing.'); else if (e.error !== 'aborted' && e.error !== 'no-speech') toast('Voice typing stopped (' + e.error + ').'); };
  r.onend = () => { dict = null; $('t-dictate').classList.remove('recording'); };
  dict = r;
  setTimeout(() => { try { r.start(); $('t-dictate').classList.add('recording'); toast('Listening… speak now. Press the button again (or Esc) to stop.'); } catch (_) { dict = null; } }, 60);
}
function readableText() {
  const tapes = P().items.filter(t => t.k === 'tape' && !t.open);
  const covered = i => { const c = center(i); return tapes.some(t => hitItem(t, c, 0)); }; // don't give away answers hidden under study tape
  const list = (sel.length ? sel : P().items).filter(i => (i.k === 'text' && /[\p{L}\p{N}]/u.test(i.text)) || i.k === 'table').filter(i => !covered(i)).sort((a, b) => (a.y - b.y) || (a.x - b.x));
  const parts = list.map(i => i.k === 'text' ? i.text : i.cells.map(r => r.filter(Boolean).join(', ')).filter(Boolean).join('. '));
  if (!sel.length) { if (P().ptext) parts.push(P().ptext); if (!parts.length && P().htext) parts.push(P().htext); }
  return parts.join('. \n');
}
function toggleSpeak() {
  const s = window.speechSynthesis;
  if (!s) { toast('Reading aloud is not available in this browser.'); return; }
  if (s.speaking || s.pending) { s.cancel(); $('t-speak').classList.remove('recording'); return; }
  const text = readableText().trim();
  if (!text) { toast('There is no typed text to read here. Tip: use “Convert to text” on handwriting first.'); return; }
  const chunks = (text.match(/[^.!?\n]+[.!?\n]*|.+$/g) || [text]).filter(c => /[\p{L}\p{N}]/u.test(c)); // short pieces keep long reads reliable
  if (!chunks.length) { toast('There is no typed text to read here.'); return; }
  $('t-speak').classList.add('recording');
  chunks.forEach((c, i) => {
    const u = new SpeechSynthesisUtterance(c.trim()); u.lang = navigator.language || 'en-US';
    if (i === chunks.length - 1) u.onend = u.onerror = () => $('t-speak').classList.remove('recording');
    s.speak(u);
  });
  toast(sel.length ? 'Reading the selected text…' : 'Reading the typed text on this page… Press again to stop.');
}

/* ================= focus timer ================= */
const TM = { end: 0, mode: '', focus: 25, brk: 5, iv: 0 };
function beep() {
  try {
    const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain();
    o.connect(g); g.connect(a.destination); o.frequency.value = 880; g.gain.setValueAtTime(0.0001, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.3, a.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 1.1);
    o.start(); o.stop(a.currentTime + 1.2);
  } catch (_) { /* no sound */ }
}
function tmStart(mode, minutes) {
  TM.mode = mode; TM.end = Date.now() + minutes * 60000;
  lsSet('np-timer', JSON.stringify(TM)); clearInterval(TM.iv); TM.iv = setInterval(tmTick, 1000); tmTick();
}
function tmStop() { clearInterval(TM.iv); TM.mode = ''; TM.end = 0; lsSet('np-timer', ''); tmTick(); }
function tmTick() {
  const b = $('timerBtn'), left = TM.end - Date.now();
  b.classList.toggle('run', TM.mode === 'focus'); b.classList.toggle('brk', TM.mode === 'break');
  if (!TM.mode) { $('timerLbl').textContent = 'Focus'; return; }
  if (left <= 0) {
    beep();
    if (TM.mode === 'focus') { toast('Focus time done. Take a ' + TM.brk + '-minute break!', null, null, 10000); tmStart('break', TM.brk); }
    else { tmStop(); toast('Break over. Ready for another focus session?', 'Start', () => tmStart('focus', TM.focus), 15000); }
    return;
  }
  $('timerLbl').textContent = (TM.mode === 'break' ? 'Break ' : '') + fmtT(left + 999);
}
function openTimerMenu(anchor) {
  const m = $('timerMenu'); m.hidden = !m.hidden; if (m.hidden) return;
  const r = anchor.getBoundingClientRect(); m.style.top = (r.bottom + 6) + 'px'; m.style.left = Math.max(8, Math.min(r.left, innerWidth - m.offsetWidth - 8)) + 'px';
}
function wireTimer() {
  const m = $('timerMenu'), b = $('timerBtn');
  b.onclick = e => { e.stopPropagation(); openTimerMenu(b); };
  m.querySelectorAll('[data-tm]').forEach(x => { x.onclick = () => { const [f, br] = x.dataset.tm.split(',').map(Number); TM.focus = f; TM.brk = br; m.hidden = true; tmStart('focus', f); toast('Focus for ' + f + ' minutes. You\'ve got this!'); }; });
  $('tmGo').onclick = () => { const f = clamp(+$('tmCustom').value || 25, 1, 240); TM.focus = f; TM.brk = Math.max(1, Math.round(f / 5)); m.hidden = true; tmStart('focus', f); };
  $('tmStop').onclick = () => { m.hidden = true; tmStop(); };
  document.addEventListener('pointerdown', e => { if (!m.hidden && !e.target.closest('#timerMenu,#timerBtn')) m.hidden = true; });
  try { const s = JSON.parse(lsGet('np-timer') || 'null'); if (s && s.mode && s.end > Date.now()) { Object.assign(TM, s); TM.iv = setInterval(tmTick, 1000); tmTick(); } } catch (_) { /* none */ }
}

/* ================= stickers and symbols ================= */
const STICKERS = {
  'Marks': ['✅', '❌', '⭐', '❗', '❓', '💡', '📌', '🔥', '👍', '👏', '❤️', '🎯', '⚠️', '📝', '📅', '⏰', '🏆', '✨'],
  'Numbers and arrows': ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩', '➡️', '⬅️', '⬆️', '⬇️', '↗️', '↘️', '🔄', '🔁'],
  'Science': ['🧪', '⚗️', '🔬', '🔭', '🧲', '⚛️', '🧬', '🦠', '🌍', '☀️', '🌙', '🌡️', '💧', '⚡', '🔋', '🌱', '🧫', '🩺']
};
const SVG_STICKERS = {
  'Maths and geometry': {
    'Right angle': '<path d="M10 50V10M10 50h40M10 36h14v14"/>',
    'Angle θ': '<path d="M8 52h46M8 52L44 12"/><path d="M26 52a18 18 0 00-5-12.5"/><text x="30" y="47" font-size="12" font-style="italic" stroke="none" fill="currentColor">θ</text>',
    'Parallel marks': '<path d="M6 30h48M20 22l6 8-6 8M30 22l6 8-6 8"/>',
    'Equal sides': '<path d="M6 30h48M26 20v20M34 20v20"/>',
    'Number line': '<path d="M4 30h52M50 26l6 4-6 4M10 26v8M20 26v8M30 26v8M40 26v8"/><text x="28" y="48" font-size="10" stroke="none" fill="currentColor">0</text>',
    'Circle + radius': '<circle cx="30" cy="30" r="22"/><path d="M30 30h22"/><circle cx="30" cy="30" r="1.5" fill="currentColor"/><text x="36" y="27" font-size="10" font-style="italic" stroke="none" fill="currentColor">r</text>',
    'Cube': '<path d="M12 22l16-10 20 6v24l-16 10-20-6z"/><path d="M12 22l20 6 16-10M32 28v24"/>',
    'Cylinder': '<ellipse cx="30" cy="14" rx="16" ry="6"/><path d="M14 14v32M46 14v32"/><path d="M14 46a16 6 0 0032 0"/>'
  },
  'Circuits': {
    'Resistor': '<path d="M2 30h12l3-8 6 16 6-16 6 16 6-16 3 8h12"/>',
    'Cell / battery': '<path d="M2 30h22M36 30h22M24 16v28M36 22v16"/>',
    'Bulb': '<path d="M2 30h14M44 30h14"/><circle cx="30" cy="30" r="14"/><path d="M20 20l20 20M40 20L20 40"/>',
    'Switch': '<path d="M2 30h16M42 30h16M18 30l22-12"/><circle cx="18" cy="30" r="2" fill="currentColor"/><circle cx="42" cy="30" r="2" fill="currentColor"/>',
    'Capacitor': '<path d="M2 30h24M34 30h24M26 16v28M34 16v28"/>',
    'Diode': '<path d="M2 30h20M38 30h20M22 18v24l16-12z M38 18v24"/>',
    'Ammeter': '<path d="M2 30h14M44 30h14"/><circle cx="30" cy="30" r="14"/><text x="25" y="35" font-size="14" stroke="none" fill="currentColor">A</text>',
    'Voltmeter': '<path d="M2 30h14M44 30h14"/><circle cx="30" cy="30" r="14"/><text x="25" y="35" font-size="14" stroke="none" fill="currentColor">V</text>',
    'Earth': '<path d="M30 6v24M16 30h28M20 37h20M25 44h10"/>'
  }
};
function svgSticker(body, color) {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60" width="180" height="180" style="color:' + color + '" fill="none" stroke="' + color + '" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
}
function buildStickers() {
  const m = $('stickerMenu'); m.innerHTML = '';
  Object.entries(STICKERS).forEach(([name, list]) => {
    const g = h('div', { class: 'sgrid' });
    list.forEach(s => g.append(h('button', { type: 'button', text: s, title: 'Add ' + s, onclick: () => { m.hidden = true; addEmoji(s); } })));
    m.append(h('h5', { text: name }), g);
  });
  Object.entries(SVG_STICKERS).forEach(([name, set]) => {
    const g = h('div', { class: 'sgrid' });
    Object.entries(set).forEach(([label, body]) => {
      const img = h('img', { alt: '', src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgSticker(body, '#1f2937')) });
      g.append(h('button', { type: 'button', title: label + ' (in your current colour)', 'aria-label': label, onclick: () => { m.hidden = true; addSvgSticker(body); } }, img));
    });
    m.append(h('h5', { text: name }), g);
  });
}
function addEmoji(s) {
  const it = { k: 'text', text: s, font: 'sans', size: 48, color: '#111827', bold: false, italic: false, align: 'left', bg: 'none', rot: 0, x: 0, y: 0, w: 80 };
  fitTextWidth(it); const b = placeBox(it.w, it.h); it.x = b.x; it.y = b.y; addItem(it);
}
function addSvgSticker(body) {
  const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgSticker(body, st.color === '#ffffff' ? '#111827' : st.color)), w = 90, hh = 90, b = placeBox(w, hh);
  addItem({ k: 'image', kind: 'sticker', src, x: b.x, y: b.y, w, h: hh, rot: 0, nw: w });
}

/* ================= flashcard study ================= */
const SD = { cards: [], queue: [], first: 0, seen: new Set() };
function collectCards(all) {
  const cards = [];
  (all ? pages : [P()]).forEach(pg => pg.items.forEach(it => {
    if (it.k === 'table' && it.cols >= 2) it.cells.forEach((r, i) => { if (it.head && i === 0) return; const q = (r[0] || '').trim(), a = (r[1] || '').trim(); if (q && a) cards.push({ q, a }); });
    if (it.k === 'text') { const re = /(?:^|\n)\s*Q[:.]\s*(.+?)\s*\n\s*A[:.]\s*([\s\S]+?)(?=\n\s*Q[:.]|$)/gi; let m; while ((m = re.exec(it.text))) cards.push({ q: m[1].trim(), a: m[2].trim() }); }
  }));
  return cards;
}
function studyCount() { const n = collectCards($('stFrom').value === 'all').length; $('stCount').textContent = n ? n + ' card' + (n === 1 ? '' : 's') + ' found.' : 'No cards found yet. Add a flashcard table page, fill it in, then come back.'; $('stStart').disabled = !n; }
function openStudy() { finishEdit(); $('stSetup').hidden = false; $('stRun').hidden = true; $('stDone').hidden = true; studyCount(); $('dStudy').showModal(); }
function studyStart() {
  let cards = collectCards($('stFrom').value === 'all');
  if ($('stShuffle').checked) cards = cards.map(c => [Math.random(), c]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  Object.assign(SD, { cards, queue: cards.slice(), first: 0, seen: new Set() });
  $('stSetup').hidden = true; $('stDone').hidden = true; $('stRun').hidden = false; studyShow();
}
function studyShow() {
  const c = SD.queue[0];
  if (!c) { $('stRun').hidden = true; $('stDone').hidden = false; $('stScore').textContent = '🎉 Done! You knew ' + SD.first + ' of ' + SD.cards.length + ' card' + (SD.cards.length === 1 ? '' : 's') + ' the first time.'; return; }
  $('stProg').textContent = (SD.cards.length - SD.queue.length + 1) + ' of ' + SD.cards.length + (SD.queue.length > 1 ? ' · ' + (SD.queue.length - 1) + ' to go' : ' · last one');
  $('stQ').textContent = c.q; $('stA').textContent = c.a; $('stA').hidden = true; $('stBtns1').hidden = false; $('stBtns2').hidden = true;
}
function studyAnswer(knew) {
  const c = SD.queue.shift();
  if (knew) { if (!SD.seen.has(c)) SD.first++; }
  else SD.queue.splice(Math.min(SD.queue.length, 2), 0, c); // ask again soon
  SD.seen.add(c); studyShow();
}

/* ================= document scanner (perspective correction) ================= */
let scan = null;
function openScan(it) {
  const im = getImg(it.src); if (!im) { toast('The picture is still loading.'); return; }
  const nw = im.naturalWidth, nh = im.naturalHeight, s = Math.min(Math.min(820, innerWidth - 80) / nw, Math.min(520, innerHeight - 300) / nh, 2), c = $('scv');
  c.width = Math.round(nw * s); c.height = Math.round(nh * s);
  scan = { it, im, s, nw, nh, q: [[nw * 0.06, nh * 0.06], [nw * 0.94, nh * 0.06], [nw * 0.94, nh * 0.94], [nw * 0.06, nh * 0.94]], d: -1 };
  drawScan(); $('dScan').returnValue = ''; $('dScan').showModal();
}
function drawScan() {
  const c = $('scv'), g = c.getContext('2d'), { im, s, q } = scan;
  g.clearRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
  g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.rect(0, 0, c.width, c.height); q.forEach((p, i) => i ? g.lineTo(p[0] * s, p[1] * s) : g.moveTo(p[0] * s, p[1] * s)); g.closePath(); g.fill('evenodd');
  g.strokeStyle = '#3b82f6'; g.lineWidth = 2.5; g.beginPath(); q.forEach((p, i) => i ? g.lineTo(p[0] * s, p[1] * s) : g.moveTo(p[0] * s, p[1] * s)); g.closePath(); g.stroke();
  q.forEach(p => { g.fillStyle = '#fff'; g.beginPath(); g.arc(p[0] * s, p[1] * s, 11, 0, TAU); g.fill(); g.fillStyle = '#3b82f6'; g.beginPath(); g.arc(p[0] * s, p[1] * s, 7, 0, TAU); g.fill(); });
}
function solve8(A, b) {
  const n = 8, M = A.map((r, i) => r.concat(b[i]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) { if (r === c) continue; const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((r, i) => r[n] / r[i]);
}
function warpScan(S) {
  const { im, q } = S, len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  let W = Math.max(len(q[0], q[1]), len(q[3], q[2])), H = Math.max(len(q[0], q[3]), len(q[1], q[2]));
  const k = Math.min(1, 2200 / Math.max(W, H)); W = Math.round(W * k); H = Math.round(H * k);
  const dst = [[0, 0], [W, 0], [W, H], [0, H]], A = [], b = [];
  for (let i = 0; i < 4; i++) { const [x, y] = dst[i], [u, v] = q[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); }
  const hm = solve8(A, b);
  const sc = document.createElement('canvas'); sc.width = im.naturalWidth; sc.height = im.naturalHeight;
  const sg = sc.getContext('2d', { willReadFrequently: true }); sg.drawImage(im, 0, 0);
  const sd = sg.getImageData(0, 0, sc.width, sc.height).data, sw = sc.width, sh = sc.height;
  const out = document.createElement('canvas'); out.width = W; out.height = H;
  const og = out.getContext('2d'), od = og.createImageData(W, H), o = od.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = hm[6] * x + hm[7] * y + 1, u = (hm[0] * x + hm[1] * y + hm[2]) / d, v = (hm[3] * x + hm[4] * y + hm[5]) / d;
    const x0 = Math.floor(u), y0 = Math.floor(v), fx = u - x0, fy = v - y0, i = (y * W + x) * 4;
    if (x0 < 0 || y0 < 0 || x0 >= sw - 1 || y0 >= sh - 1) { o[i] = o[i + 1] = o[i + 2] = 255; o[i + 3] = 255; continue; }
    const a = (y0 * sw + x0) * 4, bb = a + 4, c = a + sw * 4, dd = c + 4;
    for (let ch = 0; ch < 3; ch++) o[i + ch] = (sd[a + ch] * (1 - fx) + sd[bb + ch] * fx) * (1 - fy) + (sd[c + ch] * (1 - fx) + sd[dd + ch] * fx) * fy;
    o[i + 3] = 255;
  }
  og.putImageData(od, 0, 0); return out;
}
function wireScan() {
  const c = $('scv'), at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * scan.nw, (e.clientY - r.top) / r.height * scan.nh]; };
  c.addEventListener('pointerdown', e => { if (!scan) return; try { c.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ } const p = at(e); let best = -1, bd = 40 / scan.s; scan.q.forEach((q, i) => { const dd = dist(q, p); if (dd < bd) { bd = dd; best = i; } }); scan.d = best; });
  c.addEventListener('pointermove', e => { if (!scan || scan.d < 0) return; const p = at(e); scan.q[scan.d] = [clamp(p[0], 0, scan.nw), clamp(p[1], 0, scan.nh)]; drawScan(); });
  c.addEventListener('pointerup', () => { if (scan) scan.d = -1; });
  $('scReset').onclick = () => { const { nw, nh } = scan; scan.q = [[nw * 0.06, nh * 0.06], [nw * 0.94, nh * 0.06], [nw * 0.94, nh * 0.94], [nw * 0.06, nh * 0.94]]; drawScan(); };
  $('dScan').addEventListener('close', () => {
    const s = scan; scan = null; if (!s || $('dScan').returnValue !== 'ok') return;
    toast('Straightening…');
    setTimeout(() => {
      try {
        const out = warpScan(s);
        const src = out.toDataURL('image/jpeg', 0.9), it = s.it, look = $('scLook').value;
        commit(); it.src = src; it.crop = null; it.flipH = it.flipV = false; it.nw = out.width;
        it.fx = look === 'none' || look === 'color' ? null : Object.assign({}, FX0, PRESETS[look][1]);
        it.h = it.w * out.height / out.width; buildProps(); endFast(); redraw(); toast('Page straightened');
      } catch (e) { toast('Could not straighten that picture.'); }
    }, 30);
  });
}

/* ================= version history (from GitHub) ================= */
async function openHistory() {
  finishEdit();
  if (!(GH.token && GH.repo)) { openCloud(signinReady() ? 'Sign in with GitHub to keep a version history of every notebook. It’s free.' : 'Connect your GitHub to keep a version history of every notebook.'); return; }
  const ul = $('hlist'); ul.innerHTML = '<li class="muted">Loading versions…</li>'; $('dHist').showModal();
  try {
    await saveNow();
    const path = 'notebooks/' + book.id + '.json', list = await gh('/repos/' + GH.repo + '/commits?path=' + encodeURIComponent(path) + '&per_page=40');
    ul.innerHTML = '';
    if (!list.length) { ul.append(h('li', null, h('span', { class: 'muted', text: 'No versions yet. Versions appear after the notebook has synced to GitHub.' }))); return; }
    list.forEach((c, i) => ul.append(h('li', null,
      h('div', { class: 'bn' }, h('b', { text: new Date(c.commit.author.date).toLocaleString() + (i === 0 ? ' (latest)' : '') }), h('span', { class: 'small muted', text: c.commit.message })),
      h('div', { class: 'acts' }, btn('Open as a copy', () => restoreVersion(c, false), 'primary'), i ? btn('Restore this version', () => restoreVersion(c, true)) : null))));
  } catch (e) { ul.innerHTML = ''; ul.append(h('li', null, h('span', { class: 'err', text: 'Could not load the history: ' + e.message }))); }
}
async function restoreVersion(c, replace) {
  if (replace && !confirm('Replace the current notebook with this version? (The current one stays in the history, so you can come back to it.)')) return;
  try {
    toast('Loading that version…', null, null, 30000);
    const cm = await gh('/repos/' + GH.repo + '/git/commits/' + c.sha), tree = await gh('/repos/' + GH.repo + '/git/trees/' + cm.tree.sha + '?recursive=1');
    const files = new Map(tree.tree.filter(t => t.type === 'blob').map(t => [t.path, t.sha]));
    const blobB64 = async sha => (await gh('/repos/' + GH.repo + '/git/blobs/' + sha)).content.replace(/\s/g, '');
    const sha = files.get('notebooks/' + book.id + '.json'); if (!sha) throw new Error('version not found');
    const doc = JSON.parse(new TextDecoder().decode(b64d(await blobB64(sha))));
    const rec = await ghUnpack(doc, async p => { const s = files.get(p); if (!s) throw new Error('missing'); return blobB64(s); });
    $('dHist').close();
    if (replace && !rec.lock) {
      const keep = book; pages = rec.pages.map(p => Object.assign({}, p, { items: cleanItems(p.items), undo: [], redo: [] }));
      keep.audio = rec.audio || keep.audio; cur = 0; sel = []; buildProps(); setup(); buildPages(); unsaved = true; dirty(); toast('Version restored');
    } else {
      rec.id = uid(); rec.name = (rec.name || 'Notebook') + ' (version from ' + new Date(c.commit.author.date).toLocaleDateString() + ')'; delete rec.gh;
      await saveNow(); if (await openRecord(rec)) { unsaved = true; await saveNow(); toast('Opened that version as a separate copy'); }
    }
  } catch (e) { toast('Could not open that version: ' + e.message); }
}

/* ================= first-time tour ================= */
const TOUR = [
  ['#rail', 'Your tools', 'Pen, fountain pen, highlighter, eraser, shapes, text and sticky notes. The three buttons at the bottom open more: Insert, Study and Voice.'],
  ['.stylebar', 'Colours and sizes', 'Pick a colour and thickness here. The small round buttons are pen presets: click + to save your favourite pen.'],
  ['#sheet', 'Your page', 'Write or draw anywhere. Paste screenshots, photos or LaTeX formulas straight onto it with Ctrl+V.'],
  ['#g-insert', 'Insert', 'Pictures, camera (it straightens photos of pages), tables, stickers, formulas and graphs.'],
  ['#g-study', 'Study tools', 'Cover answers with study tape, quiz yourself with flashcards, or use the zoom box to write neatly.'],
  ['#exportBtn', 'Save and share', 'Everything saves by itself. From here you can export PDF, Word or PowerPoint, print, or share a view-only link.'],
  ['#cloudBtn', 'Your notes everywhere', 'Sign in with GitHub (free) to save notebooks privately on your own GitHub and open them on any device.'],
  ['#moreBtn', 'More options', 'Page settings, present, focus timer, live sessions, theme and help live here. Tip: press Ctrl+K and type what you want, like “table” or “PDF”.']
];
let tourAt = -1;
function startTour() { finishEdit(); if ($('dHelp').open) $('dHelp').close(); tourAt = 0; $('tour').hidden = false; showTour(); }
function endTour() { tourAt = -1; $('tour').hidden = true; lsSet('np-toured', '1'); }
function showTour() {
  const [sel_, title, text] = TOUR[tourAt], el = document.querySelector(sel_);
  if (!el || !el.getBoundingClientRect().width) { tourAt < TOUR.length - 1 ? (tourAt++, showTour()) : endTour(); return; }
  const r = el.getBoundingClientRect(), pad = 6, hole = $('tourHole'), card = $('tourCard');
  const hx = Math.max(4, r.left - pad), hy = Math.max(4, r.top - pad), hw = Math.min(innerWidth - 8, r.width + pad * 2), hh = Math.min(innerHeight - 8, r.height + pad * 2);
  Object.assign(hole.style, { left: hx + 'px', top: hy + 'px', width: hw + 'px', height: hh + 'px' });
  $('tourStep').textContent = t('Step') + ' ' + (tourAt + 1) + ' / ' + TOUR.length; $('tourTitle').textContent = t(title); $('tourText').textContent = t(text);
  $('tourBack').disabled = tourAt === 0; $('tourNext').textContent = t(tourAt === TOUR.length - 1 ? 'Finish' : 'Next');
  const cw = Math.min(340, innerWidth - 24), chh = card.offsetHeight || 180;
  let cx = hx + hw + 14, cy = hy;
  if (cx + cw > innerWidth - 8) { cx = Math.min(innerWidth - cw - 12, Math.max(12, hx)); cy = hy + hh + 14; }
  if (cy + chh > innerHeight - 8) cy = Math.max(12, hy - chh - 14);
  card.style.left = cx + 'px'; card.style.top = Math.max(12, Math.min(cy, innerHeight - chh - 12)) + 'px';
}
function wireTour() {
  $('tourNext').onclick = () => { if (tourAt >= TOUR.length - 1) endTour(); else { tourAt++; showTour(); } };
  $('tourBack').onclick = () => { if (tourAt > 0) { tourAt--; showTour(); } };
  $('tourSkip').onclick = endTour; $('tourBtn').onclick = startTour;
  window.addEventListener('resize', () => { if (tourAt >= 0) showTour(); });
}

/* ================= command palette (Ctrl+K) ================= */
function commands() {
  const list = [];
  const add = (name, run, k) => list.push({ name, run, k: k || '' });
  TOOLS.forEach(x => {
    if (x === '|') return;
    (x.group ? x.items : [x]).forEach(([id, title, key]) => { const act = id[0] === '@', name = act ? id.slice(1) : id; add(title.replace(/\s*\(.*\)$/, ''), () => railAction(name, act, x.group ? $('g-' + x.group) : $('t-' + name)), key || ((title.match(/\(([^)]+)\)$/) || [])[1] || '')); });
  });
  Object.keys(SHAPES).forEach(s => add('Shape: ' + SHAPES[s], () => setShape(s)));
  [['pdf1', 'Save this page as PDF'], ['pdfall', 'Save all pages as PDF'], ['png', 'Save this page as a picture'], ['print', 'Print'], ['share', 'Share a view-only link'], ['pptx', 'Export as PowerPoint'], ['docx', 'Export as Word'], ['md', 'Export as Markdown'], ['imgzip', 'Export pages as pictures (zip)'], ['savefile', 'Download notebook file'], ['openfile', 'Open notebook file'], ['importpdf', 'Import a PDF'], ['importimgpages', 'Import pictures as pages']]
    .forEach(([a, n]) => add(n, () => document.querySelector('[data-act="' + a + '"]').click()));
  Object.keys(TEMPLATES).forEach(k => add('New page: ' + TEMPLATES[k][0], () => addTemplatePage(k)));
  add('New blank page', addPage); add('Duplicate this page', dupPage); add('Delete this page', delPage);
  add('Page settings (size, lines, infinite whiteboard)', openPageCfg); add('Bookmark this page', toggleBookmark);
  add('Search notes', openSearch, 'Ctrl+F'); add('Notebooks', () => $('books').click()); add('New notebook', newNotebook);
  add('Undo', undo, 'Ctrl+Z'); add('Redo', redo, 'Ctrl+Y'); add('Select everything', selectAll, 'Ctrl+A');
  add('Zoom to fit', fitZoom, 'Ctrl+0'); add('Present full screen', enterPresent);
  add('Switch light / dark theme', () => $('theme').click()); add('Show or hide page list', () => $('togglePages').click());
  add('Ruler', () => toggleInst('ruler')); add('Protractor', () => toggleInst('prot'));
  add('Focus timer: 25 minutes', () => { TM.focus = 25; TM.brk = 5; tmStart('focus', 25); }); add('Stop focus timer', tmStop);
  add('Cloud / sign in with GitHub', () => openCloud()); add('Version history', openHistory); add('Live session', () => $('liveBtn').click());
  add('Help and shortcuts', () => $('dHelp').showModal(), '?'); add('Take the tour', startTour);
  add('Send feedback or report a bug', () => window.open('https://github.com/TechArcanist/notepad/issues/new/choose', '_blank', 'noopener'));
  add('About NotePad Studio', () => window.open('about.html', '_blank', 'noopener'));
  add('Language: English', () => setLang('en')); add('भाषा: हिन्दी (Hindi)', () => setLang('hi'));
  return list;
}
let cmdList = [], cmdOn = 0;
function openCmd() { finishEdit(); $('cmdq').value = ''; renderCmd(); $('dCmd').returnValue = ''; $('dCmd').showModal(); $('cmdq').focus(); }
function renderCmd() {
  const q = $('cmdq').value.trim().toLowerCase(), words = q.split(/\s+/).filter(Boolean);
  cmdList = commands().filter(c => { const n = (c.name + ' ' + t(c.name)).toLowerCase(); return words.every(w => n.includes(w)); }).slice(0, 40);
  cmdOn = 0; const ul = $('cmdl'); ul.innerHTML = '';
  cmdList.forEach((c, i) => {
    const li = h('li', { role: 'option', class: i === 0 ? 'on' : '' }, h('span', { text: t(c.name) }), c.k ? h('span', { class: 'k', text: c.k }) : null);
    li.onclick = () => runCmd(i); ul.append(li);
  });
  if (!cmdList.length) ul.append(h('li', { class: 'muted', text: t('Nothing found') }));
}
function runCmd(i) { const c = cmdList[i]; $('dCmd').close(); if (c) setTimeout(c.run, 30); }
function wireCmd() {
  $('cmdBtn').onclick = openCmd;
  $('cmdq').addEventListener('input', renderCmd);
  $('cmdq').addEventListener('keydown', e => {
    const lis = [...$('cmdl').children];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); cmdOn = clamp(cmdOn + (e.key === 'ArrowDown' ? 1 : -1), 0, Math.max(0, cmdList.length - 1)); lis.forEach((l, j) => l.classList.toggle('on', j === cmdOn)); if (lis[cmdOn]) lis[cmdOn].scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'Enter') { e.preventDefault(); runCmd(cmdOn); }
  });
}

/* ================= tidy handwriting ================= */
function smoothPts(pts) {
  if (pts.length < 4) return pts;
  // average each point with its neighbours (ends stay put) to take out hand shake
  let p = pts.map((q, i) => {
    if (i < 2 || i > pts.length - 3) return q;
    const win = pts.slice(i - 2, i + 3), avg = k => win.reduce((s, x) => s + (x[k] || 0), 0) / win.length;
    return q.length > 2 ? [avg(0), avg(1), avg(2)] : [avg(0), avg(1)];
  });
  for (let pass = 0; pass < 2; pass++) { // Chaikin corner-cutting keeps the shape but removes wobble
    const out = [p[0]];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i], b = p[i + 1], w = (a[2] != null && b[2] != null);
      out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25].concat(w ? [a[2] * 0.75 + b[2] * 0.25] : []));
      out.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75].concat(w ? [a[2] * 0.25 + b[2] * 0.75] : []));
    }
    out.push(p[p.length - 1]); p = out;
  }
  const keep = [p[0]]; // thin out points that are too close together
  for (let i = 1; i < p.length - 1; i++) if (dist(p[i], keep[keep.length - 1]) > 1.2) keep.push(p[i]);
  keep.push(p[p.length - 1]);
  return keep.map(q => q.map(v => r1(v)));
}
function tidyInk() {
  const strokes = sel.filter(i => i.k === 'stroke' && !i.erase && !i.hl); if (!strokes.length) return;
  commit(); let lines = 0;
  const items = P().items, out = [];
  strokes.forEach(it => {
    const world = spts(it), c = center(it), w = it.rot ? world.map(q => rotPt(q, c, it.rot).concat(q.length > 2 ? [q[2]] : [])) : world;
    // nearly straight (stays within a narrow band around its start-to-end line)? make it a clean line
    const a = w[0], b = w[w.length - 1], chord = dist(a, b);
    let dev = 0; for (const q of w) dev = Math.max(dev, segDist(q, a, b));
    if (w.length > 4 && chord > 30 && dev < Math.max(6, chord * 0.05)) {
      const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), lw = Math.max(1, Math.abs(b[0] - a[0])), lh = Math.max(1, Math.abs(b[1] - a[1]));
      const sh = { k: 'shape', shape: 'line', x, y, w: lw, h: lh, rot: 0, color: it.color, size: it.size, alpha: it.alpha, fill: 'none', dash: false, ln: [(a[0] - x) / lw, (a[1] - y) / lh, (b[0] - x) / lw, (b[1] - y) / lh], rec: it.rec, rt: it.rt };
      items[items.indexOf(it)] = sh; out.push(sh); lines++; return;
    }
    it.pts = smoothPts(it.pts); out.push(it);
  });
  sel = out; buildProps(); endFast(); redraw();
  toast('Handwriting tidied' + (lines ? ' (' + lines + ' wobbly line' + (lines > 1 ? 's' : '') + ' straightened)' : '') + '. Ctrl+Z to undo.');
}

/* ================= text from pictures ================= */
async function readPicture(it) {
  try {
    const src = processed(it); if (!src) { toast('The picture is still loading.'); return; }
    const w = await getOcr(); toast('Reading the text in the picture…', null, null, 60000);
    const c = document.createElement('canvas'), s = Math.min(1, 2400 / Math.max(src.width, src.height)); c.width = Math.round(src.width * s); c.height = Math.round(src.height * s);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height);
    const res = await w.recognize(c), text = ((res && res.data && res.data.text) || '').trim(); $('toast').hidden = true;
    if (!text) { toast('No text was found in this picture.'); return; }
    it.ocr = text.replace(/[ \t]+/g, ' '); unsaved = true; dirty();
    ocrCtx = { list: [it], picture: true }; $('ocrT').value = text; $('ocrReplace').hidden = true;
    $('dOcr').returnValue = ''; $('dOcr').showModal();
  } catch (e) { toast('Could not read the picture: ' + (e.message || e)); }
}

/* ================= audio transcription (Whisper, runs in the browser) ================= */
let asr = null;
async function getAsr() {
  if (asr) return asr;
  if (!lsGet('np-asr-ok') && !confirm('Transcribing uses a speech-to-text AI model (Whisper) that runs on your device, so recordings are not uploaded. It is a one-time download of about 77 MB, then it works offline. Download now?')) throw Object.assign(new Error('cancelled'), { quiet: true });
  lsSet('np-asr-ok', '1');
  toast('Downloading the speech-to-text model (one time, about 77 MB)…', null, null, 300000);
  const T = await import('./vendor/transformers-3.0.2.min.js'); T.env.allowLocalModels = false;
  const seen = {};
  asr = await T.pipeline('automatic-speech-recognition', 'Xenova/whisper-base', {
    dtype: 'q8',
    progress_callback: p => { if (p.status === 'progress' && p.total) { seen[p.file] = [p.loaded, p.total]; const v = Object.values(seen); toast('Downloading the speech-to-text model… ' + Math.round(v.reduce((s, x) => s + x[0], 0) / 1e6) + ' of ' + Math.round(v.reduce((s, x) => s + x[1], 0) / 1e6) + ' MB', null, null, 300000); } }
  });
  return asr;
}
async function audio16k(blob) {
  const ab = await blob.arrayBuffer(), ac = new (window.AudioContext || window.webkitAudioContext)();
  const buf = await ac.decodeAudioData(ab); ac.close();
  const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(buf.duration * 16000)), 16000), src = off.createBufferSource();
  src.buffer = buf; src.connect(off.destination); src.start();
  return (await off.startRendering()).getChannelData(0);
}
async function transcribe() {
  const a = curAudio(); if (!a) return;
  if (a.text) { showTranscript(a); return; }
  try {
    const pipe = await getAsr();
    toast('Transcribing “' + a.name + '”… about ' + Math.max(1, Math.round(a.dur / 60000 * 0.6)) + ' min. You can keep working.', null, null, 600000);
    const pcm = await audio16k(a.blob);
    const out = await pipe(pcm, { chunk_length_s: 30, stride_length_s: 5, return_timestamps: true });
    a.text = (out.text || '').trim();
    a.chunks = (out.chunks || []).map(c => ({ t: Math.round(((c.timestamp && c.timestamp[0]) || 0) * 1000), s: c.text.trim() })).filter(c => c.s);
    audioData.delete(a.id); unsaved = true; dirty(); $('toast').hidden = true;
    if (!a.text) { toast('No speech was found in this recording.'); return; }
    showTranscript(a);
  } catch (e) { if (!e.quiet) toast('Could not transcribe: ' + (e.message || e)); }
}
function showTranscript(a, focus) {
  const body = $('trBody'); body.innerHTML = ''; $('trT').textContent = t('Transcript') + ': ' + a.name;
  (a.chunks && a.chunks.length ? a.chunks : [{ t: 0, s: a.text }]).forEach(c => {
    const p = h('p', null, h('button', { type: 'button', text: fmtT(c.t), title: 'Play from here', onclick: () => { $('dTrans').close(); $('abar').hidden = false; refreshAudio(a.id); stopPlay(); playAudio(c.t); } }), document.createTextNode(c.s));
    if (focus && c.s.toLowerCase().includes(focus)) p.style.background = 'var(--on-soft)';
    body.append(p);
  });
  $('trCopy').onclick = () => { (navigator.clipboard ? navigator.clipboard.writeText(a.text) : Promise.reject()).then(() => toast('Transcript copied')).catch(() => toast('Select the text to copy it.')); };
  $('trAdd').onclick = () => { $('dTrans').close(); addPlainText(a.text); };
  $('dTrans').showModal();
}

/* ================= Markdown and picture exports ================= */
function mdEscape(s) { return String(s).replace(/([\\`*_{}[\]<>#|])/g, '\\$1'); }
async function exportZip(kind) {
  finishEdit();
  try {
    toast('Preparing the zip file…', null, null, 60000);
    await loadScript(CDN.jszip);
    const zip = new window.JSZip(), name = safeName(book.name), pad = n => String(n).padStart(String(pages.length).length < 2 ? 2 : String(pages.length).length, '0');
    const md = ['# ' + mdEscape(book.name || 'Notes'), ''];
    for (let n = 0; n < pages.length; n++) {
      const pg = pages[n], v = pageView(pg), c = renderPage(pg, Math.min(2, 3000 / Math.max(v.w, v.h)), v);
      const file = 'pages/page-' + pad(n + 1) + '.png';
      zip.file(file, (await new Promise(r => c.toBlob(r))));
      if (kind === 'md') {
        md.push('## ' + (pg.title ? mdEscape(pg.title) : 'Page ' + (n + 1)), '', '![Page ' + (n + 1) + '](' + file + ')', '');
        pg.items.filter(i => i.k === 'text' || i.k === 'table' || (i.k === 'image' && i.kind === 'math')).sort((a, b) => (a.y - b.y) || (a.x - b.x)).forEach(i => {
          if (i.k === 'text' && i.text.trim()) { let s = mdEscape(i.text).replace(/\n/g, '  \n'); if (i.bold) s = '**' + s + '**'; if (i.link) s = '[' + s + '](' + i.link + ')'; md.push(s, ''); }
          if (i.k === 'image') md.push('$$' + (i.tex || '') + '$$', '');
          if (i.k === 'table') { const cell = s => mdEscape((s || '').replace(/\n/g, ' ')); md.push('| ' + i.cells[0].map(cell).join(' | ') + ' |', '|' + i.cells[0].map(() => ' --- |').join(''), ...i.cells.slice(1).map(r => '| ' + r.map(cell).join(' | ') + ' |'), ''); }
        });
        if (pg.htext) md.push('> Handwriting (read automatically): ' + mdEscape(pg.htext), '');
      }
      toast('Preparing the zip file… page ' + (n + 1) + ' of ' + pages.length, null, null, 60000); await tick();
    }
    if (kind === 'md') {
      (book.audio || []).filter(a => a.text).forEach(a => md.push('## Transcript: ' + mdEscape(a.name), '', mdEscape(a.text), ''));
      zip.file(name + '.md', md.join('\n'));
    }
    download(await zip.generateAsync({ type: 'blob' }), name + (kind === 'md' ? '-markdown' : '-pages') + '.zip');
    toast(kind === 'md' ? 'Markdown saved: open the .md file in Obsidian, Notion, Typora or any Markdown app.' : 'All pages saved as pictures in a zip file.');
  } catch (e) { toast('Could not make the zip file: ' + (e.message || e)); }
}

/* ================= handwritten maths to LaTeX (Pix2Text MFR 1.5, MIT licence, runs in the browser) ================= */
// The model has one decoder file without a cache, and the library's own step-by-step generation mishandles that,
// so this runs the simple loop itself: read the image once, then predict one symbol at a time from all symbols so far.
const MATH_MODEL = 'breezedeus/pix2text-mfr-1.5';
let mathOcr = null;
async function getMathOcr() {
  if (mathOcr) return mathOcr;
  if (!lsGet('np-mathocr-ok') && !confirm('Reading handwritten maths uses an AI model that runs on your device (nothing is uploaded). It is a one-time download of about 120 MB, then it works offline. Best on Wi-Fi. Download now?')) throw Object.assign(new Error('cancelled'), { quiet: true });
  lsSet('np-mathocr-ok', '1');
  toast('Downloading the maths reader (one time, about 120 MB)…', null, null, 600000);
  const T = await import('./vendor/transformers-3.0.2.min.js'); T.env.allowLocalModels = false;
  const seen = {}, progress_callback = p => { if (p.status === 'progress' && p.total) { seen[p.file] = [p.loaded, p.total]; const v = Object.values(seen); toast('Downloading the maths reader… ' + Math.round(v.reduce((s, x) => s + x[0], 0) / 1e6) + ' of ' + Math.round(v.reduce((s, x) => s + x[1], 0) / 1e6) + ' MB', null, null, 600000); } };
  // this model keeps its files at the top level, with a single decoder file
  const realFetch = window.fetch;
  window.fetch = (u, o) => realFetch(typeof u === 'string' && u.includes('pix2text-mfr') ? u.replace('/onnx/', '/').replace('decoder_model_merged', 'decoder_model') : u, o);
  try {
    const [model, processor, tokenizer] = await Promise.all([
      T.VisionEncoderDecoderModel.from_pretrained(MATH_MODEL, { dtype: 'fp32', progress_callback }),
      T.AutoProcessor.from_pretrained(MATH_MODEL), T.AutoTokenizer.from_pretrained(MATH_MODEL)
    ]);
    const cfg = model.config;
    mathOcr = { T, processor, tokenizer, enc: model.sessions.model || model.sessions.encoder_model, dec: model.sessions.decoder_model_merged,
      start: cfg.decoder_start_token_id ?? (cfg.decoder && cfg.decoder.decoder_start_token_id) ?? 1, eos: cfg.eos_token_id ?? (cfg.decoder && cfg.decoder.eos_token_id) ?? 2 };
  } finally { window.fetch = realFetch; }
  return mathOcr;
}
async function readMath(canvas) {
  const { T, processor, tokenizer, enc, dec, start, eos } = await getMathOcr();
  const { pixel_values } = await processor(await T.RawImage.fromURL(canvas.toDataURL('image/png')));
  const hidden = (await enc.run({ pixel_values: pixel_values.ort_tensor })).last_hidden_state;
  const ids = [start];
  for (let step = 0; step < 200; step++) {
    const input_ids = new T.Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, ids.length]);
    const logits = (await dec.run({ input_ids: input_ids.ort_tensor, encoder_hidden_states: hidden })).logits;
    const V = logits.dims[2], d = logits.data, off = (ids.length - 1) * V;
    let best = 0; for (let v = 1; v < V; v++) if (d[off + v] > d[off + best]) best = v;
    if (best === eos) break;
    ids.push(best);
  }
  // the model spaces every symbol ("x ^ { 2 }"); keep only the spaces LaTeX needs (after a command before a letter)
  return tokenizer.decode(ids, { skip_special_tokens: true }).trim()
    .replace(/(\\[a-zA-Z]+) (?=[a-zA-Z])/g, '$1\u0000').replace(/ /g, '').replace(/\u0000/g, ' ');
}
async function convertMathInk() {
  const strokes = sel.filter(i => i.k === 'stroke' && !i.erase && !i.hl);
  if (!strokes.length) { toast('Select some handwritten maths first.'); return; }
  try {
    await getMathOcr();
    toast('Reading the maths…', null, null, 60000); await tick();
    const tex = await readMath(inkCanvas(strokes)); $('toast').hidden = true;
    if (!tex) { toast('No maths could be read. Try writing a little larger and neater.'); return; }
    openMath(null); $('fx').value = tex; mathCtx.replace = strokes; $('dMathT').textContent = t('Check the formula'); mathPreview();
  } catch (e) { if (!e.quiet) toast('The maths reader could not run here: ' + (e.message || e)); }
}

/* ================= AI background remover (BRIA RMBG-1.4, runs in the browser) ================= */
// Model licence: BRIA RMBG-1.4, free for non-commercial use. The app is free and non-commercial.
let bgModel = null;
async function getBgModel() {
  if (bgModel) return bgModel;
  if (!lsGet('np-rmbg-ok') && !confirm('Removing backgrounds uses an AI model that runs on your device (nothing is uploaded). It is a one-time download of about 45 MB, then it works offline. Download now?')) throw Object.assign(new Error('cancelled'), { quiet: true });
  lsSet('np-rmbg-ok', '1');
  toast('Downloading the background remover (one time, about 45 MB)…', null, null, 300000);
  const T = await import('./vendor/transformers-3.0.2.min.js');
  T.env.allowLocalModels = false;
  const seen = {};
  const progress_callback = p => { if (p.status === 'progress' && p.total) { seen[p.file] = [p.loaded, p.total]; const v = Object.values(seen); toast('Downloading the background remover… ' + Math.round(v.reduce((s, x) => s + x[0], 0) / 1e6) + ' of ' + Math.round(v.reduce((s, x) => s + x[1], 0) / 1e6) + ' MB', null, null, 300000); } };
  const [model, processor] = await Promise.all([
    T.AutoModel.from_pretrained('briaai/RMBG-1.4', { config: { model_type: 'custom' }, dtype: 'q8', progress_callback }),
    T.AutoProcessor.from_pretrained('briaai/RMBG-1.4', { config: { do_normalize: true, do_pad: false, do_rescale: true, do_resize: true, image_mean: [0.5, 0.5, 0.5], image_std: [1, 1, 1], feature_extractor_type: 'ImageFeatureExtractor', resample: 2, rescale_factor: 1 / 255, size: { width: 1024, height: 1024 } } })
  ]);
  bgModel = { T, model, processor };
  return bgModel;
}
async function removeBackground(it) {
  try {
    const src = processed(it); if (!src) { toast('The picture is still loading.'); return; }
    const { T, model, processor } = await getBgModel();
    toast('Removing the background…', null, null, 120000); await tick();
    // work on the picture as it looks now (crop and filters included), at up to 1600 px
    const s = Math.min(1, 1600 / Math.max(src.width, src.height)), c = document.createElement('canvas');
    c.width = Math.round(src.width * s); c.height = Math.round(src.height * s);
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, c.width, c.height);
    const image = await T.RawImage.fromURL(c.toDataURL('image/png'));
    const { pixel_values } = await processor(image);
    const { output } = await model({ input: pixel_values });
    const mask = await T.RawImage.fromTensor(output[0].mul(255).to('uint8')).resize(c.width, c.height);
    const px = g.getImageData(0, 0, c.width, c.height);
    // tidy the mask: drop faint leftovers, make the subject fully solid, keep soft edges in between
    for (let i = 0; i < mask.data.length; i++) px.data[i * 4 + 3] = clamp((mask.data[i] - 40) * 255 / 170, 0, 255);
    g.putImageData(px, 0, 0);
    commit();
    it.src = c.toDataURL('image/png'); it.crop = null; it.nw = c.width;
    const op = it.fx && it.fx.opacity; it.fx = op != null && op !== 100 ? Object.assign({}, FX0, { opacity: op }) : null; // filters are now baked in
    buildProps(); endFast(); redraw();
    toast('Background removed. Undo (Ctrl+Z) brings it back.');
  } catch (e) { if (!e.quiet) toast('The background remover could not run here: ' + (e.message || e)); }
}

/* ================= export to PowerPoint and Word ================= */
const hex = c => (/^#[0-9a-f]{6}$/i.test(c || '') ? c.slice(1) : '111827');
async function exportPptx() {
  finishEdit();
  try {
    toast('Making the PowerPoint…', null, null, 60000);
    await loadScript(CDN.pptx);
    const pptx = new window.PptxGenJS(), v0 = pageView(pages[0]), LW = v0.w / 96, LH = v0.h / 96;
    pptx.defineLayout({ name: 'NP', width: LW, height: LH }); pptx.layout = 'NP'; pptx.title = book.name || 'Notes';
    for (const pg of pages) {
      const v = pageView(pg), s = Math.min(LW / (v.w / 96), LH / (v.h / 96)), ox = (LW - v.w / 96 * s) / 2, oy = (LH - v.h / 96 * s) / 2;
      const slide = pptx.addSlide(), c = document.createElement('canvas'), k = Math.min(2, 4000 / Math.max(v.w, v.h));
      c.width = Math.round(v.w * k); c.height = Math.round(v.h * k); paintPage(c.getContext('2d'), pg, k, { view: v, noText: true });
      slide.addImage({ data: c.toDataURL('image/jpeg', 0.9), x: ox, y: oy, w: v.w / 96 * s, h: v.h / 96 * s });
      pg.items.filter(i => i.k === 'text' && i.text).forEach(i => {
        layText(i);
        slide.addText(i.text, {
          x: ox + (i.x - v.x) / 96 * s, y: oy + (i.y - v.y) / 96 * s, w: i.w / 96 * s, h: i.h / 96 * s, fontSize: Math.max(6, i.size * 0.75 * s),
          color: hex(i.color), bold: !!i.bold, italic: !!i.italic, align: i.align || 'left', valign: 'top', margin: (i.pad || 0) * 0.75 * s,
          fontFace: { serif: 'Georgia', mono: 'Consolas', hand: 'Segoe Print' }[i.font] || 'Calibri', rotate: i.rot ? Math.round(i.rot * 180 / Math.PI) : 0,
          fill: hasBg(i) ? { color: hex(STICKY[i.bg][1]) } : undefined
        });
      });
      await tick();
    }
    download(await pptx.write({ outputType: 'blob' }), safeName(book.name) + '.pptx');
    toast('PowerPoint saved. Typed text stays editable.');
  } catch (e) { toast('Could not make the PowerPoint: ' + (e.message || e)); }
}
async function exportDocx() {
  finishEdit();
  try {
    toast('Making the Word document…', null, null, 60000);
    await loadScript(CDN.docx);
    const D = window.docx, children = [];
    for (let n = 0; n < pages.length; n++) {
      const pg = pages[n], v = pageView(pg), c = renderPage(pg, Math.min(2, 3000 / Math.max(v.w, v.h)), v);
      const bytes = b64d(c.toDataURL('image/jpeg', 0.88).split(',')[1]), w = 600, hh = Math.round(600 * v.h / v.w);
      if (n) children.push(new D.Paragraph({ children: [new D.PageBreak()] }));
      children.push(new D.Paragraph({ children: [new D.ImageRun({ data: bytes, transformation: { width: w, height: Math.min(hh, 860) } })] }));
      const texts = pg.items.filter(i => (i.k === 'text' && i.text.trim()) || i.k === 'table').sort((a, b) => (a.y - b.y) || (a.x - b.x));
      if (texts.length) {
        children.push(new D.Paragraph({ text: 'Typed text on page ' + (n + 1) + (pg.title ? ': ' + pg.title : ''), heading: D.HeadingLevel.HEADING_3 }));
        texts.forEach(i => {
          if (i.k === 'text') i.text.split('\n').forEach(line => children.push(new D.Paragraph({ children: [new D.TextRun({ text: line, bold: !!i.bold, italics: !!i.italic })] })));
          else children.push(new D.Table({ rows: i.cells.map((r, ri) => new D.TableRow({ children: r.map(cell => new D.TableCell({ children: [new D.Paragraph({ children: [new D.TextRun({ text: cell || '', bold: i.head && ri === 0 })] })] })) })) }));
        });
      }
      await tick();
    }
    const doc = new D.Document({ creator: 'NotePad Studio', title: book.name || 'Notes', sections: [{ children }] });
    download(await D.Packer.toBlob(doc), safeName(book.name) + '.docx');
    toast('Word document saved: each page as a picture, with typed text you can edit.');
  } catch (e) { toast('Could not make the Word document: ' + (e.message || e)); }
}

/* ================= screenshots ================= */
let snipCanvas = null;
function openSnip(c, title) {
  snipCanvas = c; $('snipImg').src = c.toDataURL('image/png'); $('snipT').textContent = title || t('Screenshot');
  $('snipCopy').hidden = !(navigator.clipboard && window.ClipboardItem);
  $('dSnip').showModal();
}
$('snipCopy').onclick = async () => {
  try {
    const blob = await new Promise(r => snipCanvas.toBlob(r, 'image/png'));
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    toast(t('Copied. Paste it anywhere with Ctrl+V.')); $('dSnip').close();
  } catch (_) { toast(t('Copying was blocked by the browser. Use Save as picture instead.')); }
};
$('snipSave').onclick = () => { snipCanvas.toBlob(b => download(b, safeName($('bookname').value) + ' screenshot.png'), 'image/png'); $('dSnip').close(); };
$('snipAdd').onclick = () => { $('dSnip').close(); addImageSrc(snipCanvas.toDataURL('image/png')); };
async function captureScreen() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) { toast(t('This browser cannot capture the screen. Try Chrome or Edge on a computer.')); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false }); } catch (_) { return; } // they cancelled
  try {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.srcObject = stream;
    await v.play(); await new Promise(r => setTimeout(r, 350)); // let the first real frame arrive
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0);
    openSnip(c, t('Screen capture'));
  } catch (_) { toast(t('The screen could not be captured.')); }
  finally { stream.getTracks().forEach(tr => tr.stop()); }
}
