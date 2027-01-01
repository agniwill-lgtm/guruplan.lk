/* GuruPlan service worker – app shell cache-first, data network-first, fonts / MathJax cached when first used. */
var V = 'gp-v108';
var SHELL = ['./', 'index.html', 'css/app.css', 'js/nav.js', 'js/qr.js', 'js/figs.js', 'js/render.js', 'js/term.js', 'js/check.js', 'js/subjects.js', 'js/ai.js', 'js/plan.js', 'js/start.js', 'js/tt.js', 'js/primary.js', 'js/i18n.js', 'js/store.js', 'js/help.js', 'js/config.js', 'js/drive.js', 'js/onedrive.js', 'js/install.js', 'js/tour.js', 'js/news.js', 'js/feedback.js', 'js/slides.js', 'js/papers.js', 'js/viz.js', 'js/games.js', 'js/ui.js', 'js/kuru.js', 'js/contest.js', 'js/marks.js', 'js/art.js', 'js/arcade-core.js', 'js/arcade.js', 'js/maker.js', 'data/prompt/rules-full.txt', 'js/app.js', 'js/splash.js',
  'fonts/NotoSansTamil-VF.ttf', 'img/logo.svg', 'img/icon-192.png', 'img/icon-512.png', 'manifest.webmanifest', 'data/library.json'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(V).then(function (c) { return c.addAll(SHELL.map(function (u) { return new Request(u, { cache: 'reload' }); }));   /* past the browser's own 10-minute cache: otherwise a new version could be filled with old files */ }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('gp-') === 0 && k !== V; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request; if (r.method !== 'GET') return;
  var u = new URL(r.url);
  var isData = u.origin === location.origin && /\/data\//.test(u.pathname);
  var isCdn = /fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/.test(u.host);
  if (isData) { // network first
    e.respondWith(fetch(r).then(function (res) { var cp = res.clone(); caches.open(V).then(function (c) { c.put(r, cp); }); return res; }).catch(function () { return caches.match(r); }));
  } else if (u.origin === location.origin || isCdn) { // cache first
    e.respondWith(caches.match(r).then(function (hit) {
      return hit || fetch(r).then(function (res) { if (res.ok || res.type === 'opaque') { var cp = res.clone(); caches.open(V).then(function (c) { c.put(r, cp); }); } return res; });
    }));
  }
});
