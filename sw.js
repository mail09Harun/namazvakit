// Service Worker - Offline Desteği ve PWA
const CACHE_NAME = 'namaz-vakitleri-v1.0.0';
const ASSETS_TO_CACHE = [
    '/index.html',
    '/styles.css',
    '/config.js',
    '/utils.js',
    '/storage.js',
    '/prayerTimes.js',
    '/qibla.js',
    '/notifications.js',
    '/app.js',
    '/manifest.json'
];

// Yükleme - Cache'leme
self.addEventListener('install', (event) => {
    console.log('Service Worker: Yükleniyor...');
    
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('Service Worker: Dosyalar cache\'leniyor');
                return cache.addAll(ASSETS_TO_CACHE);
            })
            .then(() => self.skipWaiting())
    );
});

// Aktivasyon - Eski cache'leri temizle
self.addEventListener('activate', (event) => {
    console.log('Service Worker: Aktif ediliyor...');
    
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cache) => {
                    if (cache !== CACHE_NAME) {
                        console.log('Service Worker: Eski cache siliniyor:', cache);
                        return caches.delete(cache);
                    }
                })
            );
        })
    );
    
    return self.clients.claim();
});

// Fetch - Network First, Cache Fallback stratejisi
self.addEventListener('fetch', (event) => {
    // API istekleri için
    if (event.request.url.includes('api.aladhan.com')) {
        event.respondWith(
            fetch(event.request)
                .then((response) => {
                    // Başarılı API yanıtını cache'le
                    if (response.ok) {
                        const responseClone = response.clone();
                        caches.open(CACHE_NAME).then((cache) => {
                            cache.put(event.request, responseClone);
                        });
                    }
                    return response;
                })
                .catch(() => {
                    // Network başarısızsa cache'den dön
                    return caches.match(event.request);
                })
        );
    } 
    // Statik dosyalar için Cache First stratejisi
    else {
        event.respondWith(
            caches.match(event.request)
                .then((response) => {
                    if (response) {
                        return response;
                    }
                    
                    return fetch(event.request)
                        .then((response) => {
                            // Sadece GET isteklerini cache'le
                            if (event.request.method === 'GET') {
                                const responseClone = response.clone();
                                caches.open(CACHE_NAME).then((cache) => {
                                    cache.put(event.request, responseClone);
                                });
                            }
                            return response;
                        });
                })
                .catch(() => {
                    // Offline sayfası göster (isteğe bağlı)
                    return new Response(
                        '<h1>Offline</h1><p>İnternet bağlantınız yok</p>',
                        { headers: { 'Content-Type': 'text/html' } }
                    );
                })
        );
    }
});

// Bildirimler için
self.addEventListener('push', (event) => {
    const data = event.data ? event.data.json() : {};
    
    const options = {
        body: data.body || 'Namaz vakti girdi',
        icon: '/icon-192.png',
        badge: '/icon-72.png',
        vibrate: [200, 100, 200],
        data: {
            dateOfArrival: Date.now(),
            primaryKey: 1
        },
        actions: [
            {
                action: 'explore',
                title: 'Aç',
                icon: '/icon-72.png'
            },
            {
                action: 'close',
                title: 'Kapat',
                icon: '/icon-72.png'
            }
        ]
    };
    
    event.waitUntil(
        self.registration.showNotification(data.title || 'Namaz Vakti', options)
    );
});

// Bildirim tıklama
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    
    if (event.action === 'explore') {
        event.waitUntil(
            clients.openWindow('/')
        );
    }
});

// Arka plan senkronizasyonu
self.addEventListener('sync', (event) => {
    if (event.tag === 'sync-prayer-times') {
        event.waitUntil(syncPrayerTimes());
    }
});

async function syncPrayerTimes() {
    try {
        // API'den güncel verileri al
        const response = await fetch('https://api.aladhan.com/v1/timingsByCity?city=Bursa&country=Turkey&method=13');
        const data = await response.json();
        
        // Cache'i güncelle
        const cache = await caches.open(CACHE_NAME);
        await cache.put(
            'https://api.aladhan.com/v1/timingsByCity?city=Bursa&country=Turkey&method=13',
            new Response(JSON.stringify(data))
        );
        
        console.log('Service Worker: Namaz vakitleri senkronize edildi');
    } catch (error) {
        console.error('Service Worker: Senkronizasyon hatası:', error);
    }
}

// Periyodik senkronizasyon (Chrome 80+)
self.addEventListener('periodicsync', (event) => {
    if (event.tag === 'daily-prayer-sync') {
        event.waitUntil(syncPrayerTimes());
    }
});
