/* ================= drawing items ================= */
function rrPath(g, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function drawItem(g, it) {
  g.save();
  if (it.rot) { const c = center(it); g.translate(c[0], c[1]); g.rotate(it.rot); g.translate(-c[0], -c[1]); }
  if ((it.flipH || it.flipV) && (it.k === 'image' || (it.k === 'shape' && !LINEY[it.shape]))) {
    const c = center(it); g.translate(c[0], c[1]); g.scale(it.flipH ? -1 : 1, it.flipV ? -1 : 1); g.translate(-c[0], -c[1]);
  }
  if (it.k === 'stroke') drawStroke(g, it);
  else if (it.k === 'shape') drawShape(g, it);
  else if (it.k === 'text') drawText(g, it);
  else if (it.k === 'image') drawImg(g, it);
  else if (it.k === 'table') drawTable(g, it);
  else if (it.k === 'tape') drawTape(g, it);
  else if (it.k === 'badge') drawBadge(g, it);
  g.restore();
}
/* numbering markers: 1, 2, 3 / A, B, C / i, ii, iii … */
function numLabel(style, n) {
  n = Math.max(1, Math.floor(n) || 1);
  if (style === 'A' || style === 'a') { let s = '', k = n; while (k > 0) { k--; s = String.fromCharCode(65 + k % 26) + s; k = Math.floor(k / 26); } return style === 'a' ? s.toLowerCase() : s; }
  if (style === 'i') { const R = [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]; let s = '', k = n; for (const [v, r] of R) while (k >= v) { s += r; k -= v; } return s; }
  if (style === 'q') return 'Q' + n;
  if (style === 'step') return 'Step ' + n;
  return String(n);
}
const badgeMeasure = document.createElement('canvas').getContext('2d');
function badgeFont(it) { return '700 ' + Math.round(it.h * (it.bs === 'plain' ? 0.78 : 0.56)) + 'px system-ui,sans-serif'; }
function sizeBadge(it, d) { // keep the centre, set height d and fit the width to the label
  const cx = it.x + it.w / 2, cy = it.y + it.h / 2; it.h = d;
  badgeMeasure.font = badgeFont(it);
  const tw = badgeMeasure.measureText(it.label || '').width;
  it.w = Math.max(d, tw + d * (it.bs === 'plain' ? 0.2 : 0.62));
  it.x = cx - it.w / 2; it.y = cy - it.h / 2;
}
function lightColor(c) { const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (!m) return false; const v = parseInt(m[1], 16); return (0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) > 170; }
function drawBadge(g, it) {
  const { x, y, w, h } = it, c = it.color || '#2563eb';
  g.globalAlpha = aMul; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = badgeFont(it);
  if (it.bs === 'plain') { g.fillStyle = c; g.fillText(it.label, x + w / 2, y + h / 2 + h * 0.04); g.textAlign = 'left'; return; }
  g.fillStyle = c; g.beginPath();
  if (it.bs === 'square') rrPath(g, x, y, w, h, h * 0.18); else rrPath(g, x, y, w, h, h / 2);
  g.fill();
  g.fillStyle = lightColor(c) ? '#111827' : '#ffffff';
  g.fillText(it.label, x + w / 2, y + h / 2 + h * 0.04); g.textAlign = 'left';
}
function drawTape(g, it) {
  const { x, y, w, h } = it, c = it.color || '#f59e0b';
  g.globalAlpha = aMul;
  if (it.open) { // revealed: just a faint outline so you know where it was
    g.fillStyle = c; g.globalAlpha = 0.08 * aMul; g.fillRect(x, y, w, h);
    g.globalAlpha = aMul; g.strokeStyle = c; g.lineWidth = 1.5; g.setLineDash([6, 4]); g.strokeRect(x, y, w, h); g.setLineDash([]);
    return;
  }
  g.fillStyle = c; g.beginPath(); rrPath(g, x, y, w, h, 3); g.fill();
  g.save(); g.clip(); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 6; g.beginPath();
  for (let d = -h; d < w; d += 16) { g.moveTo(x + d, y + h); g.lineTo(x + d + h, y); }
  g.stroke(); g.restore();
  if (w > 70 && h > 18) { g.fillStyle = 'rgba(255,255,255,.9)'; g.font = '600 ' + Math.min(14, h * 0.5) + 'px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('tap to reveal', x + w / 2, y + h / 2); g.textAlign = 'left'; }
}
function drawStroke(g, it) {
  const p = spts(it); if (!p.length) return;
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (it.erase) { g.globalCompositeOperation = 'destination-out'; g.strokeStyle = g.fillStyle = '#000'; }
  else {
    g.strokeStyle = g.fillStyle = it.color;
    if (it.hl) { g.globalAlpha = 0.38 * aMul; g.globalCompositeOperation = 'multiply'; }
    else g.globalAlpha = (it.alpha == null ? 100 : it.alpha) / 100 * aMul;
  }
  const w = it.size;
  if (p.length === 1 || (p.length === 2 && dist(p[0], p[1]) < 0.5)) {
    g.beginPath(); g.arc(p[0][0], p[0][1], w * (it.var ? (p[0][2] || 1) : 1) / 2, 0, TAU); g.fill(); return;
  }
  if (it.var) {
    for (let i = 1; i < p.length; i++) {
      g.lineWidth = Math.max(0.3, w * ((p[i - 1][2] || 1) + (p[i][2] || 1)) / 2);
      g.beginPath(); g.moveTo(p[i - 1][0], p[i - 1][1]); g.lineTo(p[i][0], p[i][1]); g.stroke();
    }
    return;
  }
  g.lineWidth = w; g.beginPath(); g.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
  g.lineTo(p[p.length - 1][0], p[p.length - 1][1]); g.stroke();
}
function arrowHead(g, a, b, size) {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.max(9, size * 3.6);
  g.beginPath(); g.moveTo(b[0], b[1]);
  g.lineTo(b[0] - L * Math.cos(ang - 0.42), b[1] - L * Math.sin(ang - 0.42));
  g.lineTo(b[0] - L * Math.cos(ang + 0.42), b[1] - L * Math.sin(ang + 0.42));
  g.closePath(); g.fill();
}
function drawShape(g, it) {
  const { x, y, w, h } = it, s = it.shape;
  g.lineWidth = it.size; g.strokeStyle = g.fillStyle = it.color; g.lineJoin = 'round'; g.lineCap = 'round';
  g.globalAlpha = (it.alpha == null ? 100 : it.alpha) / 100 * aMul;
  if (it.dash) g.setLineDash([it.size * 3 + 2, it.size * 2 + 3]);
  if (LINEY[s]) {
    const [a, b] = lineEnds(it); const L = Math.max(9, it.size * 3.6) * 0.8;
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), len = dist(a, b);
    const tr = s !== 'line' && len > L ? L : 0, tl = s === 'darrow' && len > 2 * L ? L : 0;
    g.beginPath(); g.moveTo(a[0] + Math.cos(ang) * tl, a[1] + Math.sin(ang) * tl); g.lineTo(b[0] - Math.cos(ang) * tr, b[1] - Math.sin(ang) * tr); g.stroke();
    g.setLineDash([]);
    if (s !== 'line') arrowHead(g, a, b, it.size);
    if (s === 'darrow') arrowHead(g, b, a, it.size);
    return;
  }
  if (s === 'axes') {
    g.setLineDash([]);
    const cx = x + w / 2, cy = y + h / 2, L = Math.max(8, it.size * 3.5);
    g.beginPath(); g.moveTo(x, cy); g.lineTo(x + w - L * 0.7, cy); g.moveTo(cx, y + h); g.lineTo(cx, y + L * 0.7); g.stroke();
    arrowHead(g, [x, cy], [x + w, cy], it.size); arrowHead(g, [cx, y + h], [cx, y], it.size);
    const step = 5 * MM, tk = Math.max(3, it.size * 1.5);
    g.lineWidth = Math.max(1, it.size * 0.6); g.beginPath();
    for (let v = cx + step; v < x + w - L; v += step) { g.moveTo(v, cy - tk); g.lineTo(v, cy + tk); }
    for (let v = cx - step; v > x + 2; v -= step) { g.moveTo(v, cy - tk); g.lineTo(v, cy + tk); }
    for (let v = cy - step; v > y + L; v -= step) { g.moveTo(cx - tk, v); g.lineTo(cx + tk, v); }
    for (let v = cy + step; v < y + h - 2; v += step) { g.moveTo(cx - tk, v); g.lineTo(cx + tk, v); }
    g.stroke();
    g.font = 'italic ' + Math.max(12, it.size * 4 + 8) + 'px Georgia,serif'; g.textBaseline = 'alphabetic';
    g.fillText('x', x + w - 10, cy + tk + 18); g.fillText('y', cx + tk + 6, y + 14); g.fillText('0', cx - tk - 14, cy + tk + 16);
    return;
  }
  g.beginPath();
  if (s === 'rect') g.rect(x, y, w, h);
  else if (s === 'round') rrPath(g, x, y, w, h, Math.min(w, h) * 0.18);
  else if (s === 'ellipse') g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, TAU);
  else if (s === 'tri') { g.moveTo(x + w / 2, y); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); }
  else if (s === 'rtri') { g.moveTo(x, y); g.lineTo(x, y + h); g.lineTo(x + w, y + h); g.closePath(); }
  else if (s === 'diamond') { g.moveTo(x + w / 2, y); g.lineTo(x + w, y + h / 2); g.lineTo(x + w / 2, y + h); g.lineTo(x, y + h / 2); g.closePath(); }
  else if (s === 'star') {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 0.42 : 1;
      const px = x + w / 2 + Math.cos(a) * w / 2 * rr, py = y + h / 2 + Math.sin(a) * h / 2 * rr + h * 0.06;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.closePath();
  }
  if (it.fill && it.fill !== 'none') { g.save(); if (it.fill === 'light') g.globalAlpha *= 0.2; g.fill(); g.restore(); }
  g.stroke();
  if (s === 'rtri') { g.setLineDash([]); const m = Math.min(w, h, 60) * 0.18; g.lineWidth = Math.max(1, it.size * 0.7); g.beginPath(); g.moveTo(x, y + h - m); g.lineTo(x + m, y + h - m); g.lineTo(x + m, y + h); g.stroke(); }
}

