/* ================= formulas ================= */
const SNIPS = [['a/b', '\\frac{}{}'], ['√', '\\sqrt{}'], ['ⁿ√', '\\sqrt[n]{}'], ['x²', '^{2}'], ['xₙ', '_{n}'], ['±', '\\pm '], ['×', '\\times '], ['÷', '\\div '], ['·', '\\cdot '], ['≠', '\\neq '], ['≤', '\\le '], ['≥', '\\ge '], ['≈', '\\approx '], ['∞', '\\infty '],
  ['π', '\\pi '], ['θ', '\\theta '], ['α', '\\alpha '], ['β', '\\beta '], ['λ', '\\lambda '], ['μ', '\\mu '], ['σ', '\\sigma '], ['Δ', '\\Delta '], ['Σ', '\\sum_{i=1}^{n} '], ['∫', '\\int_{a}^{b} '], ['lim', '\\lim_{x \\to 0} '], ['d/dx', '\\frac{d}{dx}'], ['∂', '\\partial '],
  ['→', '\\to '], ['⇒', '\\Rightarrow '], ['∈', '\\in '], ['ℝ', '\\mathbb{R}'], ['°', '^{\\circ}'], ['∠', '\\angle '], ['vec', '\\vec{}'], ['( )', '\\left( \\right)'], ['matrix', '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}'],
  ['cases', 'f(x)=\\begin{cases} x & x \\ge 0 \\\\ -x & x < 0 \\end{cases}'], ['sin', '\\sin '], ['log', '\\log '], ['quadratic', 'x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}']];
let mathCtx = null, mathT = 0;
async function ensureMathJax() {
  if (!window.MathJax || !window.MathJax.startup) window.MathJax = { startup: { typeset: false }, svg: { fontCache: 'none' }, tex: { packages: { '[+]': ['ams'] } } };
  if (!window.MathJax.tex2svgPromise) await loadScript(CDN.mathjax);
  await window.MathJax.startup.promise;
}
async function texToImage(tex, px, color, display) {
  await ensureMathJax();
  const node = await MathJax.tex2svgPromise(tex, { display: !!display });
  const svg = node.querySelector('svg');
  const err = svg && svg.querySelector('[data-mml-node="merror"]');
  if (!svg || err) throw new Error('Formula problem: ' + ((err && (err.getAttribute('data-mjx-error') || err.textContent)) || 'check the LaTeX'));
  const ex = px * 0.45, w = parseFloat(svg.getAttribute('width')) * ex, hh = parseFloat(svg.getAttribute('height')) * ex;
  svg.setAttribute('width', w * 3); svg.setAttribute('height', hh * 3); svg.setAttribute('style', 'color:' + color);
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  await loadImage(src);
  return { src, w, h: hh, nw: w, tex, fpx: px, color, display: !!display };
}
async function recolorMath(it, color) {
  try { const r = await texToImage(it.tex, it.fpx || 26, color, it.display); const s = it.w / (it.nw || it.w); it.src = r.src; it.color = color; it.nw = r.w; it.w = r.w * s; it.h = r.h * s; endFast(); redraw(); dirty(); }
  catch (e) { toast(e.message); }
}
function openMath(it) {
  mathCtx = { item: it || null };
  $('dMathT').textContent = it ? 'Edit formula' : 'Add a formula';
  $('fx').value = it ? it.tex : ''; $('fsize').value = it ? String(it.fpx || 26) : '26';
  if (![...$('fsize').options].some(o => o.value === $('fsize').value)) $('fsize').value = '26';
  $('fcolor').value = it ? (it.color || '#111827') : st.color; $('fdisp').checked = it ? it.display !== false : true;
  $('dMath').showModal(); $('fx').focus(); mathPreview();
  ensureMathJax().then(mathPreview).catch(e => { $('fprev').innerHTML = ''; $('fprev').append(h('span', { class: 'bad', text: e.message })); });
}
function mathPreview() {
  clearTimeout(mathT);
  mathT = setTimeout(() => {
    const t = $('fx').value.trim(), box = $('fprev');
    if (!t) { box.innerHTML = '<span class="muted">Preview appears here</span>'; return; }
    if (!window.MathJax || !MathJax.tex2svg) { box.innerHTML = '<span class="muted">Loading the formula engine…</span>'; return; }
    try {
      const n = MathJax.tex2svg(stripMath(t), { display: $('fdisp').checked }), err = n.querySelector('[data-mml-node="merror"]');
      box.innerHTML = '';
      if (err) box.append(h('span', { class: 'bad', text: 'Problem: ' + (err.getAttribute('data-mjx-error') || err.textContent) }));
      else { const s = n.querySelector('svg'); s.style.fontSize = (+$('fsize').value) + 'px'; s.style.color = $('fcolor').value; box.append(s); }
    } catch (e) { box.textContent = e.message; }
  }, 160);
}
['fx', 'fsize', 'fcolor', 'fdisp'].forEach(id => $(id).addEventListener('input', mathPreview));
$('fdisp').addEventListener('change', mathPreview);
function insertAtCursor(ta, s) {
  const a = ta.selectionStart, b = ta.selectionEnd, v = ta.value;
  ta.value = v.slice(0, a) + s + v.slice(b);
  const i = s.indexOf('{}'), c = a + (i >= 0 ? i + 1 : s.length);
  ta.focus(); ta.setSelectionRange(c, c); ta.dispatchEvent(new Event('input'));
}
$('fx').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); $('dMath').close('ok'); } });
$('dMath').addEventListener('close', async () => {
  const o = mathCtx; mathCtx = null; if ($('dMath').returnValue !== 'ok' || !o) return;
  const t = stripMath($('fx').value); if (!t) return;
  try {
    const r = await texToImage(t, +$('fsize').value, $('fcolor').value, $('fdisp').checked);
    if (o.item) {
      const it = o.item, c = center(it), s = (it.w / (it.nw || it.w)) || 1; commit();
      Object.assign(it, r, { w: r.w * s, h: r.h * s }); it.x = c[0] - it.w / 2; it.y = c[1] - it.h / 2; buildProps(); endFast(); redraw();
    } else if (o.replace) { // a formula read from handwriting takes the handwriting's place
      const b = groupBox(o.replace), it = stamp(Object.assign({ k: 'image', kind: 'math', x: b.x0, y: b.y0, rot: 0 }, r));
      commit(); P().items = P().items.filter(i => !o.replace.includes(i)); P().items.push(it);
      setTool('select'); sel = [it]; buildProps(); endFast(); redraw();
    } else { const b = placeBox(r.w, r.h); addItem(Object.assign({ k: 'image', kind: 'math', x: b.x, y: b.y, rot: 0 }, r)); }
  } catch (e) { toast(e.message); }
});

