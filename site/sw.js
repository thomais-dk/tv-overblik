// Service worker: viser de senest hentede programmer uden internet (research.md R9).
// Siden: cache først. Data (guide.json, config.json): netværk først, cache som reserve.
// Svar fra cachen får headeren "x-fra-cache: 1", så siden kan vise beskeden "Ingen forbindelse".

const VERSION = 'tv-overblik-v1';
const SIDE = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/data.js', 'js/time.js', 'js/render.js', 'js/speech.js',
  'icons/icon-192.png', 'icons/apple-touch-icon.png',
];
const DATA = ['config.json', 'data/guide.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(SIDE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function erData(url) {
  return DATA.some((d) => url.pathname.endsWith(`/${d}`));
}

async function netvaerkFoerst(request) {
  const cache = await caches.open(VERSION);
  const noegle = new URL(request.url).pathname;
  try {
    const svar = await fetch(request, { cache: 'no-store' });
    if (svar.ok) await cache.put(noegle, svar.clone());
    return svar;
  } catch (err) {
    const gemt = await cache.match(noegle);
    if (!gemt) throw err;
    const headers = new Headers(gemt.headers);
    headers.set('x-fra-cache', '1');
    return new Response(await gemt.blob(), { status: 200, headers });
  }
}

async function cacheFoerst(request) {
  const gemt = await caches.match(request, { ignoreSearch: true });
  const hent = fetch(request)
    .then(async (svar) => {
      if (svar.ok) (await caches.open(VERSION)).put(request, svar.clone());
      return svar;
    })
    .catch(() => gemt);
  return gemt ?? hent;
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(erData(url) ? netvaerkFoerst(event.request) : cacheFoerst(event.request));
});
