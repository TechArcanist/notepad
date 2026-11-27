/* ================= search, folders, tags ================= */
function pageTexts(pg) {
  const out = [];
  (pg.items || []).forEach((it, i) => {
    let t = '';
    if (it.k === 'text') t = it.text;
    else if (it.k === 'table') t = it.cells.map(r => r.filter(Boolean).join(' · ')).filter(Boolean).join('\n');
    else if (it.k === 'image' && it.kind === 'math') t = it.tex || '';
    else if (it.k === 'image' && it.kind === 'graph') t = (it.spec && it.spec.fns) || '';
    else if (it.k === 'image' && it.ocr) t = it.ocr;
    if (t && t.trim()) out.push({ t, i });
  });
  if (pg.ptext) out.push({ t: pg.ptext, i: -1 });
  if (pg.title || (pg.tags || []).length) out.push({ t: [pg.title || '', ...(pg.tags || []).map(t => '#' + t)].join(' '), i: -4 });
  return out;
}
function markText(el, text, words) {
  const low = text.toLowerCase(); let i = low.indexOf(words[0]); if (i < 0) i = 0;
  const s = Math.max(0, i - 50), snip = (s ? '…' : '') + text.slice(s, i + 110).replace(/\s+/g, ' ') + (i + 110 < text.length ? '…' : '');
  const re = new RegExp('(' + words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'ig');
  snip.split(re).forEach((part, j) => el.append(j % 2 ? h('mark', { text: part }) : document.createTextNode(part)));
}
let searchT = 0;
async function runSearch() {
  const q = $('sq').value.trim().toLowerCase(), ul = $('sres'); ul.innerHTML = '';
  if (!q) { $('scount').textContent = ''; return; }
  const words = q.split(/\s+/).filter(Boolean);
  let books = [];
  const liveBook = Object.assign({}, book, { name: $('bookname').value, pages });
  if ($('sall').checked) { try { books = (await DB.all()).filter(b => b.id !== book.id); } catch (_) { /* none */ } }
  const lockedN = books.filter(b => b.lock).length; books = books.filter(b => !b.lock);
  books.unshift(liveBook);
  const res = [];
  for (const b of books) {
    const meta = [b.name, b.folder, (b.tags || []).join(' ')].join(' ').toLowerCase();
    if (words.every(w => meta.includes(w))) res.push({ b, page: 0, idx: -2, text: (b.name || 'Untitled') + (b.folder ? ' — folder: ' + b.folder : '') + ((b.tags || []).length ? ' — tags: ' + b.tags.join(', ') : '') });
    (b.pages || []).forEach((pg, pi) => {
      pageTexts(pg).forEach(e => { const low = e.t.toLowerCase(); if (words.every(w => low.includes(w))) res.push({ b, page: pi, idx: e.i, text: e.t }); });
      if (pg.htext && words.every(w => pg.htext.toLowerCase().includes(w))) res.push({ b, page: pi, idx: -3, text: pg.htext });
    });
    (b.audio || []).forEach(a => { if (a.text && words.every(w => a.text.toLowerCase().includes(w))) res.push({ b, page: 0, idx: -5, text: a.text, audio: a.id, aname: a.name }); });
    if (res.length > 300) break;
  }
  $('scount').textContent = (res.length ? res.length + ' result' + (res.length === 1 ? '' : 's') : 'No results') + (lockedN ? ' · ' + lockedN + ' locked notebook' + (lockedN > 1 ? 's' : '') + ' not searched' : '');
  res.slice(0, 200).forEach(r => {
    const where = h('span', { class: 'where', text: (r.b.name || 'Untitled') + (r.idx === -2 ? ' · notebook' : r.idx === -5 ? ' · recording “' + r.aname + '”' : ' › page ' + (r.page + 1) + (r.idx === -1 ? ' (PDF text)' : r.idx === -3 ? ' (handwriting)' : r.idx === -4 ? ' (page name / tags)' : '')) });
    const b = h('button', { type: 'button' }, where); markText(b, r.text, words);
    b.onclick = () => openResult(r);
    ul.append(h('li', null, b));
  });
}
async function openResult(r) {
  $('dSearch').close();
  if (r.b.id !== book.id) { await saveNow(); const fresh = await DB.get(r.b.id).catch(() => null); if (!await openRecord(fresh || r.b)) return; }
  if (r.idx === -5) { const a = (book.audio || []).find(x => x.id === r.audio); if (a) { refreshAudio(a.id); showTranscript(a, $('sq').value.trim().toLowerCase().split(/\s+/)[0]); } return; }
  goto(r.page);
  if (r.idx >= 0) { const it = P().items[r.idx]; if (it) { setTool('select'); sel = [it]; buildProps(); const c = center(it); scrollToWorld(c[0], c[1]); redraw(); } }
}
function openSearch() { finishEdit(); saveNow(); $('dSearch').showModal(); $('sq').focus(); $('sq').select(); if ($('sq').value) runSearch(); }
$('sq').addEventListener('input', () => { clearTimeout(searchT); searchT = setTimeout(runSearch, 200); });
$('sq').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const f = $('sres').querySelector('button'); if (f) f.click(); } });
$('sall').addEventListener('change', runSearch);

