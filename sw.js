// 앱 파일은 저장해 둔 것을 바로 열고, 새 버전은 뒤에서 확인한다. 검사 기록은 여기를 지나지 않는다.
const C = 'blood-log-files-2';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('blood-log-files-') && k !== C) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(C).then(c => c.match(key)).then(r => r || fetch(e.request)));
});
self.addEventListener('message', e => {
  if (e.data !== 'check') return;
  e.waitUntil((async () => {
    try {
      const c = await caches.open(C), old = await c.match('./'), r = await fetch('./', { cache: 'no-cache' });
      if (!r.ok) return;
      const copy = r.clone();
      if (old && await old.text() === await r.text()) return;
      await c.put('./', copy);
      if (old) e.source.postMessage('new');
    } catch { /* 오프라인 */ }
  })());
});
