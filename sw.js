// Офлайн-режим. Основные файлы — свежие при наличии сети; большие файлы модели — из памяти.
const CACHE = 'studio-v22';
const ASSETS = [
  './', './index.html', './style.css', './fonts.css', './manifest.webmanifest',
  './js/util.js', './js/fx.js', './js/seg.js', './js/templates.js', './js/templates2.js', './js/templates3.js', './js/phototool.js', './js/editor.js', './js/main.js',
  './vendor/konva.min.js', './vendor/stackblur.min.js', './vendor/sortable.min.js',
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png'
];
const BIG = /\/(models|vendor\/ort|fonts)\//;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== 'studio-big').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)); }
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (BIG.test(url.pathname)) {
    // модель и движок: из памяти, а при первом запросе — скачать и запомнить (без ограничения времени)
    e.respondWith((async () => {
      const cache = await caches.open('studio-big');
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(req);
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    })());
    return;
  }
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await Promise.race([fetch(req, { cache: 'no-cache' }), timeout(3500)]);
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    } catch (_) {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') return cache.match('./index.html');
      return Response.error();
    }
  })());
});
