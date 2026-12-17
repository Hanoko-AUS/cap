// Service worker : l'appli s'ouvre sans réseau. Changer VERSION à chaque publication.
const VERSION = 'cap-v1';
const FICHIERS = ['./', './index.html', './manifest.webmanifest', './css/app.css', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './exemple/etat.json', "./js/actions.js", "./js/app.js", "./js/dates.js", "./js/github.js", "./js/merge.js", "./js/plan.js", "./js/progress.js", "./js/state.js", "./js/store.js", "./js/sync.js", "./js/timer.js", "./js/ui/afaire.js", "./js/ui/anglais.js", "./js/ui/aujourdhui.js", "./js/ui/commun.js", "./js/ui/finances.js", "./js/ui/menu.js", "./js/ui/sante.js", ];

self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // API GitHub : jamais en cache
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(res => {
    const copie = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copie)); return res;
  })));
});
