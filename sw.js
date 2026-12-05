/* تطبيق راسخ: بيحفظ شاشة التطبيق نفسها عشان تفتح بسرعة وتظهر رسالة لطيفة لو النت فاصل.
   المنصات نفسها (جوجل سكريبت) دايمًا بتيجي من النت ومش بتتحفظ. */
var CACHE = 'rasikh-app-v5';
var SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon.png', 'icons/logo.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  if (u.pathname.indexOf('/admin/') === 0) return;   // تطبيق الإدارة ليه شغله لوحده
  /* الشبكة الأول (عشان أي تعديل يظهر فورًا)، ولو مفيش نت نرجع للمحفوظ */
  e.respondWith(fetch(e.request).then(function (r) {
    var copy = r.clone();
    caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
    return r;
  }).catch(function () {
    return caches.match(e.request, { ignoreSearch: true }).then(function (m) { return m || caches.match('index.html'); });
  }));
});
