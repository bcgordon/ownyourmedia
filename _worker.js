// Own Your Media apps on their own addresses (Cloudflare Pages, reading the same GitHub repo as ownyourmedia.club).
// Each app gets its own site so an iPhone keeps their Home Screen apps apart. The files are the repo's own;
// this only sends each address to its app's folder. ownyourmedia.club itself stays on GitHub Pages.
const APPS = {
  'flipside.ownyourmedia.club': ['/flipside/app/', ['/flipside/', '/assets/', '/demo/']],
  'mystereo.ownyourmedia.club': ['/mystereo/app/', ['/mystereo/', '/assets/', '/demo/']],
  'myshelf.ownyourmedia.club': ['/myshelf/', ['/myshelf/', '/assets/']],
  'rao.ownyourmedia.club': ['/rao/', ['/rao/', '/assets/']]
};
export default {
  async fetch(request, env) {
    const url = new URL(request.url), app = APPS[url.hostname];
    if (!app && url.pathname === '/irl/save') return irlSave(request, env);   // the IRL form (Dec 30)
    if (!app) return env.ASSETS.fetch(request);                       // the pages.dev preview address: everything, as is
    const [home, allowed] = app;
    if (url.pathname === '/' || url.pathname === home.slice(0, -1)) return Response.redirect(url.origin + home + url.search + url.hash, 302);
    if (!allowed.some(p => url.pathname.startsWith(p))) return Response.redirect('https://ownyourmedia.club' + url.pathname + url.search, 302);
    const res = await env.ASSETS.fetch(request);
    if (/\.(html|txt|webmanifest|js)$/.test(url.pathname) || url.pathname.endsWith('/')) {   // always fresh, so updates arrive
      const r = new Response(res.body, res); r.headers.set('Cache-Control', 'no-cache'); return r;
    }
    return res;
  }
};

// ── IRL (Dec 30): the quick-add form at oym-apps.pages.dev/irl/ ──────────────────────────────────────────────
// Adds, fixes or takes off one entry in offline/experiences.json, the same file Pages CMS edits, as one commit to main.
// Only BC's own myShelf sign-in gets through. It needs one secret on the oym-apps project, IRL_GITHUB_TOKEN: a
// fine-grained GitHub token for this repo only, Contents: read and write. It can touch nothing but the entries file and
// offline/experiences-photos/. Tests: oym-hq/source/site/tests/irl.mjs.
const IRL = {
  repo: 'https://api.github.com/repos/bcgordon/ownyourmedia', file: 'offline/experiences.json',
  auth: 'https://pknnhharadotkdvvkdoh.supabase.co/auth/v1/user', key: 'sb_publishable_2Fw-nRJT74bovs1JSTBx_Q_zR-DgCPm',   // public by design
  owner: '003b469e-0918-4797-8579-cfd4d792c3b0', photo: /^\/offline\/experiences-photos\/[a-z0-9-]{1,90}\.jpg$/
};
class Stop extends Error { constructor(status, message) { super(message); this.status = status; } }
const say = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const line = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);

function irlEntry(x) {   // only the fields the form has, in the file's order; empty ones are left out
  x = x && typeof x === 'object' ? x : {};
  const date = line(x.date, 10), d = new Date(date + 'T00:00:00Z');
  if (!/^20\d\d-\d\d-\d\d$/.test(date) || isNaN(d) || d.toISOString().slice(0, 10) !== date) throw new Stop(400, 'Pick the day.');
  const e = { date, kind: line(x.kind, 60), title: line(x.title, 140) };
  if (!e.kind) throw new Stop(400, 'Pick what it was.');
  if (!e.title) throw new Stop(400, 'It needs a title.');
  const w = (Array.isArray(x.with) ? x.with : []).slice(0, 60).map(n => line(n, 40)).filter(Boolean);
  if (w.length) e.with = w;
  if (line(x.where, 100)) e.where = line(x.where, 100);
  if (line(x.note, 600)) e.note = line(x.note, 600);
  if (IRL.photo.test(x.photo)) e.photo = x.photo;
  if (['Movie', 'TV show'].includes(x.cover_type)) e.cover_type = x.cover_type;
  return e;
}
const same = (a, b) => ['date', 'kind', 'title', 'with', 'where', 'note', 'photo', 'cover_type'].every(k => JSON.stringify(a[k] || '') === JSON.stringify(b[k] || ''));

