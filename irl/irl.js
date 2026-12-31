// IRL (Dec 30, BC): the quick-add form for My Offline Experiences. The buttons come from /offline/experiences.json (your
// kinds, and the people and places you've used, most used first). Saving goes to /irl/save (_worker.js), signed in with
// myShelf's account. Everything from the file is drawn as plain text. Source: oym-hq/source/site/live/irl/.
(function () {
  const AUTH = 'https://pknnhharadotkdvvkdoh.supabase.co/auth/v1/', KEY = 'sb_publishable_2Fw-nRJT74bovs1JSTBx_Q_zR-DgCPm';
  const $ = i => document.getElementById(i), pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const str = v => String(v == null ? '' : v).replace(/\s+/g, ' ').trim(), low = v => str(v).toLowerCase();
  const get = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };

  // ── signing in (Supabase, the same account as myShelf, kept on this phone) ──
  let session = get('irl-session');
  function keep(s) { session = s && s.access_token ? { a: s.access_token, r: s.refresh_token, x: Date.now() / 1000 + (s.expires_in || 3600) } : null; put('irl-session', session); }
  async function auth(grant, body) {
    const r = await fetch(AUTH + 'token?grant_type=' + grant, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(d.error_description || d.msg || ''); e.status = r.status; throw e; }
    keep(d);
  }
  async function token(fresh) {
    if (fresh || session.x - 60 < Date.now() / 1000) await auth('refresh_token', { refresh_token: session.r });
    return session.a;
  }
  function signedOut(msg) { keep(null); S.view = 'signin'; draw(); $('inErr').textContent = msg || ''; }

  // ── what the buttons offer ──
  let K = [], P = [], W = [];
  function learn(D) {
    const E = Array.isArray(D && D.entries) ? D.entries : [];
    const names = (Array.isArray(D && D.kinds) ? D.kinds : []).map(k => str(k && k.name)).filter(Boolean);
    const rank = (vals, seed) => {   // most used first; the first spelling wins ("Movie Night" and "Movie night" are one)
      const m = new Map(); (seed || []).forEach(v => m.has(low(v)) || m.set(low(v), { v, n: 0 }));
      vals.map(str).filter(Boolean).forEach(v => { const q = m.get(low(v)) || { v, n: 0 }; q.n++; m.set(low(v), q); });
      return [...m.values()].sort((a, b) => b.n - a.n).map(q => q.v);
    };
    K = rank(E.map(e => e.kind), names); P = rank(E.flatMap(e => Array.isArray(e.with) ? e.with : str(e.with).split(','))); W = rank(E.map(e => e.where));
  }
  const known = (list, v) => list.find(x => low(x) === low(v)) || str(v);

  // ── the form ──
  const blank = () => ({ view: 'app', kind: '', title: '', with: [], where: '', when: 'Today', date: '', note: '', open: {}, all: {} });
  let S = blank(), pic = null, saved = null, busy = false;   // pic: { url, data?, path }; saved: the entry on the site while fixing it
  const day = () => { const d = new Date(); if (S.when === 'Yesterday') d.setDate(d.getDate() - 1); return S.when === 'Another day' ? S.date : iso(d); };
  const started = () => !!(S.kind || str(S.title) || S.with.length || S.where || str(S.note));
  const draft = () => put('irl-draft', S.view === 'app' && !saved && started() ? { S, on: iso(new Date()) } : null);
  function pin(on) {   // a form left open overnight keeps the day it was about
    if (!on || on === iso(new Date()) || S.when === 'Another day' || !started()) return;
    const [y, m, d] = on.split('-').map(Number); S.date = iso(new Date(y, m - 1, d - (S.when === 'Yesterday' ? 1 : 0))); S.when = 'Another day';
  }
  function chips(id, list, on, tap, more, max) {
    const b = $(id); b.replaceChildren();
    const btn = (text, f, cls) => { const c = el('button', cls, text); c.type = 'button'; c.onclick = f; b.append(c); return c; };
    const short = max && !S.all[id] && list.length > max + 1;
    list.filter((v, i) => !short || i < max || on(v)).forEach(v => btn(v, () => { tap(v); draw(); [...b.children].find(x => x.textContent === v)?.focus(); }).setAttribute('aria-pressed', on(v)));
    if (short) btn('More…', () => { S.all[id] = 1; draw(); }, 'new');
    if (more) btn(more, () => { S.open[id] = 1; if (id !== 'with') S[id] = ''; draw(); $(id + 'New').focus(); }, 'new');
  }
  const year = () => { $('yr').textContent = (day() || iso(new Date())).slice(0, 4); };
  const isMovie = k => /movie|film/i.test(k), isTV = k => /\btv\b|television/i.test(k);
  function draw() {
    $('err').hidden = $('err2').hidden = true;
    $('signin').hidden = S.view !== 'signin'; $('app').hidden = S.view !== 'app'; $('done').hidden = S.view !== 'done'; year();
    const withs = P.concat(S.with.filter(v => !P.includes(v)));
    chips('kind', K, v => S.kind === v, v => { S.kind = v; S.open.kind = 0; }, '+ New');
    chips('with', withs, v => S.with.includes(v), v => { S.with = S.with.includes(v) ? S.with.filter(x => x !== v) : S.with.concat(v); }, '+ Someone new', 12);
    chips('where', W, v => S.where === v, v => { S.where = v; S.open.where = 0; }, '+ Somewhere new', 6);
    chips('when', ['Today', 'Yesterday', 'Another day'], v => S.when === v, v => { S.when = v; });
    for (const i of ['kind', 'with', 'where']) $(i + 'New').hidden = !S.open[i];
    $('date').hidden = S.when !== 'Another day';
    $('tl').textContent = isMovie(S.kind) ? 'Which movie?' : isTV(S.kind) || low(S.kind) === 'show' ? 'Which show?' : low(S.kind) === 'game night' ? 'Which game?' : 'Title';
    const c = isMovie(S.kind) ? 'The poster gets found for you.' : isTV(S.kind) ? 'The cover gets found for you.' : ''; $('cov').hidden = !c; $('cov').textContent = c;
    for (const i of ['title', 'note', 'date']) if ($(i).value !== S[i]) $(i).value = S[i];
    for (const i of ['kind', 'where']) if (S.open[i] && $(i + 'New').value !== S[i]) $(i + 'New').value = S[i];
    $('pb').textContent = pic ? 'Photo added. Tap to change' : '+ Photo'; $('go').textContent = saved ? 'Save the fix' : 'Add it';
    if (S.view === 'done') show(); draft();
  }
  function entry() {
    const e = { date: day(), kind: known(K, S.kind), title: str(S.title), with: S.with.slice(), where: known(W, S.where), note: str(S.note) };
    if (pic) e.photo = pic.path;
    if (isMovie(e.kind)) e.cover_type = 'Movie'; else if (isTV(e.kind)) e.cover_type = 'TV show';
    return e;
  }
  function show() {
    const e = saved, [y, m, d] = e.date.split('-').map(Number), D = new Date(y, m - 1, d), l = el('div', 'day'), r = el('div'), w = e.with;
    l.append(el('b', '', d), D.toLocaleDateString('en-US', { month: 'short' })); r.append(el('div', 'kind', e.kind), el('h2', '', e.title));
    if (w.length) r.append(el('p', 'with', 'with ' + (w.length > 2 ? w.slice(0, -1).join(', ') + ' & ' + w[w.length - 1] : w.join(' & '))));
    if (e.where) r.append(el('p', 'at', e.where)); if (e.note) r.append(el('p', 'nt', e.note));
    if (pic) { const i = el('img'); i.src = pic.url; i.alt = 'Your photo'; r.append(i); }
    $('ent').replaceChildren(l, r);
  }
  function person() {
    const v = known(P.concat(S.with), $('withNew').value); $('withNew').value = '';
    if (v && !S.with.includes(v)) S.with.push(v);
  }
  const go = v => { S.view = v; draw(); scrollTo(0, 0); };
  function fresh() { S = blank(); pic = null; saved = null; for (const i of ['kindNew', 'withNew', 'whereNew', 'photo']) $(i).value = ''; go('app'); }

  // a new, smaller JPEG drawn from the photo: no location or other camera data comes along
  async function shrink(file) {
    const url = URL.createObjectURL(file), im = new Image(); im.src = url;
    try { await im.decode(); } finally { URL.revokeObjectURL(url); }
    const k = Math.min(1, 1200 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    const u = c.toDataURL('image/jpeg', .86); if (!u.startsWith('data:image/jpeg;base64,')) throw new Error('no jpeg');
    return { url: u, data: u.slice(23), path: '/offline/experiences-photos/irl-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + '.jpg' };
  }

  async function send(body) {
    const post = async t => fetch('/irl/save', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify(body) });
    let r;
    try { r = await post(await token()); if (r.status === 401) r = await post(await token(true)); }
    catch (e) { if (e.status === 400 || e.status === 401 || e.status === 403) r = { status: 401 }; else throw new Error('No connection. Nothing’s lost: try again in a minute.'); }
    if (r.status === 200) return;
    const d = r.json ? await r.json().catch(() => ({})) : {}, e = new Error(d.error || 'That didn’t save. Try again.');
    if (r.status === 401 || r.status === 403) { e.out = true; if (r.status === 401) e.message = 'Sign in again. What you typed is still here.'; }
    throw e;
  }
  async function saving(btn, box, text, work) {
    if (busy) return; busy = true; const was = btn.textContent; btn.textContent = text; btn.disabled = true; $(box).hidden = true; let err;
    try { await work(); } catch (e) { err = e; btn.textContent = was; }
    busy = false; btn.disabled = false;
    if (err && err.out) signedOut(err.message); else if (err) { $(box).textContent = err.message; $(box).hidden = false; }
  }

  $('in').onsubmit = async e => {
    e.preventDefault(); $('inErr').textContent = ''; $('inGo').disabled = true;
    try { await auth('password', { email: $('email').value.trim(), password: $('pw').value }); $('pw').value = ''; go('app'); }
    catch (x) { $('inErr').textContent = x.status === 400 ? 'That email and password don’t match.' : x.status === 429 ? 'Too many tries. Wait a minute.' : 'Can’t sign in right now. Check your connection.'; }
    $('inGo').disabled = false;
  };
  for (const i of ['title', 'note', 'date']) $(i).oninput = e => { S[i] = e.target.value; if (i === 'date') year(); draft(); };
  for (const i of ['kind', 'where']) $(i + 'New').oninput = e => { S[i] = e.target.value; draft(); };
  $('withNew').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); person(); draw(); } };
  for (const i of ['title', 'kindNew', 'whereNew']) $(i).onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } };   // return closes the keyboard, it never sends
  $('pb').onclick = () => $('photo').click();
  $('photo').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { pic = await shrink(f); draw(); } catch (x) { $('err').textContent = 'That photo can’t be read. Try another.'; $('err').hidden = false; }
  };
  $('f').onsubmit = e => {
    e.preventDefault(); if (busy) return; person(); draw();
    const m = !str(S.kind) ? 'Pick what it was.' : !str(S.title) ? 'It needs a title.' : !day() ? 'Pick the day.' : '';
    if (m) { $('err').textContent = m; $('err').hidden = false; return; }
    const x = entry(), body = saved ? { op: 'replace', was: saved, entry: x } : { op: 'add', entry: x };
    if (pic && pic.data) body.image = pic.data;
    saving($('go'), 'err', saved ? 'Saving…' : 'Adding…', async () => {
      await send(body); saved = x; if (pic) delete pic.data;
      for (const [list, vals] of [[K, [x.kind]], [P, x.with], [W, [x.where]]]) vals.forEach(v => v && !list.includes(v) && list.push(v));
      S.kind = x.kind; S.where = x.where; S.open = {}; S.date = x.date; S.when = 'Another day'; go('done');
    });
  };
  $('again').onclick = () => { if (!busy) fresh(); };
  $('edit').onclick = () => { if (!busy) go('app'); };
  $('undo').onclick = () => saving($('undo'), 'err2', 'Taking it off…', async () => { await send({ op: 'remove', was: saved }); $('undo').textContent = 'Take it back off'; fresh(); });
  let seen = iso(new Date());
  document.addEventListener('visibilitychange', () => { if (document.hidden || busy || S.view !== 'app') return; if (seen !== iso(new Date())) { pin(seen); seen = iso(new Date()); draw(); } });

  const d = get('irl-draft'); if (d && d.S) { S = { ...blank(), ...d.S, all: {} }; pin(d.on); }
  if (!session) S.view = 'signin';
  learn(get('irl-lists')); draw();
  fetch('/offline/experiences.json', { cache: 'no-store' }).then(r => r.json()).then(D => { put('irl-lists', { kinds: D.kinds, entries: D.entries }); learn(D); if (!busy) { const f = document.activeElement; draw(); if (f && f.id) f.focus(); } }).catch(() => {});
})();
