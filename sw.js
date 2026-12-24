/* تطبيق راسخ: بيحفظ شاشة التطبيق نفسها عشان تفتح بسرعة وتظهر رسالة لطيفة لو النت فاصل.
   المنصات نفسها (جوجل سكريبت) دايمًا بتيجي من النت ومش بتتحفظ. */
var CACHE = 'rasikh-app-v10';
var SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon.png', 'icons/logo.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE && k.indexOf('rasikh-app-') === 0; }).map(function (k) { return caches.delete(k); }));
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

function RK_OPEN_URL(d) { return self.registration.scope + 'index.html' + (d.app === 'exam' ? '?to=exam' : d.app === 'web' ? '?to=parent' : '') + (d.app && /^[a-z]{2,12}$/.test(d.screen || '') ? '&go=' + d.screen : ''); }
/* ===== الإشعارات: بتوصل حتى والتطبيق مقفول، ومعاها رقم على الأيقونة ===== */
function rkBadgeGet() { return caches.open('rk-badge').then(function (c) { return c.match('n').then(function (r) { return r ? r.text() : '0'; }); }).then(Number).catch(function () { return 0; }); }
function rkBadgeSet(n) {
  return caches.open('rk-badge').then(function (c) { return c.put('n', new Response(String(n))); }).then(function () {
    try { if (n > 0 && self.navigator.setAppBadge) return self.navigator.setAppBadge(n); if (!n && self.navigator.clearAppBadge) return self.navigator.clearAppBadge(); } catch (e) {}
  }).catch(function () {});
}
self.addEventListener('push', function (e) {
  var p = {};
  try { p = e.data ? e.data.json() : {}; } catch (x) { p = { data: { body: e.data ? e.data.text() : '' } }; }
  var d = p.data || (p.notification ? p.notification : p) || {};
  e.waitUntil(rkBadgeGet().then(function (n) { return rkBadgeSet(n + 1); }).then(function () {
    return self.registration.showNotification(d.title || 'راسخ', {
      body: d.body || '', icon: 'icons/icon-192.png', badge: 'icons/favicon.png', dir: 'rtl', lang: 'ar',
      actions: d.btn ? [{ action: 'go', title: d.btn }] : [],   // زرار تحت الإشعار (أندرويد). الآيفون: الضغط على الإشعار نفسه
      tag: d.tag || undefined, renotify: !!d.tag, data: { screen: d.screen || '', app: d.app || '' }
    });
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var d = e.notification.data || {};
  var url = RK_OPEN_URL(d);
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].url.indexOf(self.registration.scope) === 0 && list[i].url.indexOf('/admin/') === -1) { list[i].postMessage({ type: 'rk-sw-open', screen: d.screen, app: d.app }); return list[i].focus(); }
    }
    return self.clients.openWindow(url);
  }));
});
self.addEventListener('message', function (e) { if (e.data && e.data.type === 'clear-badge') rkBadgeSet(0); });
