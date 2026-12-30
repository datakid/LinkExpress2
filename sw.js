const CACHE = 'linkbench-1';
const SHELL = ['./', 'css/bench.css', 'js/icons.js', 'js/app.js', 'fihrist.json', 'jobs.json', 'fonts/latin.woff2', 'fonts/arabic.woff2', 'favicon.svg', 'site.webmanifest'].map((path) => new URL(path, self.registration.scope).href);

async function pull(cache, url) {
  const response = await fetch(url, { cache: 'no-cache' });
  if (response.ok && !response.redirected) await cache.put(url, response.clone());
  return response;
}

async function serve(event, url) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(url);
  if (!hit) return pull(cache, url);
  event.waitUntil(pull(cache, url).catch(() => {}));
  return hit;
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith('linkbench-') && name !== CACHE).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = event.request.url.split(/[?#]/)[0];
  if (SHELL.includes(url)) event.respondWith(serve(event, url));
});