/* ================= graph plotter ================= */
const MATHS = {};
Object.getOwnPropertyNames(Math).forEach(k => { MATHS[k] = Math[k]; });
Object.assign(MATHS, { pi: Math.PI, e: Math.E, ln: Math.log, log: Math.log10, sec: x => 1 / Math.cos(x), csc: x => 1 / Math.sin(x), cot: x => 1 / Math.tan(x), arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan });
const CONSTS = { x: 1, pi: 1, e: 1, PI: 1, E: 1 };
function compileFn(src) {
  const e = src.trim();
  if (!/^[\w\s.+\-*/^(),]*$/.test(e)) throw new Error('Only numbers, x, + - * / ^ ( ) and maths functions are allowed.');
  const toks = e.match(/\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|[A-Za-z_]\w*|\*\*|\S/g) || [];
  let out = '', prev = null;
  for (const t of toks) {
    const isNum = /^[\d.]/.test(t), isId = /^[A-Za-z_]/.test(t);
    if (isId && !Object.prototype.hasOwnProperty.call(MATHS, t) && t !== 'x') throw new Error('Unknown name "' + t + '"');
    const prevVal = prev && (/^[\d.]/.test(prev) || prev === ')' || CONSTS[prev]);
    if (prevVal && (isId || t === '(' || (isNum && prev === ')'))) out += '*';
    out += t === '^' ? '**' : t; out += ' '; prev = t;
  }
  // eslint-disable-next-line no-new-func
  const f = new Function('M', 'x', 'with(M){return (' + out + ');}');
  f(MATHS, 1.234);
  return x => f(MATHS, x);
}
function parseGraph(spec) {
  const items = [], colors = ['#2563eb', '#dc2626', '#16a34a', '#9333ea', '#ea580c', '#0891b2', '#db2777'];
  spec.fns.split('\n').map(s => s.trim()).filter(Boolean).forEach((line, i) => {
    const color = colors[i % colors.length]; let m;
    if ((m = line.match(/^\(\s*([^,]+),([^)]+)\)$/))) { items.push({ type: 'pt', x: compileFn(m[1])(0), y: compileFn(m[2])(0), color, label: line }); return; }
    if ((m = line.match(/^x\s*=\s*(.+)$/i))) { items.push({ type: 'vx', x: compileFn(m[1])(0), color, label: line }); return; }
    const body = line.replace(/^y\s*=\s*/i, '').replace(/^f\s*\(\s*x\s*\)\s*=\s*/i, '');
    items.push({ type: 'fn', f: compileFn(body), color, label: 'y = ' + body });
  });
  return items;
}
function niceStep(r) { const p = Math.pow(10, Math.floor(Math.log10(r))), n = r / p; return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * p; }
function fmtN(v, step) { const d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9)); return (Math.abs(v) < step / 1e6 ? 0 : v).toFixed(d); }
function renderGraph(spec, scale) {
  const W = 640, H = 440, items = parseGraph(spec);
  let x0 = +spec.x0, x1 = +spec.x1; if (!(x1 > x0)) { x0 = -10; x1 = 10; }
  let y0 = spec.y0 === '' || spec.y0 == null ? NaN : +spec.y0, y1 = spec.y1 === '' || spec.y1 == null ? NaN : +spec.y1;
  if (!(y1 > y0)) {
    const vals = [];
    items.forEach(it => {
      if (it.type === 'fn') for (let i = 0; i <= 300; i++) { const v = it.f(x0 + (x1 - x0) * i / 300); if (isFinite(v)) vals.push(v); }
      if (it.type === 'pt') vals.push(it.y);
    });
    vals.sort((a, b) => a - b);
    if (vals.length) { y0 = vals[Math.floor(vals.length * 0.03)]; y1 = vals[Math.ceil(vals.length * 0.97) - 1]; } else { y0 = -10; y1 = 10; }
    if (y1 - y0 < 1e-9) { y0 -= 1; y1 += 1; }
    const pad = (y1 - y0) * 0.12; y0 -= pad; y1 += pad;
    if (y0 > 0 && y0 < (y1 - y0) * 0.3) y0 = -(y1 - y0) * 0.05;
    if (y1 < 0 && -y1 < (y1 - y0) * 0.3) y1 = (y1 - y0) * 0.05;
  }
  const c = document.createElement('canvas'); c.width = W * scale; c.height = H * scale;
  const g = c.getContext('2d'); g.scale(scale, scale);
  const X = v => (v - x0) / (x1 - x0) * W, Y = v => H - (v - y0) / (y1 - y0) * H;
  if (!spec.trans) { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); }
  const sx = niceStep((x1 - x0) / 10), sy = niceStep((y1 - y0) / 8);
  const ax = clamp(Y(0), 0, H), ay = clamp(X(0), 0, W);
  if (spec.grid) {
    g.lineWidth = 1; g.strokeStyle = '#e3e8f0'; g.beginPath();
    for (let v = Math.ceil(x0 / sx) * sx; v <= x1; v += sx) { g.moveTo(X(v), 0); g.lineTo(X(v), H); }
    for (let v = Math.ceil(y0 / sy) * sy; v <= y1; v += sy) { g.moveTo(0, Y(v)); g.lineTo(W, Y(v)); }
    g.stroke();
  }
  g.strokeStyle = '#1f2937'; g.fillStyle = '#1f2937'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, ax); g.lineTo(W, ax); g.moveTo(ay, 0); g.lineTo(ay, H); g.stroke();
  arrowHead(g, [W - 10, ax], [W, ax], 2.2); arrowHead(g, [ay, 10], [ay, 0], 2.2);
  g.font = '11px system-ui,sans-serif'; g.textBaseline = 'top'; g.textAlign = 'center';
  for (let v = Math.ceil(x0 / sx) * sx; v <= x1; v += sx) { if (Math.abs(v) < sx / 2) continue; const px = X(v); if (px < 12 || px > W - 12) continue; g.beginPath(); g.moveTo(px, ax - 3); g.lineTo(px, ax + 3); g.stroke(); g.fillText(fmtN(v, sx), px, ax + 5 > H - 14 ? ax - 16 : ax + 5); }
  g.textAlign = 'right'; g.textBaseline = 'middle';
  for (let v = Math.ceil(y0 / sy) * sy; v <= y1; v += sy) { if (Math.abs(v) < sy / 2) continue; const py = Y(v); if (py < 10 || py > H - 10) continue; g.beginPath(); g.moveTo(ay - 3, py); g.lineTo(ay + 3, py); g.stroke(); g.fillText(fmtN(v, sy), ay - 6 < 24 ? ay + 30 : ay - 6, py); }
  g.font = 'italic 15px Georgia,serif'; g.textAlign = 'left'; g.fillText('x', W - 14, ax - 12); g.fillText('y', ay + 8, 10);
  items.forEach(it => {
    g.strokeStyle = g.fillStyle = it.color; g.lineWidth = 2.4; g.lineJoin = 'round';
    if (it.type === 'vx') { g.setLineDash([6, 4]); g.beginPath(); g.moveTo(X(it.x), 0); g.lineTo(X(it.x), H); g.stroke(); g.setLineDash([]); return; }
    if (it.type === 'pt') { g.beginPath(); g.arc(X(it.x), Y(it.y), 4.5, 0, TAU); g.fill(); g.font = '12px system-ui,sans-serif'; g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText(it.label, X(it.x) + 7, Y(it.y) - 3); return; }
    g.beginPath(); let pen = false, py = 0; const N = W * 2;
    for (let i = 0; i <= N; i++) {
      const x = x0 + (x1 - x0) * i / N, y = it.f(x);
      if (!isFinite(y)) { pen = false; continue; }
      const sxp = X(x), syp = Y(y);
      if (pen && Math.abs(syp - py) > H * 1.2) pen = false;
      if (syp < -H * 3 || syp > H * 4) { pen = false; py = syp; continue; }
      pen ? g.lineTo(sxp, syp) : g.moveTo(sxp, syp); pen = true; py = syp;
    }
    g.stroke();
  });
  if (spec.legend) {
    const fl = items.filter(i => i.type !== 'pt'); if (fl.length) {
      g.font = '13px system-ui,sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left';
      const wd = Math.max(...fl.map(i => g.measureText(i.label).width)) + 40, hh = fl.length * 20 + 10;
      g.fillStyle = 'rgba(255,255,255,.88)'; g.strokeStyle = '#d0d7e2'; g.lineWidth = 1; g.fillRect(8, 8, wd, hh); g.strokeRect(8, 8, wd, hh);
      fl.forEach((it, i) => { g.strokeStyle = it.color; g.lineWidth = 3; g.setLineDash(it.type === 'vx' ? [6, 4] : []); g.beginPath(); g.moveTo(16, 23 + i * 20); g.lineTo(36, 23 + i * 20); g.stroke(); g.fillStyle = '#1f2937'; g.fillText(it.label, 42, 23 + i * 20); });
      g.setLineDash([]);
    }
  }
  return c;
}
let graphCtx = null, graphT = 0;
function graphSpec() { return { fns: $('gfn').value, x0: $('gx0').value, x1: $('gx1').value, y0: $('gy0').value, y1: $('gy1').value, grid: $('ggrid').checked, trans: $('gtrans').checked, legend: $('gleg').checked }; }
function openGraph(it) {
  graphCtx = { item: it || null }; const s = it && it.spec;
  $('dGraphT').textContent = it ? 'Edit graph' : 'Plot a graph';
  if (s) { $('gfn').value = s.fns; $('gx0').value = s.x0; $('gx1').value = s.x1; $('gy0').value = s.y0; $('gy1').value = s.y1; $('ggrid').checked = s.grid; $('gtrans').checked = s.trans; $('gleg').checked = s.legend !== false; }
  $('dGraph').showModal(); graphPreview();
}
function graphPreview() {
  clearTimeout(graphT);
  graphT = setTimeout(() => {
    const pc = $('gprev'), g = pc.getContext('2d');
    try { const c = renderGraph(graphSpec(), 1); g.clearRect(0, 0, pc.width, pc.height); g.drawImage(c, 0, 0); $('gerr').textContent = ''; $('gok').disabled = false; }
    catch (e) { $('gerr').textContent = e.message; $('gok').disabled = true; }
  }, 150);
}
['gfn', 'gx0', 'gx1', 'gy0', 'gy1', 'ggrid', 'gtrans', 'gleg'].forEach(id => $(id).addEventListener('input', graphPreview));
$('dGraph').addEventListener('close', () => {
  const o = graphCtx; graphCtx = null; if ($('dGraph').returnValue !== 'ok' || !o) return;
  try {
    const spec = graphSpec(), src = renderGraph(spec, 2).toDataURL('image/png'), w = 480, hh = 330;
    if (o.item) { commit(); Object.assign(o.item, { src, spec }); buildProps(); endFast(); redraw(); }
    else { const b = placeBox(w, hh); addItem({ k: 'image', kind: 'graph', src, spec, x: b.x, y: b.y, w, h: hh, rot: 0, nw: w }); }
  } catch (e) { toast(e.message); }
});

