// Keeps files on the phone between visits. Only files asked for by fingerprint (?v=...) are kept, so an old one can never be used by a new version; the page itself always comes from the internet.
const K = 'greenford-1', LIB = 'https://cdn.jsdelivr.net/npm/three@0.180.0/', mine = u => (u.origin === location.origin && u.searchParams.has('v')) || u.href.startsWith(LIB);
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => { const q = e.request; if (q.method !== 'GET' || q.headers.has('range') || !mine(new URL(q.url))) return;
  e.respondWith((async () => { let c = null; try { c = await caches.open(K); const hit = q.cache === 'reload' ? null : await c.match(q.url); if (hit) return hit; } catch { c = null; } const r = await fetch(q); if (c && r.ok && r.type !== 'opaque') { const k = r.clone(); e.waitUntil(c.put(q.url, k).catch(() => {})); } return r; })()); });
// once the game is open the page sends the list of what it used: keep those, and drop files from older versions
self.addEventListener('message', e => { if (!Array.isArray(e.data?.keep)) return; e.waitUntil((async () => { const c = await caches.open(K), have = new Set((await c.keys()).map(r => r.url)), now = new Map(Object.entries(e.data.all || {}));
  for (const u of have) { const U = new URL(u), v = now.get(U.pathname.split('/').pop()); if (U.origin === location.origin && v !== U.searchParams.get('v')) await c.delete(u); }
  for (const u of e.data.keep) if (!have.has(u) && mine(new URL(u))) { try { const r = await fetch(u, { cache: 'force-cache' }); if (r.ok) await c.put(u, r); } catch {} } })()); });