/* text layout shared by text boxes and table cells */
function wrapLines(text, maxw) {
  const out = [];
  String(text).split('\n').forEach(par => {
    let line = '';
    par.split(' ').forEach(word => {
      while (mctx.measureText(word).width > maxw && word.length > 1) {
        let n = word.length; while (n > 1 && mctx.measureText((line ? line + ' ' : '') + word.slice(0, n)).width > maxw) n--;
        if (n <= 1 && line) { out.push(line); line = ''; continue; }
        out.push((line ? line + ' ' : '') + word.slice(0, n)); line = ''; word = word.slice(n);
      }
      const t = line ? line + ' ' + word : word;
      if (line && mctx.measureText(t).width > maxw) { out.push(line); line = word; } else line = t;
    });
    out.push(line);
  });
  return out;
}
function fontOf(it) { return (it.italic ? 'italic ' : '') + (it.bold ? '700 ' : '400 ') + it.size + 'px ' + (FONTS[it.font] || FONTS.sans)[1]; }
function hasBg(it) { return it.bg && it.bg !== 'none' && STICKY[it.bg]; }
function layText(it) {
  mctx.font = fontOf(it);
  const pad = hasBg(it) ? Math.round(it.size * 0.55) : 0;
  it.lines = wrapLines(it.text, Math.max(10, it.w - pad * 2)); it.pad = pad;
  it.h = it.lines.length * it.size * 1.3 + pad * 2;
}
function drawText(g, it) {
  layText(it); g.globalAlpha = aMul;
  if (hasBg(it)) {
    g.save(); g.shadowColor = 'rgba(0,0,0,.22)'; g.shadowBlur = 10; g.shadowOffsetY = 3;
    g.fillStyle = STICKY[it.bg][1]; g.beginPath(); rrPath(g, it.x, it.y, it.w, it.h, 4); g.fill(); g.restore();
  }
  g.fillStyle = it.color; g.font = fontOf(it); g.textBaseline = 'top';
  const lh = it.size * 1.3, pad = it.pad;
  g.textAlign = it.align || 'left';
  const tx = it.align === 'center' ? it.x + it.w / 2 : it.align === 'right' ? it.x + it.w - pad : it.x + pad;
  it.lines.forEach((l, i) => g.fillText(l, tx, it.y + pad + i * lh + it.size * 0.12));
  if (it.link || autoLink(it)) {
    g.strokeStyle = it.color; g.lineWidth = Math.max(1, it.size / 14); g.beginPath();
    it.lines.forEach((l, i) => {
      const lw = g.measureText(l).width, y = it.y + pad + i * lh + it.size * 1.12;
      const x0 = it.align === 'center' ? tx - lw / 2 : it.align === 'right' ? tx - lw : tx;
      g.moveTo(x0, y); g.lineTo(x0 + lw, y);
    });
    g.stroke();
  }
  g.textAlign = 'left';
}

