/* 모먼트에디트 · 당일 콘솔 화면 지키기(서비스 워커)  ★[RPK_SW_1215] (J-1129-173 · CEO 12/14 22:33 «서비스 워커 먼저» · 오픈 막힘)
   문제: 예식 팩 소리는 크롬 저장소(IndexedDB)에 남지만, 인터넷이 끊긴 채 새로 고침 · 새 탭 · 크롬 재시작을 하면 콘솔 화면 파일을 못 받아 화면이 안 열렸다.
   하는 일: 콘솔 화면 파일(console.html + 콘솔이 부르는 스크립트)만 이 캐시에 담고, 열 때는 «인터넷 먼저 · 3초 안에 안 되면 담아 둔 화면».
   - 범위: /console 로 시작하는 쪽만(등록 scope) · 사이트 다른 쪽에는 걸리지 않는다
   - 소리 · GAS · 그 밖 요청은 손대지 않는다(예식 팩 길 그대로) — 담아 둔 목록에 있는 같은 출처 GET 만 받는다
   - 끄는 길: 콘솔 주소에 ?sw=0 → 등록을 풀고 이 캐시를 지운다
   - 담는 때: 콘솔이 인터넷 될 때 열릴 때마다 + «예식 팩 받기» 때(페이지가 목록을 보낸다)
   - 검사: scripts/audit/rite-pack.mjs --sw */
'use strict';
var CACHE = 'me-console-shell-v1', NET_MS = 3000;

self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

function sameOrigin(u) { try { return new URL(u, self.location.href).origin === self.location.origin; } catch (x) { return false; } }
function pageKey(u) { var x = new URL(u, self.location.href); return x.origin + x.pathname; }   // 콘솔 화면은 주소 꼬리(?S= · rf=)와 상관없이 한 벌

/* 페이지가 보내는 목록을 담는다 — { type:'shell', urls:[...] } · { type:'wipe' } */
self.addEventListener('message', function (e) {
  var d = e.data || {}, port = e.ports && e.ports[0], reply = function (v) { try { if (port) port.postMessage(v); } catch (x) {} };
  if (d.type === 'wipe') { e.waitUntil(caches.delete(CACHE).then(function () { reply({ ok: true }); })); return; }
  if (d.type !== 'shell' || !Array.isArray(d.urls)) return;
  var urls = d.urls.filter(sameOrigin).slice(0, 40);
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(urls.map(function (u) {
      var isPage = /\/console(\.html)?$/.test(new URL(u, self.location.href).pathname), key = isPage ? pageKey(u) : u;
      return fetch(u, { cache: 'reload', credentials: 'same-origin' }).then(function (r) { if (r && r.ok) return c.put(key, r).then(function () { return 1; }); return 0; }, function () { return 0; });
    })).then(function (a) { var n = a.reduce(function (s, v) { return s + v; }, 0); reply({ ok: n === urls.length, n: n, of: urls.length }); });
  }));
});

/* 인터넷 먼저 · NET_MS 안에 안 되거나 실패하면 담아 둔 것 · 담아 둔 것도 없으면 원래 실패 그대로 */
function netFirst(req, key) {
  return caches.open(CACHE).then(function (c) {
    var done = false;
    var net = fetch(req).then(function (r) { if (r && r.ok && !done) { try { c.put(key, r.clone()); } catch (x) {} } return r; });
    var late = new Promise(function (ok) { setTimeout(function () { ok(null); }, NET_MS); });
    return Promise.race([net.then(function (r) { return r; }, function () { return null; }), late]).then(function (r) {
      if (r && r.ok) { done = true; return r; }
      return c.match(key).then(function (hit) { if (hit) { done = true; return hit; } return net; });
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request; if (req.method !== 'GET' || !sameOrigin(req.url)) return;
  var u = new URL(req.url);
  if (req.mode === 'navigate') { if (/^\/console(\.html)?$/.test(u.pathname) && u.searchParams.get('embed') !== '1') e.respondWith(netFirst(req, pageKey(req.url))); return; }   // 고객 미리 듣기(embed=1 · 마이페이지 창)는 타지 않는다(6-3 검토 ③)
  /* 화면 스크립트 — 담아 둔 목록에 있는 것만(소리 · 그 밖은 손대지 않고 지나간다) */
  if (req.destination !== 'script') return;
  e.respondWith(caches.open(CACHE).then(function (c) { return c.match(req.url); }).then(function (hit) { return hit ? netFirst(req, req.url) : fetch(req); }));
});
