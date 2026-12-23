const CACHE_NAME = 'nyang-magic-recipe-v96';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './icons/icon.svg',
  './icons/apple-touch-icon.png',
  './js/app.js',
  './js/catalog.js',
  './js/data.js',
  './js/storage.js',
  './js/limitedShop.js',
  './js/dailyBoard.js',
  './js/photoCard.js',
  './js/weatherSky.js',
  './js/worldCats.js',
  './js/zones.js',
  './js/audio.js',
  './js/art/icons.js',
  './js/art/cats.js',
  './js/art/room.js',
  './js/art/hiddenStages.js',
  './js/games/arcadeCatalog.js',
  './js/games/arcadeArt.js',
  './js/games/arcadeEngine.js',
  './js/games/gamesAction.js',
  './js/games/gamesPuzzle.js',
  './js/games/gamesSpotDiff.js',
  './js/views/roomView.js',
  './js/views/worldMapView.js',
  './js/views/mergeView.js',
  './js/views/catsView.js',
  './js/views/minigameView.js',
  './js/views/albumView.js',
  './assets/bg/kitchen.jpg',
  './assets/bg/kitchen_sunset.jpg',
  './assets/bg/study.jpg',
  './assets/bg/study_night.jpg',
  './assets/bg/study_rain.jpg',
  './assets/bg/terrace.jpg',
  './assets/bg/terrace_night.jpg',
  './assets/cats/mochi.png',
  './assets/cats/oreo.png',
  './assets/cats/kong.png',
  './assets/cats/cloud.png',
  './assets/cats/latte.png',
  './assets/cats/snow.png',
  './assets/cats/bori.png',
  './assets/cats/peach.png',
  './assets/cats/poses/mochi_wink.png',
  './assets/cats/poses/mochi_walk_a.png',
  './assets/cats/poses/mochi_walk_b.png',
  './assets/cats/poses/mochi_run.png',
  './assets/cats/poses/mochi_sleep.png',
  './assets/cats/poses/oreo_wink.png',
  './assets/cats/poses/oreo_walk_a.png',
  './assets/cats/poses/oreo_walk_b.png',
  './assets/cats/poses/oreo_run.png',
  './assets/cats/poses/oreo_sleep.png',
  './assets/cats/poses/kong_wink.png',
  './assets/cats/poses/kong_walk_a.png',
  './assets/cats/poses/kong_walk_b.png',
  './assets/cats/poses/kong_run.png',
  './assets/cats/poses/kong_sleep.png',
  './assets/cats/poses/cloud_wink.png',
  './assets/cats/poses/cloud_walk_a.png',
  './assets/cats/poses/cloud_walk_b.png',
  './assets/cats/cloud_run.png',
  './assets/cats/cloud_sleep.png',
  './assets/cats/latte_wink.png',
  './assets/cats/latte_walk_a.png',
  './assets/cats/latte_walk_b.png',
  './assets/cats/latte_run.png',
  './assets/cats/latte_sleep.png',
  './assets/cats/snow_wink.png',
  './assets/cats/snow_walk_a.png',
  './assets/cats/snow_walk_b.png',
  './assets/cats/snow_run.png',
  './assets/cats/snow_sleep.png',
  './assets/cats/poses/bori_wink.png',
  './assets/cats/poses/bori_walk_a.png',
  './assets/cats/poses/bori_walk_b.png',
  './assets/cats/poses/bori_run.png',
  './assets/cats/poses/bori_sleep.png',
  './assets/cats/poses/peach_wink.png',
  './assets/cats/poses/peach_walk_a.png',
  './assets/cats/poses/peach_walk_b.png',
  './assets/cats/poses/peach_run.png',
  './assets/cats/poses/peach_sleep.png',
  './assets/items/soup_1.png',
  './assets/items/soup_2.png',
  './assets/items/soup_3.png',
  './assets/items/soup_4.png',
  './assets/items/soup_5.png',
  './assets/items/soup_6.png',
  './assets/items/bakery_1.png',
  './assets/items/bakery_2.png',
  './assets/items/bakery_3.png',
  './assets/items/bakery_4.png',
  './assets/items/bakery_5.png',
  './assets/items/tea_1.png',
  './assets/items/tea_2.png',
  './assets/items/tea_3.png',
  './assets/items/tea_4.png',
  './assets/items/tea_5.png',
  './assets/items/gen_soup.png',
  './assets/items/gen_bakery.png',
  './assets/items/gen_tea.png',
  './assets/world/house-roof.png',
  './assets/world/spot-cauldron.png',
  './assets/world/spot-boutique.png',
  './assets/world/spot-arcade.png',
  './assets/world/spot-board.png',
  './assets/world/spot-bench.png',
  './assets/world/spot-guestbook.png',
  './assets/world/guestbook-bg.png',
  './assets/world/village-bg.png',
  './assets/world/bg-sharehouse.png',
  './assets/world/bg-cauldron.png',
  './assets/world/bg-boutique.png',
  './assets/world/bg-arcade.png',
  './assets/world/bg-parchment.png',
  './assets/zones/zone-lab.svg',
  './assets/zones/zone-camp.svg',
  './assets/zones/zone-karaoke.svg',
  './assets/zones/zone-arcade.svg',
  './assets/zones/icons/arcade-cabinet.svg',
  './assets/zones/icons/campfire.svg',
  './assets/zones/icons/claw-machine.svg',
  './assets/zones/icons/crystal-ball.svg',
  './assets/zones/icons/disco-ball.svg',
  './assets/zones/icons/flask.svg',
  './assets/zones/icons/hammock.svg',
  './assets/zones/icons/herb-pot.svg',
  './assets/zones/icons/mic.svg',
  './assets/zones/icons/microscope.svg',
  './assets/zones/icons/moon-flower.svg',
  './assets/zones/icons/paw-neon.svg',
  './assets/zones/icons/rainbow-flask.svg',
  './assets/zones/icons/signpost.svg',
  './assets/zones/icons/speaker.svg',
  './assets/zones/icons/star-neon.svg',
  './assets/zones/icons/string-lights.svg',
  './assets/zones/icons/tent.svg',
  './assets/zones/cats/cat-arcade.svg',
  './assets/zones/cats/cat-camp.svg',
  './assets/zones/cats/cat-karaoke.svg',
  './assets/zones/cats/cat-lab.svg',
  './assets/zones/cats/cat-podo.svg',
  './assets/zones/cats/cat-soli.svg',
  './assets/zones/cats/cat-melo.svg',
  './assets/zones/cats/cat-soda.svg',
  './assets/zones/cats/poses/podo_walk_a.svg',
  './assets/zones/cats/poses/podo_walk_b.svg',
  './assets/zones/cats/poses/podo_run.svg',
  './assets/zones/cats/poses/podo_sleep.svg',
  './assets/zones/cats/poses/podo_wink.svg',
  './assets/zones/cats/poses/soli_walk_a.svg',
  './assets/zones/cats/poses/soli_walk_b.svg',
  './assets/zones/cats/poses/soli_run.svg',
  './assets/zones/cats/poses/soli_sleep.svg',
  './assets/zones/cats/poses/soli_wink.svg',
  './assets/zones/cats/poses/melo_walk_a.svg',
  './assets/zones/cats/poses/melo_walk_b.svg',
  './assets/zones/cats/poses/melo_run.svg',
  './assets/zones/cats/poses/melo_sleep.svg',
  './assets/zones/cats/poses/melo_wink.svg',
  './assets/zones/cats/poses/soda_walk_a.svg',
  './assets/zones/cats/poses/soda_walk_b.svg',
  './assets/zones/cats/poses/soda_run.svg',
  './assets/zones/cats/poses/soda_sleep.svg',
  './assets/zones/cats/poses/soda_wink.svg',
  './assets/zones/cats/poses/mascot-lab_walk_a.svg',
  './assets/zones/cats/poses/mascot-lab_walk_b.svg',
  './assets/zones/cats/poses/mascot-lab_wink.svg',
  './assets/zones/cats/poses/mascot-lab_sleep.svg',
  './assets/zones/cats/poses/mascot-camp_walk_a.svg',
  './assets/zones/cats/poses/mascot-camp_walk_b.svg',
  './assets/zones/cats/poses/mascot-camp_wink.svg',
  './assets/zones/cats/poses/mascot-camp_sleep.svg',
  './assets/zones/cats/poses/mascot-karaoke_walk_a.svg',
  './assets/zones/cats/poses/mascot-karaoke_walk_b.svg',
  './assets/zones/cats/poses/mascot-karaoke_wink.svg',
  './assets/zones/cats/poses/mascot-karaoke_sleep.svg',
  './assets/zones/cats/poses/mascot-arcade_walk_a.svg',
  './assets/zones/cats/poses/mascot-arcade_walk_b.svg',
  './assets/zones/cats/poses/mascot-arcade_wink.svg',
  './assets/zones/cats/poses/mascot-arcade_sleep.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => Promise.allSettled(ASSETS.map((a) => cache.add(a))))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// 페이지에서 새 워커로 즉시 전환을 요청할 수 있게 함
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  if (event.request.url.includes('/api/')) return;
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const isStaticImg = /\.(png|jpg|jpeg|svg|webp)$/i.test(url.pathname);

  if (isStaticImg) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
