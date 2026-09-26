const SHELL_CACHE = "taptray-shell-v1";
const MENU_CACHE = "taptray-public-menu-v1";
const SHELL_PATHS = ["/", "/manifest.webmanifest", "/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    const page = await fetch("/");
    if (page.ok) {
      await cache.put("/", page.clone());
      const html = await page.text();
      const assets = [...html.matchAll(/(?:src|href)="([^\"]+\.(?:js|css))"/g)].map((match) => match[1]);
      await Promise.all(assets.map(async (asset) => {
        try {
          const response = await fetch(asset);
          if (response.ok) await cache.put(asset, response);
        } catch { /* A failed optional asset can be fetched on the next visit. */ }
      }));
    }
    await Promise.all(SHELL_PATHS.slice(1).map(async (path) => {
      try { await cache.add(path); } catch { /* Keep installing if an optional shell file is unavailable. */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("taptray-") && ![SHELL_CACHE, MENU_CACHE].includes(key)).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  const isPublicMenu = url.pathname.startsWith("/api/public/business/");
  if (isPublicMenu) {
    event.respondWith((async () => {
      const cache = await caches.open(MENU_CACHE);
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch {
        return (await cache.match(request)) || new Response(JSON.stringify({ success: false, message: "You are offline. Reconnect to load this menu." }), { status: 503, headers: { "Content-Type": "application/json" } });
      }
    })());
    return;
  }

  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/socket.io/")) return;
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try { return await fetch(request); }
      catch { return (await caches.match("/")) || new Response("You’re offline. Reconnect to open TapTray.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }); }
    })());
    return;
  }
  if (["script", "style", "image", "font"].includes(request.destination)) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) (await caches.open(SHELL_CACHE)).put(request, response.clone());
      return response;
    })());
  }
});
