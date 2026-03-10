const CACHE_NAME = 'sng-inventory-v1';

// Daftar URL library CDN dan aset lokal yang WAJIB disimpan agar bisa offline
const URLS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  // Library CDN Eksternal
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
  'https://cdn.jsdelivr.net/npm/chart.js',
  'https://cdn.jsdelivr.net/npm/chartjs-adapter-date-fns',
  'https://cdn.jsdelivr.net/npm/date-fns',
  'https://html2canvas.hertzen.com/dist/html2canvas.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
  'https://cdn.jsdelivr.net/npm/signature_pad@4.0.0/dist/signature_pad.umd.min.js',
  // Logo & Placeholder
  'https://i.ibb.co.com/4RC2psHG/Logo.png'
];

// 1. Event Install: Mengunduh dan menyimpan aset utama
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Service Worker: Caching Files');
        return cache.addAll(URLS_TO_CACHE);
      })
      .then(() => self.skipWaiting())
  );
});

// 2. Event Activate: Membersihkan cache versi lama jika ada pembaruan
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log('Service Worker: Menghapus cache lama', cache);
            return caches.delete(cache);
          }
        })
      );
    })
  );
  return self.clients.claim();
});

// 3. Event Fetch: Menyediakan file dari Cache jika ada, jika tidak ambil dari internet (Dynamic Caching)
self.addEventListener('fetch', (event) => {
  // Hanya proses metode GET
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      // Jika ada di cache, langsung gunakan! (Super cepat & bisa offline)
      if (cachedResponse) {
        return cachedResponse;
      }

      // Jika tidak ada di cache, coba ambil dari internet
      return fetch(event.request).then((networkResponse) => {
        // Jangan simpan ke cache jika response gagal
        // (response.type === 'opaque' diperlukan untuk CDN yang tidak punya header CORS)
        if (!networkResponse || (networkResponse.status !== 200 && networkResponse.type !== 'opaque')) {
          return networkResponse;
        }

        // Simpan file baru (seperti file font dari FontAwesome) ke dalam cache untuk penggunaan offline berikutnya
        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });

        return networkResponse;
      }).catch((error) => {
        console.error('Fetch gagal, Anda offline dan file belum di-cache:', event.request.url);
        // Karena ini Single Page App, kita tidak butuh fallback page rumit
      });
    })
  );
});