/* tables */
function tableFont(it, head) { return (head ? '700 ' : '400 ') + it.size + 'px ' + (FONTS[it.font] || FONTS.sans)[1]; }
function layTable(it) {
  const pad = it.size * 0.45, lh = it.size * 1.3; let H = 0;
  it.cl = []; it.rh = []; it.pad = pad;
  for (let r = 0; r < it.rows; r++) {
    mctx.font = tableFont(it, r === 0 && it.head);
    const row = []; let mh = 1;
    for (let c = 0; c < it.cols; c++) {
      const lines = wrapLines(String((it.cells[r] && it.cells[r][c]) || ''), Math.max(4, it.cw[c] * it.w - 2 * pad));
      row.push(lines); mh = Math.max(mh, lines.length);
    }
    it.cl.push(row);
    const rh = Math.max(mh * lh + 2 * pad, it.minRow || 0); it.rh.push(rh); H += rh;
  }
  it.h = H;
}
function cellRect(it, r, c) {
  let x = it.x, y = it.y;
  for (let i = 0; i < c; i++) x += it.cw[i] * it.w;
  for (let i = 0; i < r; i++) y += it.rh[i];
  return { x, y, w: it.cw[c] * it.w, h: it.rh[r] };
}
function cellAt(it, p) {
  layTable(it); const q = toLocal(it, p);
  if (q[0] < it.x || q[0] > it.x + it.w || q[1] < it.y || q[1] > it.y + it.h) return null;
  let x = it.x, c = 0; while (c < it.cols - 1 && q[0] > x + it.cw[c] * it.w) { x += it.cw[c] * it.w; c++; }
  let y = it.y, r = 0; while (r < it.rows - 1 && q[1] > y + it.rh[r]) { y += it.rh[r]; r++; }
  return [r, c];
}
function drawTable(g, it) {
  layTable(it); g.globalAlpha = aMul;
  const lh = it.size * 1.3, pad = it.pad;
  g.fillStyle = '#ffffff'; g.fillRect(it.x, it.y, it.w, it.h);
  if (it.head && it.rh.length) { g.fillStyle = it.hbg || '#e6edfb'; g.fillRect(it.x, it.y, it.w, it.rh[0]); }
  g.textBaseline = 'top'; g.fillStyle = it.color;
  let y = it.y;
  for (let r = 0; r < it.rows; r++) {
    g.font = tableFont(it, r === 0 && it.head);
    let x = it.x;
    for (let c = 0; c < it.cols; c++) {
      if (!(it.editCell && it.editCell[0] === r && it.editCell[1] === c))
        it.cl[r][c].forEach((l, i) => g.fillText(l, x + pad, y + pad + i * lh + it.size * 0.12));
      x += it.cw[c] * it.w;
    }
    y += it.rh[r];
  }
  g.strokeStyle = it.bcolor || '#64748b'; g.lineWidth = 1; g.beginPath();
  y = it.y; for (let r = 1; r < it.rows; r++) { y += it.rh[r - 1]; g.moveTo(it.x, y); g.lineTo(it.x + it.w, y); }
  let x = it.x; for (let c = 1; c < it.cols; c++) { x += it.cw[c - 1] * it.w; g.moveTo(x, it.y); g.lineTo(x, it.y + it.h); }
  g.stroke(); g.lineWidth = 1.6; g.strokeRect(it.x, it.y, it.w, it.h);
}
function lay(it) { if (it.k === 'text') layText(it); else if (it.k === 'table') layTable(it); }

