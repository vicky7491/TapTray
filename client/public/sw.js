const SHELL_CACHE = "taptray-shell-v2";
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

function trackingDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("taptray-order-alerts", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("orders", { keyPath: "publicId" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readTrackingToken(publicId) {
  const database = await trackingDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction("orders", "readonly");
    const request = transaction.objectStore("orders").get(publicId);
    request.onsuccess = () => resolve(request.result?.token || "");
    request.onerror = () => reject(request.error);
  });
}

self.addEventListener("message", (event) => {
  if (event.data?.type !== "SAVE_ORDER_TRACKING_LINK" || !event.data.publicId || !event.data.token) return;
  event.waitUntil((async () => {
    const database = await trackingDatabase();
    await new Promise((resolve, reject) => {
      const transaction = database.transaction("orders", "readwrite");
      transaction.objectStore("orders").put({ publicId: event.data.publicId, token: event.data.token });
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
    });
    event.ports?.[0]?.postMessage({ saved: true });
  })());
});

self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data?.json() || {}; } catch { data = { body: event.data?.text() || "Your order is ready to collect." }; }
  event.waitUntil(self.registration.showNotification(data.title || "Your order is ready", {
    body: data.body || "Your food is ready to collect.",
    tag: data.tag || `taptray-order-${data.publicId || "ready"}`,
    icon: "/icon.svg",
    badge: "/icon.svg",
    data: { publicId: data.publicId || "", url: data.url || "/" },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const { publicId, url } = event.notification.data || {};
    let target = url || "/";
    if (publicId) {
      try {
        const token = await readTrackingToken(publicId);
        target = `/track/${publicId}${token ? `#${token}` : ""}`;
      } catch { target = `/track/${publicId}`; }
    }
    const absoluteTarget = new URL(target, self.location.origin).href;
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const existing = windows.find((client) => new URL(client.url).pathname === new URL(absoluteTarget).pathname);
    if (existing) { await existing.navigate(absoluteTarget); return existing.focus(); }
    return self.clients.openWindow(absoluteTarget);
  })());
});
