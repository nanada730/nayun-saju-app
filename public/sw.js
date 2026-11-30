/* 달빛사주 — 오프라인에서도 열리도록 정적 자산을 캐시합니다. */
const CACHE = 'dalbit-saju-v3.1.2';
const CORE = [
  '/', '/index.html', '/manifest.webmanifest', '/icon.svg', '/privacy.html', '/terms.html',
  '/fonts/PretendardVariable.woff2', '/fonts/NanumMyeongjo-Regular.woff2',
  '/fonts/NanumMyeongjo-Bold.woff2', '/fonts/DalbitHanja-Serif.woff2',
  '/illustrations/today.webp', '/illustrations/reading.webp', '/illustrations/compat.webp',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(CORE)).catch(() => undefined),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
    ),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 문서는 네트워크 우선(새 배포를 바로 반영), 실패하면 캐시.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('/index.html', copy)).catch(() => undefined);
          return res;
        })
        .catch(() => caches.match('/index.html').then((r) => r ?? caches.match('/'))),
    );
    return;
  }

  // 정적 자산은 캐시 우선.
  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ??
        fetch(req).then((res) => {
          if (res.ok && (url.pathname.startsWith('/assets/') || /\.(png|svg|webp|css|js|woff2?)$/.test(url.pathname))) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => undefined);
          }
          return res;
        }),
    ),
  );
});