/* images: cache of decoded images and of cropped + filtered versions */
const imgCache = new Map(), procCache = new Map(), srcIds = new Map();
let srcN = 0;
function getImg(src) {
  let im = imgCache.get(src);
  if (!im) { im = new Image(); im.onload = () => { endFast(); redraw(); thumbSoon(); }; im.src = src; imgCache.set(src, im); }
  return im.complete && im.naturalWidth ? im : null;
}
function filterStr(fx) {
  if (!fx) return '';
  const a = [];
  if (fx.bright !== 100) a.push('brightness(' + fx.bright + '%)');
  if (fx.contrast !== 100) a.push('contrast(' + fx.contrast + '%)');
  if (fx.sat !== 100) a.push('saturate(' + fx.sat + '%)');
  if (fx.hue) a.push('hue-rotate(' + fx.hue + 'deg)');
  if (fx.gray) a.push('grayscale(' + fx.gray + '%)');
  if (fx.sepia) a.push('sepia(' + fx.sepia + '%)');
  if (fx.invert) a.push('invert(' + fx.invert + '%)');
  if (fx.blur) a.push('blur(' + fx.blur + 'px)');
  return a.join(' ');
}
function processed(it) {
  const im = getImg(it.src); if (!im) return null;
  const fx = it.fx ? Object.assign({}, FX0, it.fx) : null, cr = it.crop;
  const f = filterStr(fx), knock = fx && fx.knock > 0;
  if (!f && !knock && !cr) return im;
  if (!srcIds.has(it.src)) srcIds.set(it.src, ++srcN);
  const key = srcIds.get(it.src) + '|' + f + '|' + (knock ? fx.knock : 0) + '|' + (cr ? [cr.x, cr.y, cr.w, cr.h].join(',') : '');
  let c = procCache.get(key); if (c) return c;
  const sx = cr ? cr.x : 0, sy = cr ? cr.y : 0, sw = cr ? cr.w : im.naturalWidth, sh = cr ? cr.h : im.naturalHeight;
  c = document.createElement('canvas'); c.width = Math.max(1, Math.round(sw)); c.height = Math.max(1, Math.round(sh));
  const g = c.getContext('2d', { willReadFrequently: knock || (!FILTER_OK && !!f) });
  if (f && FILTER_OK) g.filter = f;
  g.drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height);
  g.filter = 'none';
  if ((f && !FILTER_OK) || knock) pixelOps(g, c, fx, f && !FILTER_OK, knock);
  if (procCache.size > 60) procCache.delete(procCache.keys().next().value);
  procCache.set(key, c); return c;
}
function pixelOps(g, c, fx, manual, knock) {
  let d; try { d = g.getImageData(0, 0, c.width, c.height); } catch (_) { return; }
  const a = d.data, br = fx.bright / 100, ct = fx.contrast / 100, sa = fx.sat / 100, gr = fx.gray / 100, se = fx.sepia / 100, iv = fx.invert / 100;
  const thr = 255 - fx.knock * 1.6, soft = 28;
  for (let i = 0; i < a.length; i += 4) {
    let r = a[i], gg = a[i + 1], b = a[i + 2];
    if (manual) {
      r *= br; gg *= br; b *= br;
      r = (r - 128) * ct + 128; gg = (gg - 128) * ct + 128; b = (b - 128) * ct + 128;
      let l = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
      r = l + (r - l) * sa; gg = l + (gg - l) * sa; b = l + (b - l) * sa;
      l = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
      r += (l - r) * gr; gg += (l - gg) * gr; b += (l - b) * gr;
      if (se) { const sr = r * .393 + gg * .769 + b * .189, sg = r * .349 + gg * .686 + b * .168, sb = r * .272 + gg * .534 + b * .131; r += (sr - r) * se; gg += (sg - gg) * se; b += (sb - b) * se; }
      if (iv) { r += (255 - 2 * r) * iv; gg += (255 - 2 * gg) * iv; b += (255 - 2 * b) * iv; }
      a[i] = r; a[i + 1] = gg; a[i + 2] = b;
    }
    if (knock) {
      const l = (a[i] + a[i + 1] + a[i + 2]) / 3;
      if (l >= thr) a[i + 3] = 0; else if (l > thr - soft) a[i + 3] = a[i + 3] * (thr - l) / soft;
    }
  }
  g.putImageData(d, 0, 0);
}
function drawImg(g, it) {
  const c = processed(it), { x, y, w, h } = it, rad = it.radius ? Math.min(w, h) * it.radius / 200 : 0;
  if (!c) { g.fillStyle = '#e5e7eb'; g.fillRect(x, y, w, h); return; }
  g.globalAlpha = ((it.fx && it.fx.opacity != null) ? it.fx.opacity : 100) / 100 * aMul;
  if (it.shadow) {
    g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 16; g.shadowOffsetY = 5; g.fillStyle = '#fff';
    g.beginPath(); rrPath(g, x, y, w, h, rad); g.fill(); g.restore();
  }
  if (rad) { g.save(); g.beginPath(); rrPath(g, x, y, w, h, rad); g.clip(); g.drawImage(c, x, y, w, h); g.restore(); }
  else g.drawImage(c, x, y, w, h);
  if (it.border) { g.lineWidth = it.border; g.strokeStyle = it.bcolor || '#111827'; g.beginPath(); rrPath(g, x, y, w, h, rad); g.stroke(); }
}

