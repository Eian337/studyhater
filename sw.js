// 서비스 워커 — 앱 파일을 기기에 저장해 오프라인에서도 열리게 합니다.
// 온라인이면 새 파일을 먼저 받아 오므로(네트워크 우선), GitHub에 올린 업데이트는 다음에 온라인으로 열 때 반영됩니다.
// 주의: Planerr와 같은 주소(eian337.github.io)를 쓰므로 캐시 이름은 반드시 'studyhater-'로 시작하게 하고,
// 정리할 때도 'studyhater-' 캐시만 지웁니다(Planerr의 'study-planner-' 캐시는 건드리지 않음).
// 자료(pack)는 여기가 아니라 IndexedDB에 저장됩니다.

const VERSION = 'v1.0.2';
const CACHE = `studyhater-${VERSION}`;
const SHELL = [
  './', './index.html', './app.js', './cloud.js', './idb.js', './config.js', './vendor/firebase.js',
  './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png',
];
const NETWORK_TIMEOUT = 4000;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('studyhater-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Firebase 통신은 건드리지 않음
  if (!url.pathname.startsWith(new URL('./', self.location).pathname)) return; // 이 앱 폴더 밖(예: Planerr)은 건드리지 않음
  event.respondWith(networkFirst(req));
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await Promise.race([
      fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), NETWORK_TIMEOUT)),
    ]);
    if (res && res.ok) cache.put(req.url, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(req.url, { ignoreSearch: true })
      || (req.mode === 'navigate' ? await cache.match('./index.html') : null);
    if (hit) return hit;
    return new Response('오프라인 상태이고 저장된 파일이 없습니다.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}
