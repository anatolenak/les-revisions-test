// Service worker : fonctionnement hors ligne + mises à jour automatiques.
// Stratégie « réseau d'abord » : en ligne, le téléphone récupère toujours la dernière version ;
// hors connexion, il utilise la copie en cache. Mettre VERSION à jour à chaque publication (nettoie les anciens caches).
const VERSION = '1.6.0';
const CACHE = 'anatole-' + VERSION;
const CORE = [
  './', 'index.html', 'manifest.webmanifest',
  'css/theme.css', 'css/style.css',
  'js/main.js', 'js/config.js', 'js/store.js', 'js/audio.js', 'js/engine.js', 'js/badges.js', 'js/mastery.js', 'js/avatars.js', 'js/ui.js',
  'data/config.json', 'data/badges.json',
  'assets/hero.jpg', 'assets/icons/apple-touch-icon.png', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(CORE);
    try { // questions, tableaux de bord et leçons sont déduits de config.json : rien à maintenir ici
      const cfg = await (await fetch('data/config.json', { cache: 'no-cache' })).json();
      const list = [];
      cfg.decks.forEach(d => {
        (d.files || [d.file]).forEach(f => list.push('data/decks/' + f));
        if (d.dashboard) list.push('data/dashboards/' + d.dashboard);
        if (d.lessons) list.push('data/lessons/' + d.lessons);
      });
      await c.addAll(list);
    } catch (_) {}
    try {   // personnages : liste + planches (facultatif)
      await c.add('data/avatars.json');
      const av = await (await fetch('data/avatars.json', { cache: 'no-cache' })).json();
      for (const s of av.sheets) { try { await c.add(s.file); } catch (_) {} }
    } catch (_) {}
    try { await c.add('assets/prof-sheet.png'); } catch (_) {}   // planche de l'avatar « professeur » : facultative
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const res = await fetch(req, { cache: 'no-cache' });
      if (res && res.ok) c.put(req, res.clone());
      return res;
    } catch (_) {
      return (await c.match(req, { ignoreSearch: true })) || (await c.match('index.html'));
    }
  })());
});