/* ================= paper (only the visible part is drawn) ================= */
function paintPaper(g, pg, k, v) {
  const pc = PCOLORS[pg.pcolor] || PCOLORS.white, dark = pc[2], W = pg.w, H = pg.h;
  const X0 = Math.max(0, v.x), Y0 = Math.max(0, v.y), X1 = Math.min(W, v.x + v.w), Y1 = Math.min(H, v.y + v.h);
  g.fillStyle = pc[1]; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  const minor = dark ? 'rgba(255,255,255,.10)' : '#dbe6f6', major = dark ? 'rgba(255,255,255,.22)' : '#a9c3e8';
  const red = dark ? 'rgba(255,120,120,.45)' : '#f0a3a3', hair = Math.max(0.6, 1 / k);
  const lines = (color, width, fn) => { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); fn(); g.stroke(); };
  const vl = (s, e, maj) => { for (let i = Math.max(0, Math.floor(X0 / s)); i * s <= X1; i++) if (!e || (i % e === 0) === maj) { g.moveTo(i * s, Y0); g.lineTo(i * s, Y1); } };
  const hl = (s, e, maj) => { for (let i = Math.max(0, Math.floor(Y0 / s)); i * s <= Y1; i++) if (!e || (i % e === 0) === maj) { g.moveTo(X0, i * s); g.lineTo(X1, i * s); } };
  const p = pg.paper;
  if (p === 'grid' || p === 'fine') {
    const s = p === 'grid' ? 5 * MM : 2 * MM, e = p === 'grid' ? 2 : 5;
    lines(minor, hair, () => { vl(s, e, false); hl(s, e, false); });
    lines(major, hair * 1.2, () => { vl(s, e, true); hl(s, e, true); });
  } else if (p === 'dots') {
    g.fillStyle = major; const s = 5 * MM, r = Math.max(0.9, 1.3 / Math.sqrt(k));
    for (let x = Math.max(1, Math.ceil(X0 / s)) * s; x < W && x <= X1 + s; x += s)
      for (let y = Math.max(1, Math.ceil(Y0 / s)) * s; y < H && y <= Y1 + s; y += s) g.fillRect(x - r, y - r, r * 2, r * 2);
  } else if (p === 'lined' || p === 'narrow' || p === 'cornell') {
    const s = (p === 'narrow' ? 6.5 : p === 'cornell' ? 7.5 : 8) * MM, top = (p === 'cornell' ? 30 : 25) * MM;
    const bottom = p === 'cornell' ? H - 50 * MM : H - 10 * MM;
    lines(major, hair * 1.1, () => { for (let i = Math.max(0, Math.floor((Y0 - top) / s)), y = top + i * s; y <= Math.min(bottom, Y1); i++, y = top + i * s) { g.moveTo(X0, y); g.lineTo(X1, y); } });
    if (p === 'cornell') {
      lines(red, Math.max(1, 1.4 / k), () => { const cx = W * 0.3; g.moveTo(cx, top - s); g.lineTo(cx, bottom); g.moveTo(0, top - s); g.lineTo(W, top - s); g.moveTo(0, bottom + s * 0.6); g.lineTo(W, bottom + s * 0.6); });
      g.fillStyle = dark ? 'rgba(255,255,255,.35)' : '#8aa2c4'; g.font = '600 ' + (3.4 * MM) + 'px system-ui,sans-serif'; g.textBaseline = 'alphabetic';
      g.fillText('Cues / questions', 6 * MM, top - s - 2 * MM); g.fillText('Notes', W * 0.3 + 5 * MM, top - s - 2 * MM); g.fillText('Summary', 6 * MM, bottom + s * 0.6 + 6 * MM);
    } else lines(red, Math.max(1, 1.4 / k), () => { g.moveTo(25 * MM, Y0); g.lineTo(25 * MM, Y1); });
  } else if (p === 'iso') {
    const s = 5 * MM, t = Math.tan(Math.PI / 6), dy = s / Math.cos(Math.PI / 6);
    lines(minor, hair, () => {
      vl(s, 0, false);
      const span = X1 - X0;
      for (let c = Y0 - span * t - ((Y0 - span * t) % dy) - dy; c <= Y1 + dy; c += dy) { g.moveTo(X0, c); g.lineTo(X1, c + span * t); g.moveTo(X0, c + span * t); g.lineTo(X1, c); }
    });
  } else if (p === 'music') {
    const gap = 2.2 * MM, staff = gap * 4, between = 13 * MM; let y = 22 * MM;
    lines(major, hair * 1.2, () => { while (y + staff < H - 12 * MM) { if (y + staff >= Y0 && y <= Y1) for (let i = 0; i < 5; i++) { g.moveTo(Math.max(X0, 12 * MM), y + i * gap); g.lineTo(Math.min(X1, W - 12 * MM), y + i * gap); } y += staff + between; } });
  }
}
const fullView = pg => ({ x: 0, y: 0, w: pg.w, h: pg.h });
function paintPage(g, pg, k, opt) {
  opt = opt || {};
  const v = opt.view || fullView(pg), W = g.canvas.width, H = g.canvas.height, layer = opt.layer || document.createElement('canvas');
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
  const T = [k, 0, 0, k, -v.x * k, -v.y * k];
  g.setTransform(...T); paintPaper(g, pg, k, v);
  if (layer.width !== W || layer.height !== H) { layer.width = W; layer.height = H; }
  const lg = layer.getContext('2d'); lg.setTransform(1, 0, 0, 1, 0, 0); lg.clearRect(0, 0, W, H); lg.setTransform(...T);
  const vx1 = v.x + v.w, vy1 = v.y + v.h;
  for (const it of pg.items) {
    if (it === opt.skip || (opt.screen && it === hideItem) || (opt.noText && it.k === 'text')) continue;
    const b = aabb(it), m = (it.size || 0) + 20;
    if (b.x1 < v.x - m || b.x0 > vx1 + m || b.y1 < v.y - m || b.y0 > vy1 + m) continue;
    aMul = (replay && it.rec === replay.rec && it.rt > replay.t) ? 0.12 : 1;
    drawItem(lg, it);
  }
  aMul = 1;
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(layer, 0, 0);
}
function pageView(pg) {
  if (!pg.inf) return fullView(pg);
  if (!pg.items.length) return { x: 0, y: 0, w: Math.min(pg.w, 1123), h: Math.min(pg.h, 794) };
  const b = groupBox(pg.items), pad = 40, x = Math.max(0, b.x0 - pad), y = Math.max(0, b.y0 - pad);
  return { x, y, w: Math.min(pg.w, b.x1 + pad) - x, h: Math.min(pg.h, b.y1 + pad) - y };
}
function renderPage(pg, k, v) {
  v = v || pageView(pg);
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(v.w * k)); c.height = Math.max(1, Math.round(v.h * k));
  paintPage(c.getContext('2d'), pg, k, { view: v }); return c;
}

