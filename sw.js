const CACHE_NAME = 'healthy-life-static-v7';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './assets/icons/icon.svg',
  './assets/icons/pwa-192x192.png',
  './assets/icons/pwa-512x512.png',
  './assets/icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.includes('/api/')) {
    return;
  }
  event.respondWith(
    fetch(event.request, { cache: 'no-store' })
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || Response.error()))
  );
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'Healthy Life Reminder',
    body: 'Time for your scheduled wellness check-in!',
    tag: 'hl_reminder',
    url: './?page=notifications',
    reminderKey: 'water',
    actionType: 'none',
    mealType: '',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      if (parsed && typeof parsed === 'object') {
        payload = Object.assign(payload, parsed);
      }
    } catch {
      try {
        payload.body = event.data.text() || payload.body;
      } catch {}
    }
  }

  let actions = [{ action: 'open', title: 'Open App' }];
  if (payload.actionType === 'water') {
    actions = [
      { action: 'log_water', title: '+200 ml Done' },
      { action: 'open', title: 'Open Water' },
    ];
  } else if (payload.actionType === 'meal') {
    actions = [{ action: 'open_nutrition', title: 'Log ' + (payload.mealType || 'Meal') }];
  } else if (payload.actionType === 'sleep') {
    actions = [{ action: 'open_sleep', title: 'Log Sleep' }];
  }

  const options = {
    body: payload.body,
    icon: './assets/icons/pwa-192x192.png',
    badge: './assets/icons/pwa-192x192.png',
    tag: payload.tag || ('hl_' + (payload.reminderKey || 'reminder')),
    renotify: true,
    requireInteraction: true,
    vibrate: [240, 110, 240, 110, 320],
    timestamp: Date.now(),
    data: {
      url: payload.url || './',
      reminderKey: payload.reminderKey || '',
      actionType: payload.actionType || 'none',
      mealType: payload.mealType || '',
    },
    actions: actions,
  };

  event.waitUntil(self.registration.showNotification(payload.title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = (event.notification && event.notification.data) || {};
  const action = event.action || 'open';

  let targetUrl = data.url || './';
  if (action === 'log_water') {
    targetUrl = './?page=water&quickWater=200';
  } else if (action === 'open_nutrition') {
    targetUrl = './?page=nutrition' + (data.mealType ? '&meal=' + encodeURIComponent(data.mealType) : '');
  } else if (action === 'open_sleep') {
    targetUrl = './?page=sleep';
  }

  const resolvedUrl = new URL(targetUrl, self.registration.scope || self.location.href).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        if (client && 'focus' in client) {
          client.postMessage({
            type: 'HL_NOTIFICATION_ACTION',
            action: action,
            reminderKey: data.reminderKey || '',
            mealType: data.mealType || '',
            url: resolvedUrl,
          });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(resolvedUrl);
      }
    })
  );
});

self.addEventListener('periodicsync', (event) => {
  if (event.tag !== 'hl-wellness-sync') return;
  event.waitUntil(
    self.registration.showNotification('Healthy Life Reminder', {
      body: 'Hydration & wellness check-in: Drink +200 ml water and log your meals!',
      icon: './assets/icons/pwa-192x192.png',
      badge: './assets/icons/pwa-192x192.png',
      tag: 'hl_periodic_checkin',
      renotify: true,
      vibrate: [200, 100, 200],
      data: { url: './?page=water', reminderKey: 'water', actionType: 'water' },
      actions: [
        { action: 'log_water', title: '+200 ml Done' },
        { action: 'open', title: 'Open App' },
      ],
    }).catch(() => {})
  );
});
