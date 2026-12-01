/* ================= GitHub storage (each person's own private repository) ================= */
const GH = { token: lsGet('np-gh-token') || '', mode: 'pat', refresh: '', exp: 0, rexp: 0, refreshing: null, repo: lsGet('np-gh-repo') || '', branch: '', busy: false, again: false, timer: 0, last: +(lsGet('np-gh-last') || 0) };
(() => { // a saved "Sign in with GitHub" session takes priority over a personal token
  let a = null; try { a = JSON.parse(lsGet('np-gh-auth') || 'null'); } catch (_) { a = null; }
  if (a && a.token) Object.assign(GH, { mode: 'app', token: a.token, refresh: a.refresh || '', exp: a.exp || 0, rexp: a.rexp || 0 });
})();
function setAuth(j) {
  Object.assign(GH, { mode: 'app', token: j.access_token, refresh: j.refresh_token || '', exp: j.expires_in ? Date.now() + j.expires_in * 1000 : 0, rexp: j.refresh_token_expires_in ? Date.now() + j.refresh_token_expires_in * 1000 : 0 });
  lsSet('np-gh-auth', JSON.stringify({ token: GH.token, refresh: GH.refresh, exp: GH.exp, rexp: GH.rexp }));
}
function signedOut(msg) {
  GH.token = ''; GH.mode = 'pat'; lsSet('np-gh-auth', ''); clearTimeout(GH.timer);
  ghStatus('err', msg); toast(msg, signinReady() ? 'Sign in' : null, () => ghStartSignIn(false), 12000);
}
async function ensureToken() { // sign-in tokens last 8 hours; renew them quietly with the refresh token
  if (GH.mode !== 'app' || !GH.exp || GH.exp - Date.now() > 5 * 60e3) return;
  if (!GH.refresh || (GH.rexp && GH.rexp < Date.now())) { signedOut('Your GitHub sign-in expired. Sign in again to keep syncing.'); throw Object.assign(new Error('Signed out'), { status: 401, quiet: true }); }
  if (!GH.refreshing) GH.refreshing = (async () => {
    const r = await fetch(AUTH_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: GH.refresh }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.access_token) { signedOut('Your GitHub sign-in expired. Sign in again to keep syncing.'); throw Object.assign(new Error('Signed out'), { status: 401, quiet: true }); }
    setAuth(j);
  })().finally(() => { GH.refreshing = null; });
  await GH.refreshing;
}
async function ghStartSignIn(install) {
  if (!signinReady()) { openCloud(); return; }
  finishEdit(); await saveNow();
  const s = b64u(crypto.getRandomValues(new Uint8Array(18)));
  lsSet('np-gh-state', s);
  location.href = install ? 'https://github.com/apps/' + GH_APP.slug + '/installations/new?state=' + s
    : 'https://github.com/login/oauth/authorize?client_id=' + encodeURIComponent(GH_APP.clientId) + '&state=' + s + '&redirect_uri=' + encodeURIComponent(location.origin + '/'); // come back to this same address
}
async function ghCallback() { // GitHub sends people back here with ?code=…&state=…
  const q = new URLSearchParams(location.search), code = q.get('code'), state = q.get('state');
  if (!code) return;
  history.replaceState(null, '', location.pathname + location.hash);
  const want = lsGet('np-gh-state'); lsSet('np-gh-state', '');
  if (!state || !want || state !== want) { toast('Sign-in was stopped for your safety because it did not start on this page. Please try again.', null, null, 9000); return; }
  try {
    toast('Signing in…', null, null, 30000);
    const r = await fetch(AUTH_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.access_token) throw new Error(j.error || 'GitHub did not complete the sign-in.');
    setAuth(j); GH.repo = ''; GH.branch = ''; lsSet('np-gh-repo', '');
    await ghFindRepo();
  } catch (e) { toast('Sign-in failed: ' + e.message, null, null, 9000); }
}
async function ghFindRepo() {
  const inst = await gh('/user/installations'), mine = (inst.installations || []).filter(i => i.app_slug === GH_APP.slug), repos = [];
  for (const i of mine) { const r = await gh('/user/installations/' + i.id + '/repositories?per_page=100'); repos.push(...(r.repositories || [])); }
  $('toast').hidden = true;
  if (!repos.length) { openCloud('Almost done: click “2 · Connect with GitHub” and give NotePad Studio access to your notes repository.'); return; }
  const pref = repos.find(r => r.name === 'notepad-notes');
  if (repos.length === 1 || pref) { await ghUseRepo(pref || repos[0]); return; }
  openCloud('Which repository should hold your notes?');
  const s = $('ghPickSel'); s.innerHTML = '';
  repos.forEach(r => s.append(h('option', { value: r.full_name, text: r.full_name + (r.private ? '' : ' (public!)') })));
  $('ghPick').hidden = false;
  $('ghPickOk').onclick = () => ghUseRepo(repos.find(r => r.full_name === s.value));
}
async function ghUseRepo(r) {
  if (!r) return;
  if (!r.private && !confirm(r.full_name + ' is PUBLIC, so anyone could read your notes. Use it anyway?')) return;
  GH.repo = r.full_name; GH.branch = r.default_branch || 'main'; lsSet('np-gh-repo', GH.repo);
  $('ghPick').hidden = true; $('ghGate').hidden = true; ghUI();
  toast('Signed in. Your notes now save privately to ' + GH.repo + '.', null, null, 6000);
  await ghSync(true);
}
function openCloud(gateMsg) {
  finishEdit();
  $('ghGate').textContent = gateMsg || ''; $('ghGate').hidden = !gateMsg;
  ghUI(); ghMsg(''); if (!$('dCloud').open) $('dCloud').showModal();
}
/* Free use without signing in is one page per notebook; signing in (free) unlocks more. */
function allowPages(total) {
  if (total <= 1 || !signinReady() || (GH.token && GH.repo) || viewOnly || LV.peer) return true;
  openCloud('Sign in with GitHub to add more pages. It’s free, and your notes are saved privately on your own GitHub.');
  return false;
}
const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/svg+xml': 'svg', 'image/gif': 'gif', 'image/webp': 'webp', 'audio/webm': 'webm', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/mpeg': 'mp3' };
const MIME = Object.fromEntries(Object.entries(EXT).map(([k, v]) => [v, k]));
async function gh(path, opts) {
  opts = opts || {};
  await ensureToken();
  const headers = { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + GH.token, 'X-GitHub-Api-Version': '2022-11-28' };
  if (opts.body) headers['Content-Type'] = 'application/json';
  const r = await fetch('https://api.github.com' + path, { method: opts.method || 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined, cache: 'no-store' });
  if (r.status === 204) return null;
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && GH.mode === 'app') { signedOut('Your GitHub sign-in has ended. Sign in again to keep syncing.'); throw Object.assign(new Error('Signed out'), { status: 401, quiet: true }); }
  if (!r.ok) { const e = new Error(j.message || ('GitHub error ' + r.status)); e.status = r.status; throw e; }
  return j;
}
async function sha1(s) { const d = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s)); return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join(''); }
async function dataToB64(d) { const m = d.match(/^data:[^,]*?(;base64)?,/); if (m && m[1]) return d.slice(m[0].length); return b64e(await (await fetch(d)).arrayBuffer()); }
function ghMsg(t) { $('ghMsg').textContent = t || ''; }
function ghStatus(s, msg) {
  const b = $('cloudBtn'); b.classList.remove('ok', 'err', 'busy'); if (s) b.classList.add(s);
  $('cloudLbl').textContent = !(GH.token && GH.repo) ? (signinReady() ? 'Sign in' : 'Cloud') : s === 'busy' ? 'Syncing…' : s === 'err' ? 'Sync problem' : 'Synced';
  b.title = msg || (GH.token ? 'Saved to GitHub: ' + GH.repo : 'Save notes to your own GitHub so you can open them on any device');
  if ($('dCloud').open) { ghUI(); if (msg) ghMsg(msg); }
}
function ghUI() {
  const on = !!(GH.token && GH.repo), ready = signinReady();
  $('ghOn').hidden = !on; $('ghSign').hidden = on || !ready; $('ghAdv').hidden = on;
  if (!ready) $('ghAdv').open = true;
  $('ghTitle').textContent = on ? 'Your notes on GitHub' : ready ? 'Sign in to save your notes' : 'Save notes to your GitHub';
  if (on) {
    $('ghWhere').textContent = GH.repo; $('ghOpenRepo').href = 'https://github.com/' + GH.repo;
    $('ghLast').textContent = GH.last ? 'Last synced ' + new Date(GH.last).toLocaleString() : 'Not synced yet.';
  } else $('ghRepo').value = GH.repo;
}
function ghSoon() { if (!GH.token || !GH.repo || viewOnly) return; clearTimeout(GH.timer); GH.timer = setTimeout(() => ghSync(), 12000); }
async function ghConnect() {
  const token = $('ghTok').value.trim(), repo = $('ghRepo').value.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/, '').replace(/\/+$/, '');
  if (!token || !/^[\w.-]+\/[\w.-]+$/.test(repo)) { ghMsg('Enter your token and the repository as owner/name, for example your-name/my-notes.'); return; }
  GH.token = token; GH.mode = 'pat'; GH.exp = 0; lsSet('np-gh-auth', ''); GH.repo = repo; GH.branch = ''; ghMsg('Checking…');
  try {
    const r = await gh('/repos/' + repo);
    if (!r.private && !confirm('This repository is PUBLIC, so anyone could read your notes. Connect anyway?')) { GH.token = ''; ghMsg('Cancelled. Use a private repository.'); return; }
    if (r.permissions && !r.permissions.push) throw new Error('This token can read but not write. Give it “Contents: Read and write”.');
    GH.branch = r.default_branch || 'main';
    lsSet('np-gh-token', $('ghRemember').checked ? token : ''); lsSet('np-gh-repo', repo); $('ghTok').value = '';
    ghUI(); ghMsg('Connected. Syncing your notebooks…'); await ghSync(true);
  } catch (e) {
    GH.token = ''; ghUI();
    ghMsg(e.status === 404 ? 'Repository not found, or the token has no access to it. Check the name and that the token includes this repository.' : e.status === 401 ? 'GitHub did not accept that token.' : e.message);
  }
}
function ghDisconnect() {
  if (!confirm('Disconnect from GitHub on this device? Your notebooks stay in this browser and on GitHub.')) return;
  GH.token = ''; GH.mode = 'pat'; lsSet('np-gh-token', ''); lsSet('np-gh-auth', ''); clearTimeout(GH.timer); ghUI(); ghStatus(''); ghMsg('Disconnected.');
}
async function ghHead(retry) {
  try {
    const ref = await gh('/repos/' + GH.repo + '/git/ref/heads/' + GH.branch), c = await gh('/repos/' + GH.repo + '/git/commits/' + ref.object.sha);
    return { commit: ref.object.sha, tree: c.tree.sha };
  } catch (e) {
    if (!retry && (e.status === 409 || e.status === 404)) { // brand-new empty repository: give it a first commit
      await gh('/repos/' + GH.repo + '/contents/README.md', { method: 'PUT', body: { message: 'Set up NotePad Studio notes', content: btoa('# My NotePad Studio notes\n\nThis private repository holds notebooks saved by NotePad Studio. Edit them in the app.\n'), branch: GH.branch } });
      return ghHead(true);
    }
    throw e;
  }
}
async function ghPack(rec) {
  if (rec.lock) { const o = Object.assign({}, rec); delete o.gh; return { json: JSON.stringify(o), assets: [] }; }
  const assets = [], seen = new Set(), pagesOut = [];
  for (const pg of rec.pages || []) {
    const items = [];
    for (const it of pg.items || []) {
      if (it.k === 'image' && typeof it.src === 'string' && it.src.startsWith('data:')) {
        const src = it.src, mime = (src.match(/^data:([^;,]+)/) || [])[1] || '', name = (await sha1(src)) + '.' + (EXT[mime] || 'bin');
        if (!seen.has(name)) { seen.add(name); assets.push({ path: 'assets/' + name, b64: () => dataToB64(src) }); }
        items.push(Object.assign({}, it, { src: 'gh:' + name }));
      } else items.push(it);
    }
    pagesOut.push(Object.assign({}, pg, { items }));
  }
  const audio = [];
  for (const a of rec.audio || []) {
    if (!a.blob) continue;
    const name = a.id + '.' + (EXT[(a.mime || '').split(';')[0]] || 'webm');
    assets.push({ path: 'audio/' + name, b64: async () => b64e(await a.blob.arrayBuffer()) });
    audio.push({ id: a.id, name: a.name, mime: a.mime, dur: a.dur, file: name, text: a.text, chunks: a.chunks });
  }
  return { json: JSON.stringify({ app: 'notepad-studio', version: 3, id: rec.id, name: rec.name, folder: rec.folder || '', tags: rec.tags || [], created: rec.created, updated: rec.updated, pages: pagesOut, audio }), assets };
}
async function ghUnpack(doc, getAsset) {
  if (doc.lock) return Object.assign({}, doc);
  const pagesIn = [];
  for (const pg of doc.pages || []) {
    const items = [];
    for (const it of pg.items || []) {
      if (it.k === 'image' && typeof it.src === 'string' && it.src.startsWith('gh:')) {
        const name = it.src.slice(3);
        try { items.push(Object.assign({}, it, { src: 'data:' + (MIME[name.split('.').pop()] || 'application/octet-stream') + ';base64,' + await getAsset('assets/' + name) })); } catch (_) { /* missing picture */ }
      } else items.push(it);
    }
    pagesIn.push(Object.assign({}, pg, { items }));
  }
  const audio = [];
  for (const a of doc.audio || []) { try { audio.push({ id: a.id, name: a.name, mime: a.mime, dur: a.dur, text: a.text, chunks: a.chunks, blob: new Blob([b64d(await getAsset('audio/' + a.file))], { type: a.mime }) }); } catch (_) { /* skip */ } }
  return { id: doc.id, name: doc.name, folder: doc.folder || '', tags: doc.tags || [], created: doc.created, updated: doc.updated, pages: pagesIn, audio };
}
async function ghSync(manual) {
  if (!GH.token || !GH.repo || viewOnly || !DB.db) return;
  if (GH.busy) { GH.again = true; return; }
  GH.busy = true; ghStatus('busy');
  let reload = null;
  try {
    if (!GH.branch) { const r = await gh('/repos/' + GH.repo); GH.branch = r.default_branch || 'main'; }
    if (book) await saveNow();
    const head = await ghHead();
    const tree = await gh('/repos/' + GH.repo + '/git/trees/' + head.tree + '?recursive=1');
    const files = new Map((tree.tree || []).filter(t => t.type === 'blob').map(t => [t.path, t.sha]));
    const blobB64 = async sha => (await gh('/repos/' + GH.repo + '/git/blobs/' + sha)).content.replace(/\s/g, '');
    const getAsset = async path => { const sha = files.get(path); if (!sha) throw new Error('missing ' + path); return blobB64(sha); };
    const locals = new Map((await DB.all()).map(b => [b.id, b]));
    const deleted = new Set(JSON.parse(lsGet('np-gh-deleted') || '[]'));
    const changes = []; let pulled = 0;
    for (const [path, sha] of files) {
      const m = path.match(/^notebooks\/([\w-]+)\.json$/); if (!m) continue;
      const id = m[1];
      if (deleted.has(id)) { changes.push({ path, mode: '100644', type: 'blob', sha: null }); continue; }
      const local = locals.get(id), base = local && local.gh && local.gh.sha;
      if (local && base === sha) continue;
      const doc = JSON.parse(new TextDecoder().decode(b64d(await blobB64(sha))));
      const localChanged = local && (!local.gh || local.updated > local.gh.at);
      if (local && localChanged) {
        if (base || local.updated < (doc.updated || 0)) { // changed on two devices: keep the other version as a separate copy
          const copy = await ghUnpack(doc, getAsset); copy.id = uid(); copy.name = (copy.name || 'Notebook') + ' (from another device)'; delete copy.gh; await DB.put(copy); pulled++;
        }
        continue;
      }
      const rec = await ghUnpack(doc, getAsset); rec.id = id; rec.gh = { sha, at: rec.updated }; await DB.put(rec); pulled++;
      if (book && book.id === id) reload = rec;
    }
    const pushed = [];
    for (const rec of await DB.all()) {
      if (/^(live-|shared)/.test(rec.id)) continue;
      if (!rec.gh && !rec.lock && (rec.pages || []).every(p => !(p.items || []).length)) continue; // untouched blank notebook
      const path = 'notebooks/' + rec.id + '.json';
      if (rec.gh && rec.updated <= rec.gh.at && files.has(path)) continue;
      const pack = await ghPack(rec);
      for (const a of pack.assets) {
        if (files.has(a.path)) continue;
        const bl = await gh('/repos/' + GH.repo + '/git/blobs', { method: 'POST', body: { content: await a.b64(), encoding: 'base64' } });
        changes.push({ path: a.path, mode: '100644', type: 'blob', sha: bl.sha }); files.set(a.path, bl.sha);
      }
      const jb = await gh('/repos/' + GH.repo + '/git/blobs', { method: 'POST', body: { content: pack.json, encoding: 'utf-8' } });
      changes.push({ path, mode: '100644', type: 'blob', sha: jb.sha }); pushed.push([rec, jb.sha]);
    }
    if (changes.length) {
      const t = await gh('/repos/' + GH.repo + '/git/trees', { method: 'POST', body: { base_tree: head.tree, tree: changes } });
      const c = await gh('/repos/' + GH.repo + '/git/commits', { method: 'POST', body: { message: 'NotePad Studio sync (' + pushed.length + ' notebook' + (pushed.length === 1 ? '' : 's') + ')', tree: t.sha, parents: [head.commit] } });
      await gh('/repos/' + GH.repo + '/git/refs/heads/' + GH.branch, { method: 'PATCH', body: { sha: c.sha } });
    }
    for (const [rec, sha] of pushed) {
      const info = { sha, at: rec.updated };
      if (book && rec.id === book.id) { book.gh = info; await saveNow(); } else { rec.gh = info; await DB.put(rec); }
    }
    lsSet('np-gh-deleted', '[]'); GH.last = Date.now(); lsSet('np-gh-last', String(GH.last));
    if (reload && book && reload.id === book.id && !ed && !drag) {
      if (reload.lock) { const k = keys[reload.id]; if (k) { try { loadBook(await unsealWith(reload, k)); } catch (_) { /* keep current */ } } }
      else loadBook(reload);
      toast('Updated with changes from your other device');
    } else if (pulled && book && !book.gh && pages.every(p => !p.items.length) && !ed) {
      // a fresh, empty notebook on a new device: switch to the most recently edited synced one
      const newest = (await DB.all()).filter(r => !r.lock && r.id !== book.id && r.gh).sort((a, c) => c.updated - a.updated)[0];
      if (newest) { await DB.del(book.id).catch(() => { }); loadBook(newest); toast('Your notebooks from GitHub are here. Open others from Notebooks.'); }
    }
    const msg = (pushed.length || pulled) ? 'Synced: ' + pushed.length + ' sent, ' + pulled + ' received' : 'Everything is up to date';
    ghStatus('ok', msg); if (manual) toast(msg);
    if ($('dBooks').open) listBooks();
  } catch (e) {
    const msg = e.status === 401 ? 'GitHub no longer accepts your token. Reconnect in Cloud.' : e.status === 403 || e.status === 404 ? 'GitHub refused access. Check the token still has Contents: Read and write on ' + GH.repo + '.' : 'Sync problem: ' + (e.message || e);
    if (!e.quiet) { ghStatus('err', msg); if (manual) toast(msg); }
  }
  GH.busy = false;
  if (GH.again) { GH.again = false; ghSoon(); }
}