/* ================= screen drawing ================= */
let rq = 0;
function redraw() { if (!rq) rq = requestAnimationFrame(() => { rq = 0; draw(); }); }
function worldT(g) { g.setTransform(rs, 0, 0, rs, -view.x * rs, -view.y * rs); }
function draw() {
  if (!P()) return;
  if (fast) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(fast, 0, 0);
    worldT(ctx); if (fast.live) drawItem(ctx, fast.live);
  } else paintPage(ctx, P(), rs, { layer: layerScreen, view, screen: true });
  worldT(ctx); drawOverlay(ctx); ui(); drawZoom();
}
function beginFast(live) {
  fastCanvas.width = cv.width; fastCanvas.height = cv.height;
  paintPage(fastCanvas.getContext('2d'), P(), rs, { skip: live, layer: layerScreen, view, screen: true });
  fast = fastCanvas; fast.live = live;
}
function endFast() { fast = null; }
function updateView() {
  const s = sheet.getBoundingClientRect(), d = desk.getBoundingClientRect();
  const left = Math.max(s.left, d.left), top = Math.max(s.top, d.top);
  const right = Math.min(s.right, d.left + desk.clientWidth), bottom = Math.min(s.bottom, d.top + desk.clientHeight);
  const cw = Math.max(1, Math.ceil(right - left)), ch = Math.max(1, Math.ceil(bottom - top));
  const ox = Math.max(0, Math.floor(left - s.left)), oy = Math.max(0, Math.floor(top - s.top));
  view = { x: ox / zoom, y: oy / zoom, w: cw / zoom, h: ch / zoom };
  cv.style.left = ox + 'px'; cv.style.top = oy + 'px'; cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  const W = Math.round(cw * dpr), H = Math.round(ch * dpr);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  rs = W / (view.w || 1);
}
function drawOverlay(g) {
  const k = 1 / zoom;
  g.save(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (sel.length) {
    g.lineWidth = 1.5 * k;
    for (const it of sel) {
      if (P().items.indexOf(it) < 0) continue;
      const cs = corners(it); g.strokeStyle = it.lock ? '#8a94a6' : '#2f5bea'; g.setLineDash([5 * k, 4 * k]);
      g.beginPath(); g.moveTo(cs[0][0], cs[0][1]); for (let i = 1; i < 4; i++) g.lineTo(cs[i][0], cs[i][1]); g.closePath(); g.stroke();
    }
    g.setLineDash([]);
    if (sel.length === 1 && !sel[0].lock) {
      const it = sel[0], cs = corners(it), hs = 10 * k, rh = rotHandle(it), tm = rotPt([it.x + it.w / 2, it.y], center(it), it.rot || 0);
      g.strokeStyle = '#2f5bea'; g.beginPath(); g.moveTo(tm[0], tm[1]); g.lineTo(rh[0], rh[1]); g.stroke();
      g.fillStyle = '#fff';
      for (const c of cs) { g.fillRect(c[0] - hs / 2, c[1] - hs / 2, hs, hs); g.strokeRect(c[0] - hs / 2, c[1] - hs / 2, hs, hs); }
      g.beginPath(); g.arc(rh[0], rh[1], 6 * k, 0, TAU); g.fill(); g.stroke();
    } else if (sel.length > 1) {
      const b = groupBox(sel), grouped = sel.every(i => i.gid && i.gid === sel[0].gid);
      g.strokeStyle = '#2f5bea'; g.lineWidth = (grouped ? 2 : 1) * k; if (!grouped) g.setLineDash([3 * k, 3 * k]);
      g.strokeRect(b.x0 - 4 * k, b.y0 - 4 * k, b.x1 - b.x0 + 8 * k, b.y1 - b.y0 + 8 * k); g.setLineDash([]);
      if (!sel.some(i => i.lock)) { const hs = 11 * k; g.fillStyle = '#fff'; g.lineWidth = 1.5 * k; g.fillRect(b.x1 + 4 * k - hs / 2, b.y1 + 4 * k - hs / 2, hs, hs); g.strokeRect(b.x1 + 4 * k - hs / 2, b.y1 + 4 * k - hs / 2, hs, hs); }
    }
  }
  if (drag && drag.m === 'band') {
    const a = drag.a, b = drag.b; g.fillStyle = 'rgba(47,91,234,.08)'; g.strokeStyle = '#2f5bea'; g.lineWidth = k;
    g.fillRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
    g.strokeRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
  }
  if (drag && drag.m === 'snip') {
    const a = drag.a, b = drag.b, x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.abs(b[0] - a[0]), hh = Math.abs(b[1] - a[1]);
    g.fillStyle = 'rgba(15,23,42,.06)'; g.fillRect(x, y, w, hh);
    g.strokeStyle = '#2f5bea'; g.lineWidth = 2 * k; g.setLineDash([8 * k, 5 * k]); g.strokeRect(x, y, w, hh); g.setLineDash([]);
  }
  if (drag && drag.m === 'lasso' && drag.pts.length > 1) {
    g.fillStyle = 'rgba(47,91,234,.08)'; g.strokeStyle = '#2f5bea'; g.lineWidth = 1.5 * k; g.setLineDash([6 * k, 4 * k]);
    g.beginPath(); drag.pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill(); g.stroke(); g.setLineDash([]);
  }
  drawInstruments(g, k);
  if (ZB.on) { // where the zoom writing box writes
    g.fillStyle = 'rgba(47,91,234,.07)'; g.strokeStyle = '#2f5bea'; g.lineWidth = 1.5 * k;
    g.fillRect(ZB.x, ZB.y, ZB.w, ZB.h); g.strokeRect(ZB.x, ZB.y, ZB.w, ZB.h);
    g.fillStyle = '#2f5bea'; g.fillRect(ZB.x, ZB.y - 18 * k, 64 * k, 18 * k);
    g.fillStyle = '#fff'; g.font = '600 ' + 11 * k + 'px system-ui,sans-serif'; g.textBaseline = 'middle'; g.fillText('⠿ drag', ZB.x + 8 * k, ZB.y - 9 * k);
  }
  // link badges
  for (const it of P().items) {
    if (!(it.link || autoLink(it)) || it === hideItem) continue;
    const c = corners(it)[1], r = 8 * k;
    if (c[0] < view.x - 20 || c[0] > view.x + view.w + 20 || c[1] < view.y - 20 || c[1] > view.y + view.h + 20) continue;
    g.fillStyle = '#2f5bea'; g.beginPath(); g.arc(c[0], c[1], r, 0, TAU); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 1.6 * k; g.beginPath(); g.moveTo(c[0] - 3 * k, c[1] + 3 * k); g.lineTo(c[0] + 3.5 * k, c[1] - 3.5 * k); g.moveTo(c[0] - 0.5 * k, c[1] - 3.5 * k); g.lineTo(c[0] + 3.5 * k, c[1] - 3.5 * k); g.lineTo(c[0] + 3.5 * k, c[1] + 0.5 * k); g.stroke();
  }
  // other people's cursors in a live session
  const now = performance.now();
  for (const cu of LV.cursors.values()) {
    if (cu.page !== P().id || now - cu.at > 8000) continue;
    g.fillStyle = cu.color || '#e11d48'; g.strokeStyle = '#fff'; g.lineWidth = 1.2 * k;
    g.beginPath(); g.moveTo(cu.x, cu.y); g.lineTo(cu.x + 4 * k, cu.y + 15 * k); g.lineTo(cu.x + 7.5 * k, cu.y + 9.5 * k); g.lineTo(cu.x + 14 * k, cu.y + 8.5 * k); g.closePath(); g.fill(); g.stroke();
    g.font = '600 ' + 11 * k + 'px system-ui,sans-serif'; g.textBaseline = 'top';
    const tw = g.measureText(cu.name || 'Guest').width;
    g.fillRect(cu.x + 12 * k, cu.y + 14 * k, tw + 10 * k, 17 * k); g.fillStyle = '#fff'; g.fillText(cu.name || 'Guest', cu.x + 17 * k, cu.y + 17 * k);
  }
  if (laser.length) {
    const now = performance.now(); g.lineCap = 'round'; g.lineJoin = 'round';
    g.shadowColor = '#ff2d2d'; g.shadowBlur = 12 * k;
    for (let i = 1; i < laser.length; i++) {
      const a = laser[i - 1], b = laser[i], age = (now - b.t) / 900;
      if (age >= 1) continue;
      g.strokeStyle = 'rgba(255,45,45,' + (1 - age).toFixed(3) + ')'; g.lineWidth = (6 * (1 - age) + 1.5) * k;
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    }
    const last = laser[laser.length - 1];
    if (now - last.t < 900) { g.fillStyle = '#ff2d2d'; g.beginPath(); g.arc(last.x, last.y, 5 * k, 0, TAU); g.fill(); }
  }
  g.restore();
}
function rotHandle(it) {
  const rot = it.rot || 0, tm = rotPt([it.x + it.w / 2, it.y], center(it), rot), d = 26 / zoom;
  return [tm[0] + Math.sin(rot) * d, tm[1] - Math.cos(rot) * d];
}
function laserLoop() {
  const now = performance.now();
  while (laser.length && now - laser[0].t > 900) laser.shift();
  redraw();
  if (laser.length) laserRaf = requestAnimationFrame(laserLoop);
  else { laserRaf = 0; if (!drag) { endFast(); redraw(); } }
}
