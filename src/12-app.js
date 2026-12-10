/* ================= present mode ================= */
function enterPresent() {
  finishEdit();
  present = true; document.body.classList.add('present'); $('pnav').hidden = false; sel = []; buildProps();
  const el = document.documentElement; if (el.requestFullscreen) el.requestFullscreen().catch(() => { });
  setTimeout(fitZoom, 150); setTool('laser');
}
function exitPresent() {
  present = false; document.body.classList.remove('present'); $('pnav').hidden = true;
  if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => { });
  setTimeout(fitZoom, 150); setTool('pen');
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && present) exitPresent(); });

/* ================= keyboard ================= */
document.addEventListener('keydown', e => {
  const k = e.key, lk = k.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (mod && lk === 'f' && !document.querySelector('dialog[open]')) { e.preventDefault(); openSearch(); return; }
  if (mod && lk === 'k' && !document.querySelector('dialog[open]')) { e.preventDefault(); openCmd(); return; }
  if (document.querySelector('dialog[open]') || isTyping(e.target)) return;
  if (viewOnly && !(mod && ['=', '+', '-', '0'].includes(k)) && !['PageDown', 'PageUp', ' '].includes(k)) return;
  if (k === ' ') { e.preventDefault(); if (!spaceDown) { spaceDown = true; updCursor(); } return; }
  if (mod) {
    if (lk === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if (lk === 'y') { e.preventDefault(); redo(); }
    else if (lk === 'a') { e.preventDefault(); selectAll(); }
    else if (lk === 'd') { e.preventDefault(); duplicate(); }
    else if (lk === 'g') { e.preventDefault(); e.shiftKey ? ungroup() : group(); }
    else if (lk === 's') { e.preventDefault(); saveNow().then(() => toast('Saved in this browser. Use Save / Export to download a copy.')); }
    else if (lk === 'p') { e.preventDefault(); printAll(); }
    else if (k === '=' || k === '+') { e.preventDefault(); setZoom(zoom * 1.2); }
    else if (k === '-') { e.preventDefault(); setZoom(zoom / 1.2); }
    else if (k === '0') { e.preventDefault(); fitZoom(); }
    return;
  }
  if (e.altKey) return;
  if ((k === 'Delete' || k === 'Backspace') && sel.length) { e.preventDefault(); delSel(); return; }
  if (k === 'Escape') {
    if (window.speechSynthesis && speechSynthesis.speaking) { speechSynthesis.cancel(); $('t-speak').classList.remove('recording'); return; }
    if (!$('shapeMenu').hidden || !$('tableMenu').hidden || !$('stickerMenu').hidden) { $('shapeMenu').hidden = true; $('tableMenu').hidden = true; $('stickerMenu').hidden = true; }
    else if (present) exitPresent(); else if (sel.length) { sel = []; buildProps(); redraw(); }
    return;
  }
  if (k.startsWith('Arrow') && sel.length) {
    e.preventDefault(); const s = e.shiftKey ? 10 : 1;
    nudge(k === 'ArrowLeft' ? -s : k === 'ArrowRight' ? s : 0, k === 'ArrowUp' ? -s : k === 'ArrowDown' ? s : 0); return;
  }
  if (k === 'PageDown' || (present && (k === 'ArrowRight' || k === 'ArrowDown'))) { e.preventDefault(); goto(cur + 1); return; }
  if (k === 'PageUp' || (present && (k === 'ArrowLeft' || k === 'ArrowUp'))) { e.preventDefault(); goto(cur - 1); return; }
  if (k === '[') { order('bwd'); return; }
  if (k === ']') { order('fwd'); return; }
  if (k === '?') { $('dHelp').showModal(); return; }
  if (k === 'Enter' && sel.length === 1 && sel[0].k === 'text') { e.preventDefault(); openText({ item: sel[0] }); return; }
  const map = { v: 'select', q: 'lasso', h: 'hand', p: 'pen', b: 'brush', m: 'hl', e: 'erase', k: 'laser', t: 'text', n: 'sticky', u: 'tape', i: 'stamp', x: 'snip' };
  if (map[lk]) { setTool(map[lk]); return; }
  const shp = { s: st.shape, l: 'line', a: 'arrow', r: 'rect', o: 'ellipse' };
  if (shp[lk]) { setShape(shp[lk]); return; }
  if (lk === 'f') openMath(); else if (lk === 'g') openGraph();
});
document.addEventListener('keyup', e => { if (e.key === ' ') { spaceDown = false; updCursor(); } });
window.addEventListener('blur', () => { spaceDown = false; });

/* ================= wiring ================= */
const ACTIONS = {
  image: () => $('fImage').click(), camera: () => $('fCamera').click(), paste: pasteButton,
  formula: () => openMath(), graph: () => openGraph(),
  table: b => { const m = $('tableMenu'); if (!m.hidden) { m.hidden = true; return; } finishEdit(); popNear(m, b); },
  audio: () => { const bar = $('abar'); bar.hidden = !bar.hidden; if (!bar.hidden) refreshAudio(); },
  sticker: b => { const m = $('stickerMenu'); if (!m.hidden) { m.hidden = true; return; } finishEdit(); popNear(m, b); },
  dictate: () => toggleDictate(),
  speak: () => toggleSpeak(),
  zoombox: () => zoomToggle(),
  study: () => openStudy(),
  screen: () => captureScreen()
};
function buildStyleBar() {
  const box = $('colors');
  INK.forEach((c, i) => {
    const b = h('button', { class: 'sw', type: 'button', style: 'background:' + c[0], title: c[1], 'aria-label': c[1], 'aria-pressed': i === 0 });
    b.onclick = () => pickColor(c[0]); box.append(b);
  });
  $('ccolor').addEventListener('input', e => pickColor(e.target.value, true));
  $('size').addEventListener('input', e => { const v = +e.target.value, sk = SIZEKEY[tool]; if (sk) sizes[sk] = v; $('sizev').textContent = v; updCursor(); });
  $('alpha').addEventListener('input', e => { st.alpha = +e.target.value; });
  $('fill').onchange = e => { st.fill = e.target.value; };
  $('emode').onchange = e => { st.emode = e.target.value; };
  const tog = (id, key) => { $(id).onclick = () => { st[key] = !st[key]; $(id).setAttribute('aria-pressed', st[key]); lsSet('np-' + key, st[key] ? '1' : ''); }; if (lsGet('np-' + key) === '1') { st[key] = true; $(id).setAttribute('aria-pressed', 'true'); } };
  tog('dash', 'dash'); tog('snap', 'snap'); tog('stylus', 'stylus'); tog('smart', 'smart');
  Object.keys(FONTS).forEach(k => $('tfont').append(h('option', { value: k, text: FONTS[k][0] })));
  Object.keys(STICKY).forEach(k => $('tbg').append(h('option', { value: k, text: STICKY[k][0] })));
  Object.keys(PAPERS).forEach(k => $('ppaper').append(h('option', { value: k, text: PAPERS[k] })));
  Object.keys(PCOLORS).forEach(k => $('pcol').append(h('option', { value: k, text: PCOLORS[k][0] })));
  SNIPS.forEach(([l, s]) => $('fsnip').append(h('button', { type: 'button', text: l, title: s, onclick: () => insertAtCursor($('fx'), s) })));
  $('tfont').onchange = e => applyTextProp('font', e.target.value);
  $('tsize').onchange = e => applyTextProp('size', clamp(+e.target.value || 22, 6, 300));
  $('tbold').onclick = () => applyTextProp('bold', $('tbold').getAttribute('aria-pressed') !== 'true');
  $('tital').onclick = () => applyTextProp('italic', $('tital').getAttribute('aria-pressed') !== 'true');
  $('talign').onchange = e => applyTextProp('align', e.target.value);
  $('tbg').onchange = e => applyTextProp('bg', e.target.value);
  $('bRuler').onclick = () => toggleInst('ruler'); $('bProt').onclick = () => toggleInst('prot');
}
function pickColor(c, fromInput) {
  st.color = c; if (!fromInput) $('ccolor').value = c;
  [...$('colors').children].forEach(x => { const ink = INK.find(i => i[1] === x.title); x.setAttribute('aria-pressed', !!ink && ink[0] === c); });
  if (ed && ed.kind === 'text') { ed.it.color = c; styleEditor(); setTimeout(() => $('ted').focus(), 0); return; }
  if (ed && ed.kind === 'cell') { ed.it.color = c; styleEditor(); redraw(); setTimeout(() => $('ted').focus(), 0); return; }
  if ((tool === 'select' || tool === 'lasso') && sel.length && applyColor(c)) return;
  if (tool === 'select' || tool === 'lasso' || tool === 'hand' || tool === 'erase' || tool === 'laser') setTool('pen'); else updCursor();
}
function wire() {
  document.querySelectorAll('[data-icon]').forEach(el => { el.outerHTML = icon(el.dataset.icon); });
  document.querySelectorAll('dialog').forEach(d => {
    d.addEventListener('cancel', () => { d.returnValue = 'cancel'; });
    d.querySelectorAll('button[value="cancel"]').forEach(b => { b.type = 'button'; b.onclick = () => d.close('cancel'); });
  });
  $('undo').onclick = undo; $('redo').onclick = redo;
  $('prev').onclick = () => goto(cur - 1); $('next').onclick = () => goto(cur + 1);
  $('addpage').onclick = addPage; $('pdup').onclick = dupPage; $('pdel').onclick = delPage;
  $('tplBtn').onclick = openTemplates; $('searchBtn').onclick = openSearch;
  $('zin').onclick = () => setZoom(zoom * 1.2); $('zout').onclick = () => setZoom(zoom / 1.2); $('zlabel').onclick = fitZoom;
  $('togglePages').onclick = () => {
    const on = document.body.classList.toggle('show-pages'); $('togglePages').setAttribute('aria-pressed', on); lsSet('np-pages', on ? '1' : '');
    buildPages();
  };
  $('pagecfg').onclick = openPageCfg;
  $('present').onclick = enterPresent; $('pexit').onclick = exitPresent;
  $('pprev').onclick = () => goto(cur - 1); $('pnext').onclick = () => goto(cur + 1);
  $('plaser').onclick = () => setTool('laser'); $('ppen').onclick = () => setTool('pen');
  $('help').onclick = () => $('dHelp').showModal();
  $('books').onclick = () => { finishEdit(); saveNow(); listBooks(); $('dBooks').showModal(); };
  $('bnew').onclick = newNotebook; $('bopen').onclick = () => $('fBook').click();
  $('bookname').addEventListener('change', () => { document.title = ($('bookname').value || 'Notes') + ' · NotePad Studio'; dirty(); });
  $('bookname').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
  $('theme').onclick = () => { const order = ['auto', 'light', 'dark'], t = order[(order.indexOf(lsGet('np-theme') || 'auto') + 1) % 3]; lsSet('np-theme', t); applyTheme(); toast('Theme: ' + t); };
  const em = $('exportMenu'), eb = $('exportBtn');
  eb.onclick = e => {
    e.stopPropagation(); const open = em.hidden; em.hidden = !open; eb.setAttribute('aria-expanded', open);
    if (open) { const r = eb.getBoundingClientRect(); em.style.top = (r.bottom + 6) + 'px'; em.style.left = Math.max(8, Math.min(r.right - em.offsetWidth, innerWidth - em.offsetWidth - 8)) + 'px'; }
  };
  em.onclick = e => {
    const a = e.target.closest('[data-act]'); if (!a) return; em.hidden = true; eb.setAttribute('aria-expanded', 'false');
    ({ pdf1: () => exportPdf(false), pdfall: () => exportPdf(true), png: exportPng, print: printAll, share: openShare, pptx: exportPptx, docx: exportDocx, md: () => exportZip('md'), imgzip: () => exportZip('img'), savefile: saveBookFile, openfile: () => $('fBook').click(), importpdf: () => $('fPdf').click(), importimgpages: () => $('fImgPages').click() })[a.dataset.act]();
  };
  // "More" menu: less-used actions, so the top bar fits without scrolling
  const mm = $('moreMenu'), mb = $('moreBtn');
  mb.onclick = e => {
    e.stopPropagation(); const open = mm.hidden; mm.hidden = !open; mb.setAttribute('aria-expanded', open);
    if (open) { const r = mb.getBoundingClientRect(); mm.style.top = (r.bottom + 6) + 'px'; mm.style.left = Math.max(8, Math.min(r.right - mm.offsetWidth, innerWidth - mm.offsetWidth - 8)) + 'px'; }
  };
  mm.addEventListener('click', e => { if (e.target.closest('button')) { mm.hidden = true; mb.setAttribute('aria-expanded', 'false'); } });
  $('moreTimer').onclick = () => setTimeout(() => openTimerMenu(mb), 0);
  $('moreLive').onclick = () => $('liveBtn').click();

/* ================= numbering tool bar ================= */
$('stmStyle').value = st.stampStyle; $('stmShape').value = st.stampShape;
$('stmStyle').onchange = () => { st.stampStyle = $('stmStyle').value; lsSet('np-stmstyle', st.stampStyle); setStampN(nextStampN()); };
$('stmShape').onchange = () => { st.stampShape = $('stmShape').value; lsSet('np-stmshape', st.stampShape); };
$('stmNext').onchange = () => setStampN(+$('stmNext').value);
$('stmReset').onclick = () => { setStampN(1); toast(t('The next tap places number 1.')); };

  document.addEventListener('pointerdown', e => {
    if (!mm.hidden && !e.target.closest('#moreMenu,#moreBtn')) { mm.hidden = true; mb.setAttribute('aria-expanded', 'false'); }
    if (!em.hidden && !e.target.closest('.menuwrap')) { em.hidden = true; eb.setAttribute('aria-expanded', 'false'); }
    if (!$('shapeMenu').hidden && !e.target.closest('#shapeMenu,#t-shape')) $('shapeMenu').hidden = true;
    if (!$('tableMenu').hidden && !e.target.closest('#tableMenu,#t-table')) $('tableMenu').hidden = true;
    if (!$('stickerMenu').hidden && !e.target.closest('#stickerMenu,#t-sticker')) $('stickerMenu').hidden = true;
    if (ed && !e.target.closest('#ted,.stylebar,#c,#t-dictate')) finishEdit();
  });
  $('fImage').onchange = async e => { const fs = [...e.target.files]; e.target.value = ''; for (const f of fs) await addImageFile(f); };
  $('fCamera').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    await addImageFile(f);
    const it = sel[0]; if (it && it.k === 'image') setTimeout(() => openScan(it), 300); // straighten a photographed page straight away
  };
  $('fPdf').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) importPdf(f); };
  $('fBook').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) openBookFile(f); };
  $('fImgPages').onchange = e => { const fs = [...e.target.files]; e.target.value = ''; if (fs.length) importImagePages(fs); };
  wireAudio(); wireZoom(); wireTimer(); wireScan(); buildStickers(); wireTour(); wireCmd();
  $('atrans').onclick = transcribe;
  $('ocrCopy').onclick = () => { const v = $('ocrT').value; (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(() => toast('Text copied')).catch(() => { $('ocrT').select(); toast('Press Ctrl+C to copy'); }); };
  $('langSel').value = LANG; $('langSel').onchange = e => setLang(e.target.value);
  buildPresets();
  $('ptag').onclick = () => {
    const t = prompt('Tags for page ' + (cur + 1) + ', separated by commas', (P().tags || []).join(', ')); if (t === null) return;
    P().tags = [...new Set(t.split(',').map(s => s.trim().replace(/^#/, '')).filter(Boolean))].slice(0, 20); buildPages(); dirty();
  };
  $('pfilter').onchange = buildPages;
  $('stFrom').onchange = studyCount; $('stStart').onclick = studyStart; $('stAgainAll').onclick = studyStart;
  $('stShow').onclick = () => { $('stA').hidden = false; $('stBtns1').hidden = true; $('stBtns2').hidden = false; };
  $('stAgain').onclick = () => studyAnswer(false); $('stGood').onclick = () => studyAnswer(true);
  $('stTemplate').onclick = () => { $('dStudy').close(); addTemplatePage('flashstudy'); };
  $('lvClass').onchange = () => { $('lvAuto').disabled = !$('lvClass').checked; if (!$('lvClass').checked) $('lvAuto').checked = false; };
  $('ghHist').onclick = () => { $('dCloud').close(); openHistory(); };
  $('pmark').onclick = toggleBookmark;
  $('bmsel').onchange = e => { const v = e.target.value; e.target.value = ''; if (v !== '') goto(+v); };
  $('pwOk').addEventListener('click', e => {
    const a = $('pw1').value, b = $('pw2').value;
    if (!a) { e.preventDefault(); $('pwE').textContent = 'Type the password.'; return; }
    if (!$('pw2').hidden && (a.length < 4 || a !== b)) { e.preventDefault(); $('pwE').textContent = a.length < 4 ? 'Use at least 4 characters.' : 'The two passwords are different.'; }
  });
  $('cloudBtn').onclick = () => openCloud();
  $('ghSignIn').onclick = () => ghStartSignIn(true);
  $('ghSignInAgain').onclick = () => ghStartSignIn(false);
  $('ghConnect').onclick = ghConnect; $('ghDisc').onclick = ghDisconnect; $('ghSyncBtn').onclick = () => ghSync(true);
  $('ghTok').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ghConnect(); } });
  $('ghRepo').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ghConnect(); } });
  $('liveBtn').onclick = () => { $('lvName').value = LV.name; lvUI(); $('dLive').showModal(); };
  $('lvStart').onclick = lvStart;
  $('lvJoinBtn').onclick = () => { if (LV.pending) lvJoin(LV.pending); };
  $('lvName').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); (LV.pending ? $('lvJoinBtn') : $('lvStart')).click(); } });
  $('dLive').addEventListener('close', () => { if (LV.pending && !LV.peer) { LV.pending = null; $('lvStart').hidden = false; $('lvJoinBtn').hidden = true; history.replaceState(null, '', location.pathname); } });
  $('lvCopy').onclick = () => { const v = $('lvLink').value; (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(() => toast('Invite link copied')).catch(() => { $('lvLink').select(); toast('Copy the link from the box'); }); };
  $('lvEnd').onclick = () => { lvStop(); toast('You left the live session. Your copy is kept.'); };
  $('shQuick').onclick = () => showLink(appUrl() + '#nb=' + shareZ);
  $('shGist').onclick = shareGist;
  $('vcopy').onclick = saveSharedCopy;
  $('vclose').onclick = () => { history.replaceState(null, '', location.pathname); location.reload(); };
  $('sidx').onclick = indexHandwriting;
  window.addEventListener('hashchange', () => { if (/^#(nb|gist|live)=/.test(location.hash)) location.reload(); });
  window.addEventListener('resize', () => { if (fit) setup(); else { updateView(); draw(); } });
  // The options bar can need one row for one tool and two for another. Keep it at its tallest so the page doesn't jump up and down.
  const bar = document.querySelector('.stylebar');
  if (window.ResizeObserver) {
    let tallest = 0, width = innerWidth;
    new ResizeObserver(() => {
      if (innerWidth !== width) { width = innerWidth; tallest = 0; bar.style.minHeight = ''; return; }
      if (bar.offsetHeight > tallest) { tallest = bar.offsetHeight; bar.style.minHeight = tallest + 'px'; }
    }).observe(bar);
  }
  if (window.ResizeObserver) { let lastW = 0, lastH = 0; new ResizeObserver(() => { const w = desk.clientWidth, hh = desk.clientHeight; if (w !== lastW || hh !== lastH) { const grew = w !== lastW; lastW = w; lastH = hh; if (!P()) return; if (fit && grew) setup(); else { updateView(); draw(); } } }).observe(desk); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { finishEdit(); saveNow(); } });
  window.addEventListener('pagehide', () => { finishEdit(); saveNow(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { endFast(); redraw(); });
}
function applyTheme() {
  const th = lsGet('np-theme') || 'auto';
  if (th === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', th);
  const b = $('theme'); if (b) { b.innerHTML = icon(th === 'dark' ? 'moon' : th === 'light' ? 'sun' : 'auto') + '<span>' + t('Theme') + ': ' + t({ auto: 'Automatic', light: 'Light', dark: 'Dark' }[th]) + '</span>'; }
}

/* ================= start ================= */
async function init() {
  startTranslation();
  applyTheme(); buildRail(); buildStyleBar(); wire(); applyTheme();
  if (lsGet('np-pages') === '1' || (lsGet('np-pages') === null && innerWidth > 1100)) { document.body.classList.add('show-pages'); $('togglePages').setAttribute('aria-pressed', 'true'); }
  setTool('pen'); ghStatus(GH.token ? 'ok' : '');
  let b = null;
  try {
    await DB.open();
    const id = lsGet('np-last'); if (id) b = await DB.get(id);
    if (!b) { const all = await DB.all(); b = all.sort((a, c) => c.updated - a.updated)[0]; }
  } catch (_) { toast('This browser is blocking storage, so notes will not be kept after you close the page. Use Save / Export to keep them.', null, null, 9000); }
  if (await openShared()) return;
  const firstRun = !b;
  if (b && b.lock) { loadBook(newBook('Locked')); if (!await openRecord(b)) await openNewest(b.id); }
  else loadBook(b || newBook('My notes'));
  if (firstRun) { saveNow(); if (!lsGet('np-toured')) setTimeout(() => toast('Welcome to NotePad Studio! Want a 1-minute tour?', 'Take the tour', startTour, 15000), 500); }
  const lm = location.hash.match(/^#live=([\w-]+)/); if (lm) lvInvite(lm[1]);
  if (new URLSearchParams(location.search).get('code')) await ghCallback();
  else if (GH.token && GH.repo) setTimeout(() => ghSync(), 1500);
  if (NEW_HOME && OLD_HOMES.includes(location.hostname)) {
    toast('NotePad Studio has moved to notepad.techarcanist.com. To bring your notebooks: sync them with Cloud and sign in there, or download each one (Save / Export → Download notebook file) and open it there.', 'Go to new address', () => { location.href = NEW_HOME; }, 60000);
  }
  if (window.top !== window.self) { try { window.top.location = location.href; } catch (_) { document.body.innerHTML = ''; } } // never run inside another site's frame
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => { });
}
init();