async function listBooks() {
  const ul = $('blist'); ul.innerHTML = '';
  let all = []; try { all = await DB.all(); } catch (_) { /* none */ }
  all = all.filter(b => !book || b.id !== book.id);
  if (book) all.push(Object.assign({}, book, { name: $('bookname').value, pages }));
  all.sort((a, b) => b.updated - a.updated);
  const fsel = $('bfold'), fv = fsel.value, folders = [...new Set(all.map(b => b.folder).filter(Boolean))].sort();
  fsel.innerHTML = ''; fsel.append(h('option', { value: '', text: 'All folders' }), h('option', { value: '\u0000', text: 'Not in a folder' }));
  folders.forEach(f => fsel.append(h('option', { value: f, text: f })));
  fsel.value = [...fsel.options].some(o => o.value === fv) ? fv : '';
  const q = $('bq').value.trim().toLowerCase(), f = fsel.value;
  const shown = all.filter(b => (f === '' || (f === '\u0000' ? !b.folder : b.folder === f)) && (!q || [b.name, b.folder, (b.tags || []).join(' ')].join(' ').toLowerCase().includes(q)));
  if (!shown.length) ul.append(h('li', null, h('span', { class: 'muted', text: 'No notebooks match.' })));
  shown.forEach(b => {
    const isCur = book && b.id === book.id, locked = isCur ? !!keys[b.id] : !!b.lock, n = (b.pages || []).length;
    const target = () => isCur ? book : b;
    const save = async () => { if (isCur) { unsaved = true; await saveNow(); } else { b.updated = Date.now(); await DB.put(b); ghSoon(); } listBooks(); };
    ul.append(h('li', { class: isCur ? 'cur' : '' },
      h('div', { class: 'bn' }, h('b', { text: (locked ? '🔒 ' : '') + (b.name || 'Untitled') }),
        h('span', { class: 'small muted', text: (b.lock && !isCur ? 'Password protected' : n + ' page' + (n === 1 ? '' : 's')) + ' · edited ' + new Date(b.updated).toLocaleString() }),
        h('div', null, b.folder ? h('span', { class: 'chip f', text: '📁 ' + b.folder }) : null, (b.tags || []).map(t => h('span', { class: 'chip', text: '#' + t })))),
      h('div', { class: 'acts' },
        isCur ? h('span', { class: 'small muted', text: 'Open now' }) : btn('Open', async () => { await saveNow(); const fresh = await DB.get(b.id); if (await openRecord(fresh || b)) $('dBooks').close(); else listBooks(); }, 'primary'),
        btn('Rename', async () => { const nm = prompt('New name', b.name); if (!nm || !nm.trim()) return; if (isCur) $('bookname').value = nm.trim(); else b.name = nm.trim(); await save(); }),
        btn('Folder', async () => { const nm = prompt('Folder name (leave empty for no folder)', b.folder || ''); if (nm === null) return; target().folder = nm.trim(); await save(); }),
        btn('Tags', async () => { const nm = prompt('Tags, separated by commas', (b.tags || []).join(', ')); if (nm === null) return; target().tags = [...new Set(nm.split(',').map(s => s.trim().replace(/^#/, '')).filter(Boolean))]; await save(); }),
        isCur ? btn('History', () => { $('dBooks').close(); openHistory(); }, '', 'See and restore older versions (needs GitHub sign-in)') : null,
        isCur && !locked ? btn('Set password', setPassword, '', 'Encrypt this notebook with a password') : null,
        isCur && locked ? btn('Change password', setPassword) : null,
        isCur && locked ? btn('Remove password', removePassword) : null,
        isCur && locked ? btn('Lock now', lockNow, '', 'Close this notebook; its password is needed to open it again') : null,
        btn('Delete', async () => {
          if (!confirm('Delete “' + (b.name || 'Untitled') + '” forever? This cannot be undone.' + (GH.token ? ' It will also be removed from your GitHub at the next sync.' : ''))) return;
          await DB.del(b.id).catch(() => { });
          if (GH.token) { const d = new Set(JSON.parse(lsGet('np-gh-deleted') || '[]')); d.add(b.id); lsSet('np-gh-deleted', JSON.stringify([...d])); ghSoon(); }
          if (isCur) { delete keys[b.id]; book = null; await openNewest(); }
          listBooks();
        }, 'danger'))));
  });
}
async function openNewest(exceptId) {
  const rest = (await DB.all().catch(() => [])).filter(r => !r.lock && r.id !== exceptId).sort((a, c) => c.updated - a.updated);
  loadBook(rest[0] || newBook('My notes')); await saveNow();
}
$('bq').addEventListener('input', listBooks);
$('bfold').addEventListener('change', listBooks);
async function newNotebook() {
  await saveNow();
  const nm = prompt('Name for the new notebook', 'Notebook ' + new Date().toLocaleDateString()); if (nm === null) return;
  const b = newBook(nm.trim() || 'Untitled notebook'); b.pages = [serPage(newPage(P()))];
  const f = $('bfold').value; if (f && f !== '\u0000') b.folder = f;
  loadBook(b); await saveNow(); $('dBooks').close(); toast('New notebook created');
}

/* ================= audio notes ================= */
function audioList() { return book.audio || (book.audio = []); }
function curAudio() { return audioList().find(a => a.id === $('asel').value); }
function refreshAudio(selectId) {
  const s = $('asel'), list = audioList(), keep = selectId || s.value; s.innerHTML = '';
  if (!list.length) s.append(h('option', { value: '', text: 'No recordings yet' }));
  list.forEach(a => s.append(h('option', { value: a.id, text: a.name + ' (' + fmtT(a.dur) + ')' })));
  if (list.some(a => a.id === keep)) s.value = keep; else if (list.length) s.value = list[list.length - 1].id;
  const none = !list.length; $('aplay').disabled = none; $('aseek').disabled = none; $('adel').disabled = none;
  const a = curAudio(); $('aseek').max = a ? a.dur : 1000; if (!player) $('aseek').value = 0;
  updAudioTime();
}
function updAudioTime() { const a = curAudio(); const t = player ? player.currentTime * 1000 : +$('aseek').value; $('atime').textContent = fmtT(t) + ' / ' + fmtT(a ? a.dur : 0); if (player) $('aseek').value = t; }
function setRecUI(on) {
  $('arec').setAttribute('aria-pressed', on); $('arecl').textContent = on ? 'Stop 0:00' : 'Record';
  $('t-audio').classList.toggle('recording', on); $('asel').disabled = on;
}
async function toggleRec() {
  if (rec) { rec.mr.stop(); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) return toast('Audio recording is not supported in this browser.');
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (_) { return toast('The microphone could not be used. Check that you allowed microphone access for this site.'); }
  stopPlay();
  const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find(m => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
  const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined), chunks = [];
  rec = { mr, id: uid(), t0: performance.now() };
  mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  mr.onstop = () => {
    const r = rec; rec = null; stream.getTracks().forEach(t => t.stop()); clearInterval(recTimer); setRecUI(false);
    if (!r || !chunks.length) return;
    const blob = new Blob(chunks, { type: mr.mimeType || mime || 'audio/webm' }), list = audioList();
    const a = { id: r.id, name: 'Recording ' + (list.length + 1) + ' · ' + new Date().toLocaleString(), mime: blob.type, dur: Math.round(performance.now() - r.t0), blob };
    list.push(a); refreshAudio(a.id); dirty(); toast('Recording saved. Press play to watch your notes appear as you wrote them.');
  };
  mr.start(1000); setRecUI(true);
  recTimer = setInterval(() => { if (rec) $('arecl').textContent = 'Stop ' + fmtT(performance.now() - rec.t0); }, 500);
}
function stopRec() { if (rec) { try { rec.mr.stop(); } catch (_) { rec = null; } } }
function playAudio(from) {
  const a = curAudio(); if (!a) return;
  if (rec) return toast('Stop recording first.');
  if (!player || player.dataset.id !== a.id) {
    stopPlay(); player = new Audio(URL.createObjectURL(a.blob)); player.dataset.id = a.id;
    player.onended = () => stopPlay();
  }
  if (from != null) player.currentTime = Math.max(0, from / 1000);
  player.play().then(() => {
    replay = { rec: a.id, t: player.currentTime * 1000 }; $('aplay').innerHTML = icon('pause');
    clearInterval(playTimer);
    playTimer = setInterval(() => { if (!player) return; replay = { rec: a.id, t: player.currentTime * 1000 }; updAudioTime(); endFast(); redraw(); }, 120);
  }).catch(() => toast('Could not play this recording.'));
}
function pauseAudio() { if (player) player.pause(); clearInterval(playTimer); replay = null; $('aplay').innerHTML = icon('playa'); endFast(); redraw(); }
function stopPlay() {
  clearInterval(playTimer);
  if (player) { player.pause(); URL.revokeObjectURL(player.src); player = null; }
  replay = null; $('aplay').innerHTML = icon('playa'); $('aseek').value = 0; updAudioTimeSafe(); endFast(); redraw();
}
function updAudioTimeSafe() { if (book) updAudioTime(); }
function playFromItem(it) { $('abar').hidden = false; refreshAudio(it.rec); $('asel').value = it.rec; stopPlay(); playAudio(Math.max(0, (it.rt || 0) - 2000)); }
function wireAudio() {
  $('arec').onclick = toggleRec;
  $('aplay').onclick = () => { if (player && !player.paused) pauseAudio(); else playAudio(player ? null : +$('aseek').value); };
  $('aseek').addEventListener('input', () => {
    const v = +$('aseek').value, a = curAudio(); if (!a) return;
    if (player) player.currentTime = v / 1000;
    replay = { rec: a.id, t: v }; updAudioTime(); endFast(); redraw();
  });
  $('aseek').addEventListener('change', () => { if (!player || player.paused) { replay = null; endFast(); redraw(); } });
  $('asel').onchange = () => { stopPlay(); refreshAudio(); };
  $('adel').onclick = () => {
    const a = curAudio(); if (!a || !confirm('Delete “' + a.name + '”? This cannot be undone.')) return;
    stopPlay(); book.audio = audioList().filter(x => x !== a); refreshAudio(); dirty();
  };
  $('aclose').onclick = () => { $('abar').hidden = true; };
}
function blobToDataURL(b) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(b); }); }

/* ================= export / import ================= */
function pdfScale(v) { return Math.min(2.5, 5200 / Math.max(v.w, v.h)); }
function addTextLayer(pdf, pg, v) {
  const mm = px => px / MM;
  const put = (str, x, y, sizePx, bold, targetW, rot, c) => {
    if (!str || !str.trim()) return;
    try {
      pdf.setFont('helvetica', bold ? 'bold' : 'normal'); pdf.setFontSize(Math.max(1, sizePx * 0.75));
      let px = x, py = y, ang = 0;
      if (rot) { const q = rotPt([x, y], c, rot); px = q[0]; py = q[1]; ang = -rot * 180 / Math.PI; }
      const tw = pdf.getTextWidth(str), cs = str.length > 1 ? (mm(targetW) - tw) / (str.length - 1) : 0;
      pdf.text(str, mm(px - v.x), mm(py - v.y), { baseline: 'top', angle: ang, renderingMode: 'invisible', charSpace: isFinite(cs) ? cs : 0 });
    } catch (_) { /* characters the PDF font cannot encode are skipped */ }
  };
  for (const it of pg.items) {
    if (it.k === 'text') {
      layText(it); mctx.font = fontOf(it); const lh = it.size * 1.3, c = center(it);
      it.lines.forEach((l, i) => {
        const lw = mctx.measureText(l).width;
        const x = it.align === 'center' ? it.x + it.w / 2 - lw / 2 : it.align === 'right' ? it.x + it.w - it.pad - lw : it.x + it.pad;
        put(l, x, it.y + it.pad + i * lh + it.size * 0.12, it.size, it.bold, lw, it.rot, c);
      });
    } else if (it.k === 'table') {
      layTable(it); const c = center(it), lh = it.size * 1.3; let y = it.y;
      for (let r = 0; r < it.rows; r++) {
        let x = it.x; const head = r === 0 && it.head; mctx.font = tableFont(it, head);
        for (let cc = 0; cc < it.cols; cc++) { it.cl[r][cc].forEach((l, i) => put(l, x + it.pad, y + it.pad + i * lh + it.size * 0.12, it.size, head, mctx.measureText(l).width, it.rot, c)); x += it.cw[cc] * it.w; }
        y += it.rh[r];
      }
    }
  }
  (pg.pt || []).forEach(t => put(t.s, t.x, t.y, t.h, false, t.w, 0, null));
}
async function exportPdf(all) {
  finishEdit();
  try {
    toast('Preparing PDF…', null, null, 60000);
    await loadScript(CDN.jspdf);
    const { jsPDF } = window.jspdf, list = all ? pages : [P()]; let pdf = null;
    for (let i = 0; i < list.length; i++) {
      const pg = list[i], v = pageView(pg), wmm = v.w / MM, hmm = v.h / MM, o = wmm > hmm ? 'l' : 'p';
      const data = renderPage(pg, pdfScale(v), v).toDataURL('image/jpeg', 0.92);
      if (!pdf) pdf = new jsPDF({ orientation: o, unit: 'mm', format: [wmm, hmm], compress: true }); else pdf.addPage([wmm, hmm], o);
      pdf.addImage(data, 'JPEG', 0, 0, wmm, hmm, undefined, 'FAST');
      addTextLayer(pdf, pg, v);
      if (list.length > 1) toast('Preparing PDF… page ' + (i + 1) + ' of ' + list.length, null, null, 60000);
      await tick();
    }
    pdf.setProperties({ title: book.name || 'Notes', creator: 'NotePad Studio' });
    download(pdf.output('blob'), safeName(book.name) + (all ? '' : '-page-' + (cur + 1)) + '.pdf');
    toast('PDF saved to your downloads. Typed text in it can be selected and searched.');
  } catch (e) { toast(e.message || 'Could not make the PDF.'); }
}
function exportPng() { finishEdit(); renderPage(P(), 2).toBlob(b => { download(b, safeName(book.name) + '-page-' + (cur + 1) + '.png'); toast('Picture saved'); }); }
async function printAll() {
  finishEdit();
  const box = $('print'); box.innerHTML = ''; toast('Preparing to print…');
  for (const pg of pages) { const v = pageView(pg); box.append(h('img', { src: renderPage(pg, Math.min(2, pdfScale(v)), v).toDataURL('image/jpeg', 0.92), alt: '' })); await tick(); }
  await Promise.all([...box.querySelectorAll('img')].map(i => i.decode ? i.decode().catch(() => { }) : null));
  window.print();
}
window.addEventListener('afterprint', () => { $('print').innerHTML = ''; });
async function saveBookFile() {
  finishEdit(); await saveNow();
  let data;
  if (keys[book.id]) { const rec = await sealBook(book, keys[book.id]); data = { app: 'notepad-studio', version: 3, name: book.name, folder: book.folder, tags: book.tags, created: book.created, lock: rec.lock }; }
  else {
    const audio = await audioToData(audioList());
    data = { app: 'notepad-studio', version: 3, name: book.name, folder: book.folder, tags: book.tags, created: book.created, pages: pages.map(serPage), audio };
  }
  download(new Blob([JSON.stringify(data)], { type: 'application/json' }), safeName(book.name) + '.notepad.json');
  toast('Notebook file saved. Open it later with “Open notebook file”.');
}
async function openBookFile(f) {
  try {
    const data = JSON.parse(await f.text());
    if (data && data.lock && data.lock.data) {
      await saveNow();
      const rec = { id: uid(), name: (data.name || 'Notebook').slice(0, 80), folder: data.folder || '', tags: data.tags || [], created: Date.now(), updated: Date.now(), pages: [], audio: [], lock: data.lock };
      if (await openRecord(rec)) { await saveNow(); toast('Opened “' + rec.name + '”'); }
      return;
    }
    if (!data || !Array.isArray(data.pages)) throw new Error('bad');
    const audio = [];
    audio.push(...await audioFromData(data.audio || []));
    const b = { id: uid(), name: (data.name || f.name.replace(/\.notepad\.json$|\.json$/i, '')).slice(0, 80), folder: data.folder || '', tags: Array.isArray(data.tags) ? data.tags : [], created: Date.now(), updated: Date.now(), audio, pages: data.pages.filter(p => p && p.w > 0 && p.h > 0 && Array.isArray(p.items)) };
    if (!b.pages.length) throw new Error('bad');
    if (!allowPages(b.pages.length)) return;
    await saveNow(); loadBook(b); await saveNow(); toast('Opened “' + b.name + '”');
    if ($('dBooks').open) listBooks();
  } catch (_) { toast('That file is not a NotePad Studio notebook.'); }
}
async function importPdf(file) {
  finishEdit();
  try {
    toast('Loading PDF…', null, null, 60000);
    await loadScript(CDN.pdfjs);
    const lib = window.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = CDN.pdfworker;
    const pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise, n = pdf.numPages;
    const willReplace = pages.length === 1 && !P().items.length;
    if (!allowPages(willReplace ? n : pages.length + n)) { $('toast').hidden = true; return; }
    if (n > 80 && !confirm('This PDF has ' + n + ' pages. Import them all? It may take a while.')) return;
    const fresh = [], k = 96 / 72;
    for (let i = 1; i <= n; i++) {
      const pg = await pdf.getPage(i), v1 = pg.getViewport({ scale: 1 }), s = Math.min(2.2, 2000 / Math.max(v1.width, v1.height)), vp = pg.getViewport({ scale: s });
      const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      await pg.render({ canvasContext: g, viewport: vp }).promise;
      const w = v1.width * k, hh = v1.height * k, np = newPage({ w, h: hh, paper: 'plain', pcolor: 'white' });
      np.items.push({ k: 'image', kind: 'pdf', src: c.toDataURL('image/jpeg', 0.86), x: 0, y: 0, w, h: hh, rot: 0, lock: true, nw: c.width });
      try {
        const tc = await pg.getTextContent(), pts = [], words = [];
        for (const t of tc.items) {
          if (!t.str || !t.str.trim()) continue;
          const tr = lib.Util.transform(v1.transform, t.transform), fh = Math.hypot(tr[2], tr[3]);
          pts.push({ s: t.str, x: r1(tr[4] * k), y: r1((tr[5] - fh) * k), h: r1(fh * k), w: r1(t.width * k) }); words.push(t.str);
        }
        if (pts.length) { np.pt = pts; np.ptext = words.join(' ').replace(/\s+/g, ' '); }
      } catch (_) { /* scanned PDFs have no text */ }
      fresh.push(np); toast('Importing PDF… page ' + i + ' of ' + n, null, null, 60000); await tick();
    }
    const empty = pages.length === 1 && !P().items.length;
    if (empty) pages = fresh; else pages.splice(cur + 1, 0, ...fresh);
    goto(empty ? 0 : cur + 1); buildPages(); dirty();
    setTool('pen'); toast('PDF imported: ' + n + ' page' + (n > 1 ? 's' : '') + '. It is locked in the background so you can write on it, and its text is searchable.');
  } catch (e) { toast('Could not import that PDF: ' + (e.message || e)); }
}
async function importImagePages(files) {
  if (!allowPages(pages.length + files.length)) return;
  const fresh = [];
  for (const f of files) {
    try {
      const r = await prepImage(await readAsDataURL(f)), land = r.w > r.h, a = SIZES.a4[1] * MM, b = SIZES.a4[2] * MM;
      const np = newPage({ w: land ? b : a, h: land ? a : b, paper: 'plain', pcolor: 'white' });
      let w = np.w - 40, hh = w * r.h / r.w; if (hh > np.h - 40) { hh = np.h - 40; w = hh * r.w / r.h; }
      np.items.push({ k: 'image', kind: 'photo', src: r.src, x: (np.w - w) / 2, y: (np.h - hh) / 2, w, h: hh, rot: 0, nw: r.w });
      fresh.push(np);
    } catch (_) { /* skip unreadable */ }
  }
  if (!fresh.length) return toast('No pictures could be read.');
  pages.splice(cur + 1, 0, ...fresh); goto(cur + 1); buildPages(); dirty(); toast(fresh.length + ' page' + (fresh.length > 1 ? 's' : '') + ' added');
}
