const CACHE_NAME = 'nyang-magic-recipe-v62';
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
  './assets/cats/bori_wink.png',
  './assets/cats/bori_walk_a.png',
  './assets/cats/bori_walk_b.png',
  './assets/cats/bori_run.png',
  './assets/cats/bori_sleep.png',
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
  './assets/furniture/cauldron_main.png',
  './assets/furniture/hidden_furn_cloud_rug.png',
  './assets/furniture/hidden_furn_crystal_tower.png',
  './assets/furniture/hidden_furn_fairy_tree.png',
  './assets/furniture/hidden_furn_golden_cauldron.png',
  './assets/furniture/hidden_furn_moon_window.png',
  './assets/furniture/plant_cactus.png',
  './assets/furniture/plant_candle.png',
  './assets/furniture/plant_chandelier.png',
  './assets/furniture/plant_fairy.png',
  './assets/furniture/plant_firefly.png',
  './assets/furniture/plant_lamp.png',
  './assets/furniture/plant_lantern.png',
  './assets/furniture/plant_lavender.png',
  './assets/furniture/plant_monstera.png',
  './assets/furniture/plant_mushroom.png',
  './assets/furniture/plant_neoncat.png',
  './assets/furniture/plant_projector.png',
  './assets/furniture/plant_rose.png',
  './assets/furniture/plant_sakura.png',
  './assets/furniture/plant_snowtree.png',
  './assets/furniture/plant_stained.png',
  './assets/furniture/plant_sunflower.png',
  './assets/furniture/plant_sungarland.png',
  './assets/furniture/plant_tulip.png',
  './assets/furniture/prop_books.png',
  './assets/furniture/prop_cakestand.png',
  './assets/furniture/prop_clock.png',
  './assets/furniture/prop_coffee.png',
  './assets/furniture/prop_cookiejar.png',
  './assets/furniture/prop_crystalball.png',
  './assets/furniture/prop_diffuser.png',
  './assets/furniture/prop_easel.png',
  './assets/furniture/prop_fountain.png',
  './assets/furniture/prop_jewelry.png',
  './assets/furniture/prop_knitting.png',
  './assets/furniture/prop_musicbox.png',
  './assets/furniture/prop_piggybank.png',
  './assets/furniture/prop_recipebook.png',
  './assets/furniture/prop_snowglobe.png',
  './assets/furniture/prop_taiyaki.png',
  './assets/furniture/prop_tea.png',
  './assets/furniture/prop_telescope.png',
  './assets/furniture/prop_turntable.png',
  './assets/furniture/prop_yarn.png',
  './assets/furniture/rug_bear.png',
  './assets/furniture/rug_cloud.png',
  './assets/furniture/rug_cotton.png',
  './assets/furniture/rug_croissant.png',
  './assets/furniture/rug_donut.png',
  './assets/furniture/rug_flower.png',
  './assets/furniture/rug_knit.png',
  './assets/furniture/rug_lemon.png',
  './assets/furniture/rug_macaron.png',
  './assets/furniture/rug_moonlace.png',
  './assets/furniture/rug_paw.png',
  './assets/furniture/rug_persian.png',
  './assets/furniture/rug_picnic.png',
  './assets/furniture/rug_quilt.png',
  './assets/furniture/rug_rainbow.png',
  './assets/furniture/rug_sakura.png',
  './assets/furniture/rug_sunflower.png',
  './assets/furniture/rug_velvet.png',
  './assets/furniture/rug_zodiac.png',
  './assets/furniture/tower_berry.png',
  './assets/furniture/tower_box.png',
  './assets/furniture/tower_bread.png',
  './assets/furniture/tower_castle.png',
  './assets/furniture/tower_cheese.png',
  './assets/furniture/tower_cloud.png',
  './assets/furniture/tower_donut.png',
  './assets/furniture/tower_hammock.png',
  './assets/furniture/tower_honey.png',
  './assets/furniture/tower_macaron.png',
  './assets/furniture/tower_melon.png',
  './assets/furniture/tower_mushroom.png',
  './assets/furniture/tower_observatory.png',
  './assets/furniture/tower_palace.png',
  './assets/furniture/tower_pumpkin.png',
  './assets/furniture/tower_sakura.png',
  './assets/furniture/tower_shell.png',
  './assets/furniture/tower_teacup.png',
  './assets/furniture/tower_tent.png',
  './assets/furniture/tower_wood.png',
  './assets/furniture/win_arch.png',
  './assets/furniture/win_basic.png',
  './assets/furniture/win_blind.png',
  './assets/furniture/win_camellia.png',
  './assets/furniture/win_canopy.png',
  './assets/furniture/win_chiffon.png',
  './assets/furniture/win_dreamcatcher.png',
  './assets/furniture/win_flower.png',
  './assets/furniture/win_french.png',
  './assets/furniture/win_gingham.png',
  './assets/furniture/win_ivy.png',
  './assets/furniture/win_lace.png',
  './assets/furniture/win_macrame.png',
  './assets/furniture/win_pompom.png',
  './assets/furniture/win_raindrop.png',
  './assets/furniture/win_sakura.png',
  './assets/furniture/win_stained.png',
  './assets/furniture/win_starlight.png',
  './assets/furniture/win_sunflower.png',
  './assets/furniture/win_velvet.png',
  './assets/world/house-roof.png',
  './assets/world/spot-cauldron.png',
  './assets/world/spot-boutique.png',
  './assets/world/spot-arcade.png',
  './assets/world/spot-board.png',
  './assets/world/spot-bench.png',
  './assets/world/spot-guestbook.png',
  './assets/world/guestbook-bg.png',
  './assets/world/village-bg.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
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
