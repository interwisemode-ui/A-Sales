/* A+ Daily Report — Firebase Cloud Messaging service worker (web push)
 * Served from ./firebase-messaging-sw.js so its default scope is /A-Sales/aplus-report/.
 * Registered by index.html via navigator.serviceWorker.register('./firebase-messaging-sw.js').
 */

importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyC0MehTEqcHuBIHEBjYGbwoirJhYP7Mo6o",
  authDomain: "aplus-sales-ledger.firebaseapp.com",
  databaseURL: "https://aplus-sales-ledger-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "aplus-sales-ledger",
  storageBucket: "aplus-sales-ledger.firebasestorage.app",
  messagingSenderId: "171577762626",
  appId: "1:171577762626:web:341b648653283ae18f5edb"
});

var messaging = firebase.messaging();

function swUrl(path) {
  try { return new URL(path, self.registration.scope).href; }
  catch (e) { return self.registration.scope; }
}

function appUrl() {
  return swUrl('./index.html');
}

function showPayloadNotification(payload) {
  var data = (payload && payload.data) || {};
  var note = (payload && payload.notification) || {};
  var title = data.title || note.title || 'A+ Daily Report';
  var body = data.body || note.body || '';
  var options = {
    body: body,
    icon: swUrl('./icon-192.png'),
    badge: swUrl('./icon-192.png'),
    tag: data.tag || ('aplus-' + Date.now()),
    renotify: true,
    data: {
      clickUrl: data.clickUrl || appUrl(),
      kind: data.kind || '',
      floor: data.floor || '',
      slotId: data.slotId || ''
    }
  };
  return self.registration.showNotification(title, options);
}

/* FCM data messages arrive here while the app is in the background or closed. */
messaging.onBackgroundMessage(function (payload) {
  return showPayloadNotification(payload);
});

/* Open the report app (or focus a window that already has it) when a notification is tapped. */
self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var data = event.notification.data || {};
  var target = data.clickUrl || appUrl();
  event.waitUntil((async function () {
    var all = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (var i = 0; i < all.length; i++) {
      var c = all[i];
      if (c.url && c.url.indexOf(self.registration.scope) === 0) {
        try { await c.focus(); return; } catch (e) { /* try next window */ }
      }
    }
    if (clients.openWindow) { try { await clients.openWindow(target); } catch (e) { /* nothing else to open */ } }
  })());
});
