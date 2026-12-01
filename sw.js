const CACHE = "word-atlas-pocket-v2";
const root = new URL("./", self.registration.scope).href;
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const shell = await fetch(root, {cache:"reload"});
    if (!shell.ok) throw new Error("Cannot cache application shell");
    const html = await shell.clone().text();
    const assets = Array.from(html.matchAll(/(?:src|href)="([^"]*assets\/[^"]+)"/g), match => new URL(match[1], root).href)
      .filter(url => url.startsWith(root));
    try {
      await cache.addAll([...assets, new URL("atlas/index.json", root).href]);
    } catch {
      /* Origin may be slow; runtime caching will fill in. */
    }
    await cache.put(root, shell);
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
      try {return await fetch(request);} catch {return (await cache.match(root)) || Response.error();}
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
