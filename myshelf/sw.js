/* myShelf service worker: keeps the app on the phone so it opens with no signal.
   The page always tries for the newest copy first; it falls back to the saved one only when the network
   doesn't answer. Your shelf and changes waiting to send are saved by the page (localStorage), not here. Supabase is never cached. */
const CACHE = 'myshelf-2.4.9';
const SHELL = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const KEEP_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'unpkg.com'];   // fonts and the barcode reader
const WAIT_MS = 4000;   // a weak signal: show the saved app after this long, and save the new one when it arrives

const SCANNER = 'https://unpkg.com/@zxing/library@0.19.1/umd/index.min.js';   // so scanning works with no signal

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all([
    c.addAll(SHELL),
    fetch(SCANNER, { mode: 'no-cors' }).then(r => c.put(SCANNER, r)).catch(() => {})   // optional: never blocks the install
  ])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('myshelf-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// A redirected response can't answer a page load in Safari, so store a plain copy.
function plain(res) {
  if (!res.redirected) return Promise.resolve(res);
  return res.blob().then(b => new Response(b, { status: res.status, statusText: res.statusText, headers: res.headers }));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (req.mode === 'navigate' && url.origin === location.origin) {
    const fresh = fetch(req).then(plain).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./', copy)); }
      return res;
    });
    e.waitUntil(fresh.catch(() => {}));
    e.respondWith(new Promise(resolve => {
      let done = false;
      const saved = () => caches.match('./').then(r => r || fresh);
      const timer = setTimeout(() => { if (!done) { done = true; resolve(saved()); } }, WAIT_MS);
      fresh.then(res => { if (!done) { done = true; clearTimeout(timer); resolve(res); } })
           .catch(() => { if (!done) { done = true; clearTimeout(timer); resolve(saved()); } });
    }));
    return;
  }

  const ours = url.origin === location.origin && url.pathname.startsWith(new URL('./', self.registration.scope).pathname)
    && !url.pathname.endsWith('/sw.js');
  if (ours || KEEP_HOSTS.includes(url.hostname)) {
    // Saved copy first; refresh it in the background when there's signal.
    e.respondWith(caches.open(CACHE).then(c => c.match(req).then(hit => {
      const fresh = fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; });
      if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; }
      return fresh;
    })));
  }
});
