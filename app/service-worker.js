// EyesOfPrep web app (eyesofprep.com/app) - offline copy of the app.
// A new version installs in the background and WAITS: the app shows "Update now", keeps a backup of the
// person's data, then tells this worker to take over. Change WEB_BUILD with every upload.
const WEB_BUILD = 'eop-web-95-2';
const FILES = [
  './', './index.html', './manifest.json', './flattened_logo.svg',
  './icons/icon-48.png', './icons/icon-72.png', './icons/icon-96.png', './icons/icon-144.png', './icons/icon-192.png',
  './icons/icon-256.png', './icons/icon-384.png', './icons/icon-512.png', './icons/icon-maskable-192.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png',
  './vendor/leaflet.min.js', './vendor/leaflet.min.css', './vendor/jspdf.umd.min.js',
  './img/gm-wood.webp', './img/gm-wood-border.webp', './img/gm-plank.webp', './img/gm-gilt.webp', './img/glass-bg-image.webp', './img/glass-wood-soft.webp'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(WEB_BUILD).then(cache =>
    Promise.all(FILES.map(u => cache.add(new Request(u, { cache: 'reload' })).catch(() => {})))));
  // no skipWaiting here: the app asks first (see the message handler)
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('eop-web-') && k !== WEB_BUILD).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;                      // map tiles, Gumroad etc. go straight to the network
  const page = req.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/app/');
  event.respondWith(caches.open(WEB_BUILD).then(async cache => {
    const hit = await cache.match(page ? './index.html' : req, { ignoreSearch: page });
    if (hit) return hit;                                                  // this version's copy, online or offline
    try {
      const res = await fetch(req);
      if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    } catch (e) {
      return (await caches.match(req)) || Response.error();
    }
  }));
});
