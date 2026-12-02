const prefix = 'zaoshi-shiwan-';
const version = prefix + '40d80e4cd18e9d89';
const appPath = name => new URL(name, self.registration.scope).href;
const files = ['./', './group.html', './rush.html', './shop.html'].map(appPath);
const knownRoutes = new Map(files.map(url => [url, url]));
knownRoutes.set(appPath('./index.html'), files[0]);
for (const [index, game] of ['group', 'rush', 'shop'].entries()) {
  knownRoutes.set(appPath('./' + game), files[index + 1]);
  knownRoutes.set(appPath('./' + game + '/'), files[index + 1]);
}

async function saveFiles() {
  const cache = await caches.open(version);
  await Promise.all(files.map(async url => {
    const response = await fetch(url, { cache: 'reload', credentials: 'same-origin' });
    if (!response.ok || new URL(response.url).origin !== self.location.origin) throw new Error('Offline files unavailable');
    const responseForCache = response.redirected
      ? new Response(await response.blob(), { headers: { 'Content-Type': 'text/html; charset=utf-8' } }) : response;
    await cache.put(url, responseForCache);
  }));
}

self.addEventListener('install', event => {
  event.waitUntil(
    saveFiles().then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key.startsWith(prefix) && key !== version).map(key => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  const key = knownRoutes.get(url.origin + url.pathname);
  if (event.request.method !== 'GET' || !key) return;
  event.respondWith(caches.open(version).then(cache => cache.match(key)).then(response => response || fetch(event.request)));
});
