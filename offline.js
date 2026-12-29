const CACHE="nogor-daddy-e15bc494ed46df6a", FILES=["index.html","app.js","app.css","assets/baloo-da-2-bengali-800-normal-OGSGFMWZ.woff2","assets/e0-mini.webp","assets/e0.webp","assets/e1-mini.webp","assets/e1.webp","assets/e2-mini.webp","assets/e2.webp","assets/e3-mini.webp","assets/e3.webp","assets/hind-siliguri-bengali-500-normal-IVMGPUWB.woff2","assets/hind-siliguri-bengali-700-normal-UBL2ZCSL.woff2","assets/l0-mini.webp","assets/l0.webp","assets/l1-mini.webp","assets/l1.webp","assets/l10-mini.webp","assets/l10.webp","assets/l11-mini.webp","assets/l11.webp","assets/l12-mini.webp","assets/l12.webp","assets/l13-mini.webp","assets/l13.webp","assets/l14-mini.webp","assets/l14.webp","assets/l15-mini.webp","assets/l15.webp","assets/l16-mini.webp","assets/l16.webp","assets/l17-mini.webp","assets/l17.webp","assets/l18-mini.webp","assets/l18.webp","assets/l19-mini.webp","assets/l19.webp","assets/l2-mini.webp","assets/l2.webp","assets/l20-mini.webp","assets/l20.webp","assets/l21-mini.webp","assets/l21.webp","assets/l22-mini.webp","assets/l22.webp","assets/l23-mini.webp","assets/l23.webp","assets/l3-mini.webp","assets/l3.webp","assets/l4-mini.webp","assets/l4.webp","assets/l5-mini.webp","assets/l5.webp","assets/l6-mini.webp","assets/l6.webp","assets/l7-mini.webp","assets/l7.webp","assets/l8-mini.webp","assets/l8.webp","assets/l9-mini.webp","assets/l9.webp","assets/lilita-one-latin-400-normal-NEBCEEUE.woff2","assets/menu.webp","assets/p0-mini.webp","assets/p0.webp","assets/p1-mini.webp","assets/p1.webp","assets/p10-mini.webp","assets/p10.webp","assets/p11-mini.webp","assets/p11.webp","assets/p12-mini.webp","assets/p12.webp","assets/p13-mini.webp","assets/p13.webp","assets/p14-mini.webp","assets/p14.webp","assets/p15-mini.webp","assets/p15.webp","assets/p16-mini.webp","assets/p16.webp","assets/p17-mini.webp","assets/p17.webp","assets/p18-mini.webp","assets/p18.webp","assets/p19-mini.webp","assets/p19.webp","assets/p2-mini.webp","assets/p2.webp","assets/p20-mini.webp","assets/p20.webp","assets/p21-mini.webp","assets/p21.webp","assets/p22-mini.webp","assets/p22.webp","assets/p23-mini.webp","assets/p23.webp","assets/p24-mini.webp","assets/p24.webp","assets/p25-mini.webp","assets/p25.webp","assets/p26-mini.webp","assets/p26.webp","assets/p27-mini.webp","assets/p27.webp","assets/p28-mini.webp","assets/p28.webp","assets/p29-mini.webp","assets/p29.webp","assets/p3-mini.webp","assets/p3.webp","assets/p30-mini.webp","assets/p30.webp","assets/p31-mini.webp","assets/p31.webp","assets/p32-mini.webp","assets/p32.webp","assets/p33-mini.webp","assets/p33.webp","assets/p34-mini.webp","assets/p34.webp","assets/p35-mini.webp","assets/p35.webp","assets/p4-mini.webp","assets/p4.webp","assets/p5-mini.webp","assets/p5.webp","assets/p6-mini.webp","assets/p6.webp","assets/p7-mini.webp","assets/p7.webp","assets/p8-mini.webp","assets/p8.webp","assets/p9-mini.webp","assets/p9.webp","assets/river.mp3","assets/river.webp","assets/s0-mini.webp","assets/s0.webp","assets/s1-mini.webp","assets/s1.webp","assets/s10-mini.webp","assets/s10.webp","assets/s11-mini.webp","assets/s11.webp","assets/s2-mini.webp","assets/s2.webp","assets/s3-mini.webp","assets/s3.webp","assets/s4-mini.webp","assets/s4.webp","assets/s5-mini.webp","assets/s5.webp","assets/s6-mini.webp","assets/s6.webp","assets/s7-mini.webp","assets/s7.webp","assets/s8-mini.webp","assets/s8.webp","assets/s9-mini.webp","assets/s9.webp","assets/title.webp"];
// The build supplies CACHE and FILES for this revision.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES.map((path) => new Request(path, { cache: 'reload' }))))
      // Refreshing one tab should pick up the new room protocol even if a
      // second tab is open. Never force a reload of an active game.
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith('nogor-daddy-') && name !== CACHE) await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const base = new URL(self.registration.scope).pathname;
  if (!url.pathname.startsWith(base)) return;
  const path = url.pathname.slice(base.length) || 'index.html';
  if (!FILES.includes(path)) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => (await cache.match(path)) || fetch(event.request)),
  );
});