/* ================= view-only share links ================= */
async function deflate(str) { return new Uint8Array(await new Response(new Blob([str]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); }
async function inflate(bytes) { return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); }
const b64u = a => b64e(a).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64ud = s => b64d(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
let viewOnly = false, shareZ = '';
const appUrl = () => location.origin + location.pathname;
async function openShare() {
  finishEdit(); await saveNow();
  $('shOut').hidden = true; $('shMsg').textContent = keys[book.id] ? '⚠ This notebook has a password. A share link contains it without the password.' : '';
  $('shQuick').disabled = true; $('shQuickInfo').textContent = 'Checking size…';
  $('shGist').disabled = !GH.token;
  $('shGistInfo').textContent = !GH.token ? 'Connect your GitHub in Cloud first.'
    : GH.mode === 'app' ? 'Uploads a copy to a secret Gist on your GitHub. Only people with the link can find it. Delete the Gist on github.com to stop sharing.'
      : 'Uploads a copy to a secret Gist on your GitHub (your token needs the Gists permission). Only people with the link can find it. Delete the Gist on github.com to stop sharing.';
  $('dShare').showModal();
  try {
    if (!window.CompressionStream) throw new Error('old browser');
    shareZ = b64u(await deflate(JSON.stringify({ name: book.name, pages: pages.map(serPage) })));
    if (shareZ.length > 60000) $('shQuickInfo').textContent = 'This notebook is too big for a quick link (pictures and PDFs make it large). Use the GitHub link below.';
    else { $('shQuickInfo').textContent = 'The notes are packed into the link itself, so nothing is uploaded anywhere. Best for handwriting and text without many pictures.'; $('shQuick').disabled = false; }
  } catch (_) { $('shQuickInfo').textContent = 'Quick links need a newer browser.'; }
}
function showLink(url) {
  const o = $('shOut'); o.value = url; o.hidden = false; o.select();
  // Say the link is ready at once; the browser may hold the automatic copy back (e.g. after a slow upload), so it can't decide the message
  $('shMsg').textContent = 'Link ready. Copy the link above.';
  if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => { if (o.value === url) $('shMsg').textContent = '✓ Link copied. Paste it anywhere to share.'; }).catch(() => { /* keep "Link ready" */ });
}
async function shareGist() {
  $('shMsg').textContent = 'Uploading…';
  try {
    const g = await gh('/gists', { method: 'POST', body: { description: 'NotePad Studio shared notebook: ' + book.name, public: false, files: { 'notebook.notepad.json': { content: JSON.stringify({ app: 'notepad-studio', name: book.name, pages: pages.map(serPage) }) } } } });
    showLink(appUrl() + '#gist=' + g.id);
  } catch (e) {
    if ((e.status === 403 || e.status === 404) && GH.mode === 'app') { // GitHub needs the person to approve the app's newer "Gists" permission
      $('shMsg').textContent = 'GitHub needs your OK before NotePad Studio can make share links. Sign in again and approve the new permission, then try once more.';
      toast('Sign in again to allow share links', signinReady() ? 'Sign in' : null, () => ghStartSignIn(false), 12000);
    } else $('shMsg').textContent = e.status === 403 || e.status === 404 ? 'Your token is missing the Gists permission. On GitHub, edit the token and set Account permissions → Gists to Read and write.' : 'Could not create the link: ' + e.message;
  }
}
async function openShared() {
  const hsh = location.hash; let m, data = null;
  try {
    if ((m = hsh.match(/^#nb=([\w-]+)/))) data = JSON.parse(await inflate(b64ud(m[1])));
    else if ((m = hsh.match(/^#gist=([0-9a-f]+)/i))) {
      toast('Loading shared notebook…', null, null, 30000);
      const g = await (await fetch('https://api.github.com/gists/' + m[1])).json(), f = Object.values(g.files || {})[0];
      if (!f) throw new Error('not found');
      data = JSON.parse(f.truncated ? await (await fetch(f.raw_url)).text() : f.content);
    } else return false;
    if (!data || !Array.isArray(data.pages)) throw new Error('bad');
    viewOnly = true; document.body.classList.add('viewonly'); $('vbar').hidden = false;
    loadBook({ id: 'shared', name: data.name || 'Shared notebook', created: Date.now(), updated: Date.now(), folder: '', tags: [], audio: [], pages: data.pages });
    setTool('hand'); $('toast').hidden = true; $('saved').textContent = 'View only';
    return true;
  } catch (_) { toast('That shared link could not be opened. It may be incomplete or deleted.'); history.replaceState(null, '', location.pathname); return false; }
}
async function saveSharedCopy() {
  if (signinReady() && pages.length > 1 && !(GH.token && GH.repo)) { viewOnly = false; const ok = allowPages(pages.length); viewOnly = true; if (!ok) return; }
  viewOnly = false; document.body.classList.remove('viewonly'); $('vbar').hidden = true;
  book.id = uid(); book.name = (book.name || 'Shared notebook') + ' (copy)'; $('bookname').value = book.name;
  history.replaceState(null, '', location.pathname); unsaved = true; await saveNow(); setTool('pen');
  toast('Saved to your notebooks. You can edit your copy now.');
}

/* ================= live sessions (WebRTC through PeerJS) ================= */
const LV = { peer: null, conns: [], host: false, hostId: '', name: lsGet('np-name') || '', color: '', cursors: new Map(), sent: new Map(), assets: new Map(), ids: new Map(), struct: '', t: 0, applying: false, loading: false, queue: [] };
const withId = it => { if (!it.id) it.id = uid(); return it; };
function lvId(src) { let id = LV.ids.get(src); if (!id) { id = uid(); LV.ids.set(src, id); } return id; }
function itemSig(it) { return JSON.stringify(it, (k, v) => RUNTIME[k] ? undefined : k === 'src' && typeof v === 'string' ? lvId(v) : v); }
const pageMeta = pg => ({ id: pg.id, w: pg.w, h: pg.h, paper: pg.paper, pcolor: pg.pcolor, inf: !!pg.inf, title: pg.title || '', mark: !!pg.mark, tags: pg.tags || [] });
const structSig = () => JSON.stringify(pages.map(pageMeta));
const fullPages = () => pages.map(pg => Object.assign(pageMeta(pg), { items: pg.items.filter(i => !i.live).map(withId) }));
function baselineAll() { LV.struct = structSig(); pages.forEach(pg => LV.sent.set(pg.id, new Map(pg.items.filter(i => !i.live).map(i => [withId(i).id, itemSig(i)])))); }
function packItems(items, conn, assets) {
  return items.map(it => {
    const o = serItem(it);
    if (o.k === 'image' && typeof o.src === 'string' && o.src.startsWith('data:')) { const id = lvId(o.src); if (!conn._assets.has(id)) { conn._assets.add(id); assets[id] = o.src; } o.src = 'lv:' + id; }
    return o;
  });
}
function prepFor(conn, msg) {
  const assets = {}, m = Object.assign({}, msg);
  if (m.up) m.up = packItems(m.up, conn, assets);
  if (m.pages) m.pages = m.pages.map(p => Object.assign({}, p, { items: packItems(p.items || [], conn, assets) }));
  if (Object.keys(assets).length) m.assets = assets;
  return m;
}
function unpackMsg(m) {
  if (m.assets) for (const k in m.assets) LV.assets.set(k, m.assets[k]);
  const fix = it => { if (typeof it.src === 'string' && it.src.startsWith('lv:')) it.src = LV.assets.get(it.src.slice(3)) || ''; return it; };
  if (m.up) m.up.forEach(fix); if (m.pages) m.pages.forEach(p => (p.items || []).forEach(fix));
  delete m.assets; return m;
}
function lvSend(msg) { LV.conns.forEach(c => { if (c.open) { try { c.send(prepFor(c, msg)); } catch (_) { /* dropped */ } } }); }
function relay(msg, except) { LV.conns.forEach(c => { if (c !== except && c.open) { try { c.send(prepFor(c, msg)); } catch (_) { /* dropped */ } } }); }
function lvChanged() { if (!LV.conns.length || LV.applying || LV.watch || (!LV.host && !LV.admitted)) return; clearTimeout(LV.t); LV.t = setTimeout(lvFlush, 120); }
function lvFlush() {
  LV.t = 0; if (!LV.conns.length || !P()) return;
  const sig = structSig();
  if (sig !== LV.struct) { lvSend({ t: 'pages', pages: fullPages() }); baselineAll(); return; }
  const pg = P(), prev = LV.sent.get(pg.id) || new Map(), now = new Map(), up = [];
  pg.items.forEach(it => { if (it.live) return; withId(it); const s = itemSig(it); now.set(it.id, s); if (prev.get(it.id) !== s) up.push(it); });
  const del = [...prev.keys()].filter(id => !now.has(id)), orderChanged = [...prev.keys()].join() !== [...now.keys()].join();
  LV.sent.set(pg.id, now);
  if (up.length || del.length || orderChanged) lvSend({ t: 'ops', page: pg.id, up, del, order: orderChanged ? [...now.keys()] : null });
}
let lvPtrT = 0;
function lvPtr(p) {
  const t = performance.now(), las = !!(drag && drag.m === 'laser');
  if ((t - lvPtrT < (las ? 25 : 50)) || !LV.peer || LV.watch || (!LV.host && !LV.admitted)) return;
  lvPtrT = t; lvSend({ t: 'ptr', page: P().id, x: r1(p[0]), y: r1(p[1]), name: LV.name, color: LV.color, from: LV.peer.id, laser: las });
}
function applyPages(list) {
  const byId = new Map(pages.map(p => [p.id, p])), curId = P() ? P().id : null;
  pages = list.map(m => {
    let p = byId.get(m.id); if (!p) { p = newPage(); p.id = m.id; }
    p.w = m.w; p.h = m.h; p.paper = m.paper; p.pcolor = m.pcolor; p.title = m.title || ''; p.mark = !!m.mark; p.tags = Array.isArray(m.tags) ? m.tags.slice(0, 20) : [];
    if (m.inf) p.inf = true; else delete p.inf;
    p.items = cleanItems(m.items); return p;
  });
  if (!pages.length) pages = [newPage()];
  cur = Math.max(0, pages.findIndex(p => p.id === curId));
}
function lvApply(msg) {
  if (ed) { LV.queue.push(msg); return; }
  if (LV.t) { clearTimeout(LV.t); lvFlush(); }
  LV.applying = true;
  try {
    if (msg.t === 'ops') {
      const pg = pages.find(p => p.id === msg.page); if (!pg) return;
      const map = new Map(pg.items.map(i => [withId(i).id, i]));
      (msg.del || []).forEach(id => map.delete(id));
      cleanItems(msg.up).forEach(it => { const old = map.get(it.id); if (old && !old.live) { for (const k in old) delete old[k]; Object.assign(old, it); } else if (!old) map.set(it.id, it); });
      let items = [...map.values()];
      if (msg.order) { const idx = new Map(msg.order.map((id, i) => [id, i])); items = items.map((it, i) => [it, idx.has(it.id) ? idx.get(it.id) : 1e9 + i]).sort((a, b) => a[1] - b[1]).map(x => x[0]); }
      pg.items = items;
      LV.sent.set(pg.id, new Map(items.filter(i => !i.live).map(i => [i.id, itemSig(i)])));
      if (pg === P()) { sel = sel.filter(i => items.includes(i)); buildPropsSoon(); endFast(); redraw(); }
    } else if (msg.t === 'pages') {
      applyPages(msg.pages); baselineAll(); sel = []; buildProps(); setup(); buildPages();
    }
    dirty();
  } finally { LV.applying = false; }
}
/* The host approves each person before they get the notebook or can change anything. */
const joinQueue = [];
function askJoin(conn, hello) {
  conn._name = String(hello.name || 'Guest').slice(0, 24); conn._color = /^#[0-9a-f]{6}$/i.test(hello.color || '') ? hello.color : '#e11d48';
  if (LV.auto) { admit(conn); return; } // classroom with "let watchers in without asking"
  joinQueue.push(conn); if (!$('dJoin').open) nextJoin();
}
function admit(conn) {
  if (!conn.open || !LV.peer) return;
  conn._ok = true; LV.conns.push(conn); baselineAll();
  try { conn.send(prepFor(conn, { t: 'doc', name: book.name, pages: fullPages(), classroom: !!LV.classroom, page: P().id })); } catch (_) { /* dropped */ }
  lvUI(); toast(conn._name + (LV.classroom ? ' is watching' : ' joined the live session'));
}
function nextJoin() {
  const conn = joinQueue.shift(); if (!conn) return;
  if (!conn.open) { nextJoin(); return; }
  $('joinT').textContent = '“' + conn._name + '” wants to join your live session.';
  const d = $('dJoin');
  const done = () => {
    d.removeEventListener('close', done);
    if (d.returnValue === 'ok' && conn.open && LV.peer) admit(conn);
    else { try { conn.send({ t: 'denied' }); } catch (_) { /* gone */ } setTimeout(() => { try { conn.close(); } catch (_) { /* gone */ } }, 400); }
    setTimeout(nextJoin, 50);
  };
  d.addEventListener('close', done); d.returnValue = ''; d.showModal();
}
function lvRecv(raw, conn) {
  if (LV.host && !conn._ok) { if (raw && raw.t === 'hello' && !conn._asked) { conn._asked = true; askJoin(conn, raw); } return; }
  const msg = unpackMsg(raw);
  if (msg.t === 'denied') { toast('The host did not let you in.'); lvStop(); return; }
  if (LV.host && LV.classroom && (msg.t === 'ops' || msg.t === 'pages')) return; // watchers can't change anything
  if (msg.t === 'goto') { if (LV.watch) { const i = pages.findIndex(p => p.id === msg.page); if (i >= 0 && i !== cur) goto(i); } return; }
  if (msg.t === 'ptr') {
    if (LV.host && LV.classroom) return; // in a classroom, only the teacher's pointer is shared
    LV.cursors.set(msg.from || conn.peer, Object.assign(msg, { at: performance.now() }));
    if (msg.laser && P() && msg.page === P().id) { laser.push({ x: msg.x, y: msg.y, t: performance.now() }); if (!laserRaf) laserRaf = requestAnimationFrame(laserLoop); }
    if (LV.host) relay(msg, conn); redraw(); return;
  }
  if (msg.t === 'doc') {
    LV.admitted = true; LV.loading = true;
    loadBook({ id: 'live-' + LV.hostId, name: (msg.name || 'Shared notebook') + ' (live)', created: Date.now(), updated: Date.now(), folder: '', tags: [], audio: [], pages: msg.pages });
    LV.loading = false; unsaved = true; dirty(); baselineAll(); lvUI();
    if (msg.classroom) {
      LV.watch = true; viewOnly = true; document.body.classList.add('viewonly'); setTool('hand');
      const i = pages.findIndex(p => p.id === msg.page); if (i > 0) goto(i);
      toast('You are watching. The page follows the teacher.', null, null, 6000);
    } else toast('You joined the live session. Everyone sees changes straight away.');
    return;
  }
  if (msg.t === 'ops' || msg.t === 'pages') { lvApply(msg); if (LV.host) relay(msg, conn); }
}
function lvWire(conn) {
  conn._assets = new Set();
  conn.on('data', d => lvRecv(d, conn));
  conn.on('close', () => {
    LV.conns = LV.conns.filter(c => c !== conn); LV.cursors.delete(conn.peer); lvUI(); redraw();
    if (!LV.host && LV.peer) { toast(LV.admitted ? 'The live session ended. Your copy is kept in Notebooks.' : 'The live session closed before you were let in.'); lvStop(); }
    else if (conn._name) toast(conn._name + ' left');
  });
}
function lvName() {
  LV.name = ($('lvName').value || '').trim().slice(0, 24) || LV.name || 'Guest'; lsSet('np-name', LV.name);
  if (!LV.color) LV.color = ['#e11d48', '#7c3aed', '#0891b2', '#ea580c', '#16a34a', '#db2777'][Math.floor(Math.random() * 6)];
  return true;
}
function lvInvite(id) { // opened from an invite link: ask for a name, then join
  LV.pending = id; $('lvName').value = LV.name; $('lvStart').hidden = true; $('lvJoinBtn').hidden = false;
  lvUI(); $('dLive').showModal(); $('lvName').focus();
}
async function lvStart() {
  if (LV.peer) return; finishEdit();
  lvName();
  try { await loadScript(CDN.peerjs); } catch (e) { toast(e.message); return; }
  LV.classroom = $('lvClass').checked; LV.auto = LV.classroom && $('lvAuto').checked;
  LV.host = true; LV.peer = new window.Peer(); lvUI();
  $('lvPeople').textContent = 'Starting…';
  LV.peer.on('open', id => { LV.hostId = id; $('lvLink').value = appUrl() + '#live=' + id; lvUI(); });
  LV.peer.on('connection', conn => { conn._ok = false; lvWire(conn); }); // they wait for approval (see askJoin)
  LV.peer.on('error', e => { toast('Live session problem: ' + (e.type || e.message)); if (!LV.hostId) lvStop(); });
}
async function lvJoin(id) {
  lvName(); LV.pending = null; $('lvStart').hidden = false; $('lvJoinBtn').hidden = true;
  try { await loadScript(CDN.peerjs); } catch (e) { toast(e.message); return; }
  await saveNow();
  toast('Joining the live session…', null, null, 20000);
  LV.host = false; LV.hostId = id; LV.peer = new window.Peer();
  LV.peer.on('open', () => {
    const conn = LV.peer.connect(id, { reliable: true }); conn._ok = true; lvWire(conn);
    conn.on('open', () => { LV.conns = [conn]; LV.admitted = false; conn.send({ t: 'hello', name: LV.name, color: LV.color }); lvUI(); toast('Waiting for the host to let you in…', null, null, 60000); });
  });
  LV.peer.on('error', e => { toast(e.type === 'peer-unavailable' ? 'That live session has ended or the link is wrong.' : 'Could not join the live session (' + (e.type || 'network') + '). Your network may block it.'); lvStop(); });
}
function lvStop() {
  const p = LV.peer; LV.peer = null;
  LV.conns.forEach(c => { try { c.close(); } catch (_) { /* gone */ } });
  try { if (p) p.destroy(); } catch (_) { /* gone */ }
  LV.conns = []; LV.host = false; LV.hostId = ''; LV.admitted = false; LV.cursors.clear(); LV.sent.clear(); LV.queue = [];
  LV.classroom = false; LV.auto = false;
  if (LV.watch) { LV.watch = false; viewOnly = false; document.body.classList.remove('viewonly'); setTool('pen'); }
  joinQueue.length = 0; if ($('dJoin').open) $('dJoin').close('cancel');
  if (/^#live=/.test(location.hash)) history.replaceState(null, '', location.pathname);
  lvUI(); redraw();
}
function lvUI() {
  const on = !!LV.peer;
  $('liveBtn').classList.toggle('on', on); $('liveLbl').textContent = on ? 'Live · ' + (LV.conns.length + 1) : 'Live';
  $('lvOff').hidden = on; $('lvOn').hidden = !on;
  $('lvLink').closest('label').hidden = !LV.host;
  $('lvCopy').hidden = !LV.host || !LV.hostId;
  $('lvEnd').textContent = LV.host ? 'End session' : 'Leave session';
  const names = LV.conns.map(c => c._name || 'Guest');
  $('lvPeople').textContent = !on ? '' : LV.host ? (LV.hostId ? 'You are hosting. ' + (names.length ? 'Here now: ' + names.join(', ') + '.' : 'Nobody has joined yet. Send them the invite link.') : 'Starting…') : (!LV.conns.length ? 'Connecting…' : LV.admitted ? 'Connected to the host.' : 'Waiting for the host to let you in…');
}
