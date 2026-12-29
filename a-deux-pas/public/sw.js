// Ouverture hors ligne et notifications.
const V = 'adp-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return;
  // réseau d'abord, copie locale si la connexion manque
  e.respondWith((async () => {
    const c = await caches.open(V);
    try { const r = await fetch(e.request); if (r.ok && r.type === 'basic') c.put(e.request, r.clone()); return r; }
    catch { return (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await c.match('./')) || Response.error(); }
  })());
});
const T = { message: ['Nouveau message', 'Tu as reçu un mot doux.', 'messages'], photo: ['Nouvelle photo', 'Une photo t’attend.', 'messages'], vocal: ['Message vocal', 'Sa voix t’attend.', 'messages'], bisou: ['On pense à toi', 'Tu as reçu un geste tendre.', 'accueil'], jeu: ['Une partie ?', 'Ta moitié t’invite à jouer.', 'jeux'], lettre: ['Une lettre', 'Une nouvelle lettre est arrivée.', 'nous'], dessin: ['Un dessin', 'Un dessin à deviner t’attend.', 'jeux'], question: ['Question du jour', 'Ta moitié a répondu, à toi !', 'accueil'] };
self.addEventListener('push', (e) => {
  let k = 'message'; try { k = e.data.json().t; } catch {}
  const [title, body, go] = T[k] || T.message;
  e.waitUntil(self.registration.showNotification(title, { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: k, renotify: true, data: { go } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const go = e.notification.data?.go || 'accueil';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => { const c = cs[0]; if (c) { c.postMessage({ go }); return c.focus(); } return clients.openWindow('./#' + go); }));
});