/* ================= crop ================= */
// A big, sharp crop view with zoom and pan, eight handles, exact numbers, arrow-key nudging and a magnifier.
let crop = null;
const CROP_MIN = 8, CROP_ZMIN = 0.03, CROP_ZMAX = 24;
const natW = p => p.naturalWidth || p.width, natH = p => p.naturalHeight || p.height;
function cropLayout() { // the canvas has one pixel per screen pixel, so it stays sharp on high-density screens
  const c = $('ccv'), v = $('cview'), dpr = Math.min(3, window.devicePixelRatio || 1);
  crop.cw = Math.max(80, v.clientWidth); crop.ch = Math.max(80, v.clientHeight); crop.dpr = dpr;
  c.width = Math.round(crop.cw * dpr); c.height = Math.round(crop.ch * dpr);
}
function cropClampView() {
  const k = crop, mx = Math.min(80, k.cw / 3), my = Math.min(80, k.ch / 3), w = k.nw * k.z, h = k.nh * k.z;
  k.ox = clamp(k.ox, mx - w, k.cw - mx); k.oy = clamp(k.oy, my - h, k.ch - my);
}
function cropFit(box) { // fit the whole picture, or a region of it, in the view
  const k = crop, r = box || { x: 0, y: 0, w: k.nw, h: k.nh }, pad = box ? 48 : 14;
  let z = Math.min((k.cw - pad * 2) / r.w, (k.ch - pad * 2) / r.h);
  k.z = clamp(box ? z : Math.min(z, 3), CROP_ZMIN, CROP_ZMAX);
  k.ox = k.cw / 2 - (r.x + r.w / 2) * k.z; k.oy = k.ch / 2 - (r.y + r.h / 2) * k.z; cropClampView();
}
function cropZoomAt(z2, sx, sy) { // zoom, keeping the point under (sx, sy) still
  const k = crop; z2 = clamp(z2, CROP_ZMIN, CROP_ZMAX);
  const ix = (sx - k.ox) / k.z, iy = (sy - k.oy) / k.z; k.z = z2; k.ox = sx - ix * z2; k.oy = sy - iy * z2; cropClampView();
}
function cropSource() { // when zoomed out a lot, draw from a pre-shrunk copy so thin lines and text stay crisp
  const k = crop, need = k.z * k.dpr, n = need >= 1 ? 0 : Math.min(6, Math.floor(Math.log2(1 / need)));
  for (let i = k.mips.length; i <= n; i++) {
    const p = k.mips[i - 1], c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(natW(p) / 2)); c.height = Math.max(1, Math.ceil(natH(p) / 2));
    const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(p, 0, 0, c.width, c.height); k.mips[i] = c;
  }
  return k.mips[n];
}
function cropHandles() {
  const k = crop, r = k.r, z = k.z, x0 = k.ox + r.x * z, y0 = k.oy + r.y * z, x1 = x0 + r.w * z, y1 = y0 + r.h * z, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const hs = { tl: [x0, y0], tr: [x1, y0], bl: [x0, y1], br: [x1, y1] };
  if (x1 - x0 > 56) { hs.t = [mx, y0]; hs.b = [mx, y1]; }
  if (y1 - y0 > 56) { hs.l = [x0, my]; hs.r = [x1, my]; }
  return hs;
}
function cropHandleAt(sp) {
  let best = null, bd = crop.touch ? 24 : 14;
  for (const [n, p] of Object.entries(cropHandles())) { const d = Math.hypot(p[0] - sp[0], p[1] - sp[1]); if (d < bd) { bd = d; best = n; } }
  return best;
}
function drawCrop() {
  const c = $('ccv'), g = c.getContext('2d'), k = crop, { z, ox, oy, dpr, r, cw, ch } = k;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#20242c'; g.fillRect(0, 0, c.width, c.height);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.imageSmoothingEnabled = z * dpr < 3; g.imageSmoothingQuality = 'high'; // show real pixels when zoomed right in
  g.drawImage(cropSource(), ox, oy, k.nw * z, k.nh * z);
  const x = ox + r.x * z, y = oy + r.y * z, w = r.w * z, hh = r.h * z;
  g.fillStyle = 'rgba(0,0,0,.58)'; g.beginPath(); g.rect(0, 0, cw, ch); g.rect(x, y, w, hh); g.fill('evenodd');
  g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.55)'; g.strokeRect(x, y, w, hh); g.lineWidth = 1.5; g.strokeStyle = '#fff'; g.strokeRect(x, y, w, hh);
  g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,.45)'; g.beginPath();
  for (let i = 1; i < 3; i++) { g.moveTo(x + w * i / 3, y); g.lineTo(x + w * i / 3, y + hh); g.moveTo(x, y + hh * i / 3); g.lineTo(x + w, y + hh * i / 3); }
  g.stroke();
  for (const [, p] of Object.entries(cropHandles())) { g.fillStyle = '#fff'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1; g.beginPath(); g.rect(p[0] - 6, p[1] - 6, 12, 12); g.fill(); g.stroke(); }
  // size label
  const lab = Math.round(r.w) + ' × ' + Math.round(r.h) + ' px'; g.font = '600 12px system-ui,sans-serif';
  const lw = g.measureText(lab).width + 14, lx = clamp(x, 4, cw - lw - 4), ly = y > 30 ? y - 26 : y + hh + 6;
  g.fillStyle = 'rgba(15,23,42,.88)'; g.beginPath(); rrPath(g, lx, clamp(ly, 4, ch - 26), lw, 22, 6); g.fill(); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(lab, lx + 7, clamp(ly, 4, ch - 26) + 11);
  // magnifier while dragging, so the exact pixel being placed is visible
  if (k.d && k.d.focus && k.d.m !== 'pan' && k.d.m !== 'pinch') {
    const S = 140, f = k.d.focus, left = k.d.sp && k.d.sp[0] < cw / 2 && k.d.sp[1] < ch / 2 ? cw - S - 10 : 10, top = 10, span = S / 5; // 5x
    g.save(); g.beginPath(); g.rect(left, top, S, S); g.clip(); g.fillStyle = '#20242c'; g.fillRect(left, top, S, S); g.imageSmoothingEnabled = false;
    g.drawImage(k.im, f[0] - span / 2, f[1] - span / 2, span, span, left, top, S, S);
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1; g.beginPath(); g.moveTo(left + S / 2, top); g.lineTo(left + S / 2, top + S); g.moveTo(left, top + S / 2); g.lineTo(left + S, top + S / 2); g.stroke(); g.restore();
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(left, top, S, S);
  }
  $('cZoomLbl').textContent = Math.round(z * 100) + '%';
}
function cropFields() { const r = crop.r; $('cX').value = Math.round(r.x); $('cY').value = Math.round(r.y); $('cW').value = Math.round(r.w); $('cH').value = Math.round(r.h); }
function cropRedraw() { cropFields(); drawCrop(); }
function openCrop(it) {
  const im = getImg(it.src); if (!im) { toast('The picture is still loading.'); return; }
  const nw = natW(im), nh = natH(im);
  crop = { it, im, nw, nh, r: it.crop ? Object.assign({}, it.crop) : { x: 0, y: 0, w: nw, h: nh }, asp: 0, z: 1, ox: 0, oy: 0, mips: [im], ptrs: new Map(), d: null, space: false, hand: false, touch: false, dpr: 1, cw: 100, ch: 100 };
  $('casp').value = '0'; $('cHand').setAttribute('aria-pressed', 'false');
  $('dCrop').showModal(); cropLayout(); cropFit(); cropRedraw(); $('ccv').focus({ preventScroll: true }); updCropCursor();
}
function cropScreen(e) { const b = $('ccv').getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
function cropImg(sp) { return [(sp[0] - crop.ox) / crop.z, (sp[1] - crop.oy) / crop.z]; }
function fixCrop(r, anchor) {
  const { nw, nh, asp } = crop;
  r.w = Math.max(CROP_MIN, r.w); r.h = Math.max(CROP_MIN, r.h);
  if (asp) { if (r.w / r.h > asp) r.w = r.h * asp; else r.h = r.w / asp; }
  if (anchor) { if (anchor[0] > r.x) r.x = anchor[0] - r.w; if (anchor[1] > r.y) r.y = anchor[1] - r.h; }
  r.w = Math.min(r.w, nw); r.h = Math.min(r.h, nh);
  r.x = clamp(r.x, 0, nw - r.w); r.y = clamp(r.y, 0, nh - r.h);
}
function cropResize(h, p, o) { // drag one of the eight handles; the opposite side stays put
  const k = crop; let x0 = o.x, y0 = o.y, x1 = o.x + o.w, y1 = o.y + o.h;
  const px = clamp(p[0], 0, k.nw), py = clamp(p[1], 0, k.nh);
  if (h.includes('l')) x0 = Math.min(px, x1 - CROP_MIN); if (h.includes('r')) x1 = Math.max(px, x0 + CROP_MIN);
  if (h.includes('t')) y0 = Math.min(py, y1 - CROP_MIN); if (h.includes('b')) y1 = Math.max(py, y0 + CROP_MIN);
  let r = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; const asp = k.asp;
  if (asp) {
    if (h.length === 2) {
      const ax = h.includes('l') ? x1 : x0, ay = h.includes('t') ? y1 : y0; let w = r.w, hh = r.h;
      if (w / hh > asp) w = hh * asp; else hh = w / asp;
      const f = Math.min(1, (h.includes('l') ? ax : k.nw - ax) / w, (h.includes('t') ? ay : k.nh - ay) / hh); w *= f; hh *= f;
      r = { x: h.includes('l') ? ax - w : ax, y: h.includes('t') ? ay - hh : ay, w, h: hh };
    } else if (h === 'l' || h === 'r') {
      const cy = o.y + o.h / 2; let hh = Math.min(r.w / asp, 2 * Math.min(cy, k.nh - cy)); const w = hh * asp;
      r = { x: h === 'l' ? x1 - w : x0, y: cy - hh / 2, w, h: hh };
    } else {
      const cx = o.x + o.w / 2; let w = Math.min(r.h * asp, 2 * Math.min(cx, k.nw - cx)); const hh = w / asp;
      r = { x: cx - w / 2, y: h === 't' ? y1 - hh : y0, w, h: hh };
    }
  }
  return r;
}
const CUR = { tl: 'nwse-resize', br: 'nwse-resize', tr: 'nesw-resize', bl: 'nesw-resize', t: 'ns-resize', b: 'ns-resize', l: 'ew-resize', r: 'ew-resize' };
function updCropCursor(sp) {
  const c = $('ccv'); if (!crop) return;
  if (crop.d && crop.d.m === 'pan') { c.style.cursor = 'grabbing'; return; }
  if (crop.space || crop.hand) { c.style.cursor = 'grab'; return; }
  if (!sp) { c.style.cursor = 'crosshair'; return; }
  const h = cropHandleAt(sp), p = cropImg(sp), r = crop.r;
  c.style.cursor = h ? CUR[h] : (p[0] > r.x && p[0] < r.x + r.w && p[1] > r.y && p[1] < r.y + r.h ? 'move' : 'crosshair');
}
$('ccv').addEventListener('pointerdown', e => {
  if (!crop) return; const c = $('ccv'); c.focus({ preventScroll: true });
  try { c.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
  if (e.pointerType === 'touch') crop.touch = true;
  const sp = cropScreen(e); crop.ptrs.set(e.pointerId, sp);
  if (crop.ptrs.size === 2) { const [a, b] = [...crop.ptrs.values()]; crop.d = { m: 'pinch', dist: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z: crop.z, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ox: crop.ox, oy: crop.oy }; return; }
  if (e.button === 1 || crop.space || crop.hand) { e.preventDefault(); crop.d = { m: 'pan', s0: sp, ox: crop.ox, oy: crop.oy }; updCropCursor(); return; }
  const h = cropHandleAt(sp), p = cropImg(sp), r = crop.r;
  if (h) crop.d = { m: 'handle', h, o: Object.assign({}, r), focus: p, sp };
  else if (p[0] > r.x && p[0] < r.x + r.w && p[1] > r.y && p[1] < r.y + r.h) crop.d = { m: 'move', p, o: Object.assign({}, r), sp };
  else { const a = [clamp(p[0], 0, crop.nw), clamp(p[1], 0, crop.nh)]; crop.d = { m: 'new', anchor: a, focus: a, sp }; }
});
$('ccv').addEventListener('pointermove', e => {
  if (!crop) return; const sp = cropScreen(e);
  if (crop.ptrs.has(e.pointerId)) crop.ptrs.set(e.pointerId, sp);
  const d = crop.d;
  if (!d) { updCropCursor(sp); return; }
  if (d.m === 'pinch') {
    if (crop.ptrs.size < 2) return;
    const [a, b] = [...crop.ptrs.values()], dist = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    crop.z = clamp(d.z * dist / d.dist, CROP_ZMIN, CROP_ZMAX);
    const ix = (d.mid[0] - d.ox) / d.z, iy = (d.mid[1] - d.oy) / d.z; crop.ox = mid[0] - ix * crop.z; crop.oy = mid[1] - iy * crop.z; cropClampView(); drawCrop(); return;
  }
  if (d.m === 'pan') { crop.ox = d.ox + sp[0] - d.s0[0]; crop.oy = d.oy + sp[1] - d.s0[1]; cropClampView(); drawCrop(); return; }
  const p = cropImg(sp); d.sp = sp;
  if (d.m === 'move') { crop.r.x = d.o.x + p[0] - d.p[0]; crop.r.y = d.o.y + p[1] - d.p[1]; fixCrop(crop.r); }
  else if (d.m === 'handle') { crop.r = cropResize(d.h, p, d.o); fixCrop(crop.r); d.focus = [clamp(p[0], 0, crop.nw), clamp(p[1], 0, crop.nh)]; }
  else { const a = d.anchor, x = clamp(p[0], 0, crop.nw), y = clamp(p[1], 0, crop.nh); crop.r = { x: Math.min(a[0], x), y: Math.min(a[1], y), w: Math.abs(x - a[0]), h: Math.abs(y - a[1]) }; fixCrop(crop.r, a); d.focus = [x, y]; }
  cropRedraw();
});
const cropEnd = e => { if (!crop) return; crop.ptrs.delete(e.pointerId); if (crop.ptrs.size < 2 && crop.d && crop.d.m === 'pinch') crop.d = null; else if (!crop.ptrs.size) crop.d = null; drawCrop(); updCropCursor(cropScreen(e)); };
$('ccv').addEventListener('pointerup', cropEnd);
$('ccv').addEventListener('pointercancel', cropEnd);
$('ccv').addEventListener('wheel', e => { // scroll to zoom where the pointer is
  if (!crop) return; e.preventDefault();
  const sp = cropScreen(e); cropZoomAt(crop.z * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), sp[0], sp[1]); drawCrop();
}, { passive: false });
const cropStep = f => { cropZoomAt(crop.z * f, crop.cw / 2, crop.ch / 2); drawCrop(); };
$('cZoomIn').onclick = () => cropStep(1.25);
$('cZoomOut').onclick = () => cropStep(0.8);
$('cFit').onclick = () => { cropFit(); drawCrop(); };
$('cActual').onclick = () => { cropZoomAt(1, crop.cw / 2, crop.ch / 2); drawCrop(); };
$('cToSel').onclick = () => { cropFit(crop.r); drawCrop(); };
$('cHand').onclick = () => { crop.hand = !crop.hand; $('cHand').setAttribute('aria-pressed', crop.hand); updCropCursor(); };
['cX', 'cY', 'cW', 'cH'].forEach(id => { $(id).onchange = () => { // type exact numbers
  const r = { x: +$('cX').value || 0, y: +$('cY').value || 0, w: +$('cW').value || CROP_MIN, h: +$('cH').value || CROP_MIN };
  if (crop.asp) { if (id === 'cW') r.h = r.w / crop.asp; else if (id === 'cH') r.w = r.h * crop.asp; }
  fixCrop(r); crop.r = r; cropRedraw();
}; });
$('dCrop').addEventListener('keydown', e => {
  if (!crop) return; const tag = e.target.tagName;
  if (e.key === ' ' && e.target === $('ccv')) { e.preventDefault(); if (!crop.space) { crop.space = true; updCropCursor(); } return; }
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
  if (e.key === '+' || e.key === '=') { e.preventDefault(); cropStep(1.25); return; }
  if (e.key === '-') { e.preventDefault(); cropStep(0.8); return; }
  if (e.key === '0') { e.preventDefault(); cropFit(); drawCrop(); return; }
  if (e.key.startsWith('Arrow')) { // nudge the box one pixel (Shift: ten); Alt changes its size instead
    e.preventDefault(); const st = e.shiftKey ? 10 : 1, dx = e.key === 'ArrowLeft' ? -st : e.key === 'ArrowRight' ? st : 0, dy = e.key === 'ArrowUp' ? -st : e.key === 'ArrowDown' ? st : 0, r = crop.r;
    if (e.altKey) { r.w += dx; r.h += dy; if (crop.asp) { if (dx) r.h = r.w / crop.asp; else r.w = r.h * crop.asp; } fixCrop(r); } else { r.x += dx; r.y += dy; fixCrop(r); }
    cropRedraw();
  }
});
$('dCrop').addEventListener('keyup', e => { if (crop && e.key === ' ') { crop.space = false; updCropCursor(); } });
window.addEventListener('resize', () => { if (crop && $('dCrop').open) { cropLayout(); cropClampView(); drawCrop(); } });
$('casp').onchange = () => { crop.asp = +$('casp').value; const r = crop.r; fixCrop(r, [r.x, r.y]); fixCrop(r); cropRedraw(); };
$('creset').onclick = () => { crop.asp = 0; $('casp').value = '0'; crop.r = { x: 0, y: 0, w: crop.nw, h: crop.nh }; cropFit(); cropRedraw(); };
$('dCrop').addEventListener('close', () => {
  const c = crop; crop = null; if ($('dCrop').returnValue !== 'ok' || !c) return;
  const it = c.it, old = it.crop || { x: 0, y: 0, w: c.nw, h: c.nh }, r = c.r, sc = it.w / old.w;
  commit();
  const full = r.x < 1 && r.y < 1 && r.w > c.nw - 1 && r.h > c.nh - 1;
  it.crop = full ? null : { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) };
  it.x += (r.x - old.x) * sc; it.y += (r.y - old.y) * sc; it.w = r.w * sc; it.h = r.h * sc;
  buildProps(); endFast(); redraw();
});
