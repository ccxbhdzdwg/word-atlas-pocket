const CACHE = "word-atlas-pocket-v12";
const root = new URL("./", self.registration.scope).href;
const PRECACHE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./favicon.svg",
  "./icon-512.png",
  "./assets/index-7d0284ee.css",
  "./assets/index-1b3d4a4e.js",
  "./atlas/index.json"
];
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const shell = await fetch(root, {cache:"reload"});
    if (!shell.ok) throw new Error("Cannot cache application shell");
    await cache.put(root, shell);
    await Promise.all(PRECACHE.map(async path => {
      const url = new URL(path, root).href;
      if (!url.startsWith(root)) return;
      try {
        const res = await fetch(url, {cache:"reload"});
        if (res.ok) await cache.put(url, res);
      } catch { /* Origin may be slow; runtime caching will fill in. */ }
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => event.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith("word-atlas-pocket-") && key !== CACHE) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener("fetch", event => {
  const request = event.request;
  if(request.method !== "GET" || request.headers.has("range")) return;
  const url = request.url;
  if(!url.startsWith(root)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if(request.mode === "navigate") {
      try {return await fetch(request);} catch {return (await cache.match(root)) || (await cache.match(new URL("./index.html", root).href)) || Response.error();}
    }
    const cached = await cache.match(request);
    if(cached) return cached;
    const response = await fetch(request);
    if(response.ok) {
      try {await cache.put(request, response.clone());} catch { /* Device storage may be full. */ }
    }
    return response;
  })());
});
