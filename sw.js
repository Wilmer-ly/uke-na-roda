// Service worker do Uke na Roda: guarda o app no celular para abrir sem internet.
// Só cuida da pasta /uke-na-roda/ (não mexe em outros apps do mesmo site).
const VERSAO = 'uke-1';
const ARQUIVOS = ['./', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('uke-') && k !== VERSAO).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Letras do Google Fonts: guarda depois da primeira vez
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(VERSAO).then((c) => c.match(req).then((hit) => hit || fetch(req).then((resp) => { c.put(req, resp.clone()); return resp; }))));
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    // Internet primeiro (para receber atualizações); sem internet, usa a cópia guardada
    e.respondWith(
      fetch(req)
        .then((resp) => { if (resp.ok) { const copia = resp.clone(); caches.open(VERSAO).then((c) => c.put('./', copia)); } return resp; })
        .catch(() => caches.match('./')),
    );
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req)));
});
