// Lets the booth open offline. Always tries the network first, so a new release shows up on the next load.
const CACHE = 'shadow-booth-v6';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('shadow-booth-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), scope = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || u.origin !== scope.origin || !u.pathname.startsWith(scope.pathname)) return;
  const range = /\/audio\//.test(u.pathname) && e.request.headers.get('range');
  if (range) { e.respondWith(piece(e, u.href, range)); return; }
  if (/\/(vendor|audio)\//.test(u.pathname)) { // big files that never change: keep the first copy
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.status === 200) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); } return r; })));
    return;
  }
  e.respondWith(fetch(e.request).then(r => {
    if (r.status === 200) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await caches.match(scope.pathname)) || Response.error()));
});
// Players ask for sound in pieces, and a piece can't be stored. Keep the whole file and cut the piece from it.
async function piece(e, url, range) {
  let r = await caches.match(url);
  if (!r) { r = await fetch(url); if (r.status !== 200) return r; const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(url, copy))); }
  const all = await r.arrayBuffer(), [, a, b] = /bytes=(\d*)-(\d*)/.exec(range) || [], size = all.byteLength;
  const from = a ? +a : b ? Math.max(0, size - b) : 0, to = a && b ? Math.min(+b, size - 1) : size - 1;
  if (from >= size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(all.slice(from, to + 1), { status: 206, headers: { 'Content-Type': r.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${from}-${to}/${size}`, 'Content-Length': to - from + 1, 'Accept-Ranges': 'bytes' } });
}
