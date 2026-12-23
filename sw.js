// Lets the booth open offline. Always tries the network first, so a new release shows up on the next load.
const CACHE = 'shadow-booth-v4';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('shadow-booth-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), scope = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || u.origin !== scope.origin || !u.pathname.startsWith(scope.pathname)) return;
  if (/\/(vendor|audio)\//.test(u.pathname) && !e.request.headers.has('range')) { // big files that never change: keep the first copy
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.status === 200) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); } return r; })));
    return;
  }
  e.respondWith(fetch(e.request).then(r => {
    if (r.status === 200) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await caches.match(scope.pathname)) || Response.error()));
});