// what the file looks like afterwards; null when it's already that way (a second try after a lost connection)
function irlChange(entries, op, entry, was) {
  const at = was ? entries.findIndex(e => same(e, was)) : -1, there = entry && entries.some(e => same(e, entry));
  if (op === 'add') return there ? null : [...entries, entry];
  if (op === 'replace' && there) return null;
  if (at < 0 && op === 'remove' && !entries.some(e => e.date === was.date && e.title === was.title)) return null;
  if (at < 0) throw new Stop(409, 'That entry was changed somewhere else. Fix it in Pages CMS.');
  if (op === 'remove') return entries.filter((e, i) => i !== at);
  const old = entries[at], next = { ...entry };
  if (old.cover && old.title === entry.title && old.cover_type === entry.cover_type) next.cover = old.cover;   // a new title gets a new cover
  return entries.map((e, i) => i === at ? next : e);
}

async function irlSave(request, env) {
  try {
    if (request.method !== 'POST') throw new Stop(405, 'Nothing to see here.');
    const pass = request.headers.get('Authorization') || '';
    if (!/^Bearer \S+$/.test(pass)) throw new Stop(401, 'Sign in first.');
    const who = await fetch(IRL.auth, { headers: { apikey: IRL.key, Authorization: pass } });
    if (who.status >= 500) throw new Stop(502, 'Sign-in isn’t answering. Try again in a minute.');
    if (!who.ok) throw new Stop(401, 'Sign in again.');
    if ((await who.json()).id !== IRL.owner) throw new Stop(403, 'This form is only for BC.');
    if (!env.IRL_GITHUB_TOKEN) throw new Stop(503, 'The GitHub key isn’t set up in Cloudflare yet.');
    const text = await request.text();
    if (text.length > 4e6) throw new Stop(413, 'That photo is too big.');
    let b; try { b = JSON.parse(text); } catch (e) { throw new Stop(400, 'That didn’t come through right.'); }
    if (!b || !['add', 'replace', 'remove'].includes(b.op)) throw new Stop(400, 'That didn’t come through right.');
    const entry = b.op === 'remove' ? null : irlEntry(b.entry), was = b.op === 'add' ? null : irlEntry(b.was);
    if (b.image != null && !(typeof b.image === 'string' && /^\/9j\/[A-Za-z0-9+/=]+$/.test(b.image) && entry && entry.photo)) throw new Stop(400, 'That photo didn’t come through right.');

    const gh = async (path, method = 'GET', body) => {
      const r = await fetch(IRL.repo + path, { method, headers: { Authorization: 'Bearer ' + env.IRL_GITHUB_TOKEN, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'oym-irl' }, body: body && JSON.stringify(body) });
      if (r.ok) return r.json();
      if (r.status === 401 || r.status === 403) throw new Stop(502, 'GitHub turned the key down. It may have run out.');
      const e = new Stop(502, 'GitHub isn’t answering. Try again in a minute.'); e.gh = r.status; throw e;
    };
    let blob = null;
    for (let i = 0; i < 4; i++) {   // someone else (Pages CMS, the covers Action) can save in between: read again and redo it
      const head = (await gh('/git/ref/heads/main')).object.sha;
      const f = await gh(`/contents/${IRL.file}?ref=${head}`);
      const data = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(f.content.replace(/\s/g, '')), c => c.charCodeAt(0))));
      const before = Array.isArray(data.entries) ? data.entries : [], after = irlChange(before, b.op, entry, was);
      if (!after) return say(200, { ok: true });
      const tree = [{ path: IRL.file, mode: '100644', type: 'blob', content: JSON.stringify({ ...data, entries: after }, null, 2) + '\n' }];
      if (b.image) {
        blob = blob || (await gh('/git/blobs', 'POST', { content: b.image, encoding: 'base64' })).sha;
        tree.push({ path: entry.photo.slice(1), mode: '100644', type: 'blob', sha: blob });
      }
      if (was && was.photo && !after.some(e => e.photo === was.photo)) tree.push({ path: was.photo.slice(1), mode: '100644', type: 'blob', sha: null });
      const base = (await gh('/git/commits/' + head)).tree.sha;
      const t = await gh('/git/trees', 'POST', { base_tree: base, tree });
      const c = await gh('/git/commits', 'POST', { message: { add: 'Add', replace: 'Fix', remove: 'Take off' }[b.op] + ' an experience (IRL form)', tree: t.sha, parents: [head],
        author: { name: 'IRL form', email: 'hello@ownyourmedia.club' } });   // named here so GitHub doesn't put the account's own email in a public commit
      try { await gh('/git/refs/heads/main', 'PATCH', { sha: c.sha, force: false }); return say(200, { ok: true }); }
      catch (e) { if (e.gh !== 422 && e.gh !== 409) throw e; }
    }
    throw new Stop(503, 'The site is busy saving something else. Try again in a minute.');
  } catch (e) {
    return say(e instanceof Stop ? e.status : 500, { error: e instanceof Stop ? e.message : 'Something went wrong. Try again.' });
  }
}
