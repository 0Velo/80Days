/* 80일 챌린지 장부 — offline shell (v7 · Vite 빌드) */
var CACHE = 'd80-v7';
var SCOPE = new URL('./', self.location.href).href;
var CORE = ['index.html', 'manifest.json', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png']
  .map(function (p) { return SCOPE + p; });

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(CORE); })
      .then(function () { return self.skipWaiting(); })
      .catch(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== CACHE; })
          .map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  /* 페이지 이동: 네트워크 우선, 실패 시 캐시된 shell */
  if (req.mode === 'navigate') {
    e.respondWith((async function () {
      try {
        var r = await fetch(req);
        if (r && r.ok) {
          var c = await caches.open(CACHE);
          c.put(SCOPE + 'index.html', r.clone());
        }
        return r;
      } catch (err) {
        var hit = await caches.match(SCOPE + 'index.html');
        return hit || Response.error();
      }
    })());
    return;
  }

  /* 같은 출처 정적 파일(해시된 JS/CSS 포함): 네트워크 우선 + 캐시 폴백 */
  if (new URL(req.url).origin === self.location.origin) {
    e.respondWith((async function () {
      try {
        var r = await fetch(req);
        if (r && r.ok) {
          var c = await caches.open(CACHE);
          c.put(req, r.clone());
        }
        return r;
      } catch (err) {
        var hit = await caches.match(req, { ignoreSearch: true });
        return hit || Response.error();
      }
    })());
    return;
  }

  /* 외부(폰트 CDN): 캐시 우선 */
  e.respondWith((async function () {
    var c = await caches.open(CACHE);
    var hit = await c.match(req);
    if (hit) return hit;
    try {
      var r = await fetch(req);
      if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone());
      return r;
    } catch (err) {
      return Response.error();
    }
  })());
});
