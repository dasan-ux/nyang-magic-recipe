const CACHE_NAME = 'nyang-magic-recipe-v135';
// v115: UI 리스킨 1차 — 192px WebP 썸네일(assets/thumbs/ 수백 장)은 프리캐시에 넣지 않고 런타임 캐시(cache-first)로만 받아 초기 설치 용량을 유지한다. 구버전 캐시는 activate에서 삭제된다.
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './icons/icon.svg',
  './icons/apple-touch-icon.png',
  './js/app.js',
  './js/visitTracker.js',
  './js/arcadeRanking.js',
  './js/catalog.js',
  './js/data.js',
  './js/storage.js',
  './js/limitedShop.js',
  './js/dailyBoard.js',
  './js/photoCard.js',
  './js/photoAlbum.js',
  './js/seasonPass.js',
  './js/weatherSky.js',
  './js/pixiWorld.js',
  './js/pixiCats.js',
  './js/roamCats.js',
  './js/magicStage.js',
  './js/vendor/pixi.min.js',
  './js/catMotionMath.js',
  './js/catMotion.js',
  './js/worldCats.js',
  './js/zones.js',
  './js/christmas.js',
  './js/cozyLife.js',
  './js/facilityUpgrade.js',
  './js/views/facilityView.js',
  './js/views/photoAlbumView.js',
  './js/views/seasonPassView.js',
  './js/zoneActivities.js',
  './js/zoneCodex.js',
  './js/zoneEvents.js',
  './js/zoneQuests.js',
  './js/audio.js',
  './js/art/icons.js',
  './js/icons.js',
  './js/art/cats.js',
  './js/art/room.js',
  './js/art/hiddenStages.js',
  './js/games/arcadeCatalog.js',
  './js/games/arcadeArt.js',
  './js/games/arcadeEngine.js',
  './js/games/gamesAction.js',
  './js/games/gamesPuzzle.js',
  './js/games/gamesSpotDiff.js',
  './js/views/worldMapView.js',
  './js/views/mergeView.js',
  './js/views/catsView.js',
  './js/views/minigameView.js',
  './js/views/arcadeRankingView.js',
  './js/views/albumView.js',
  './js/views/cozyView.js',
  './assets/cats/mochi.webp',
  './assets/cats/oreo.webp',
  './assets/cats/kong.webp',
  './assets/cats/cloud.webp',
  './assets/cats/latte.webp',
  './assets/cats/snow.webp',
  './assets/cats/bori.webp',
  './assets/cats/peach.webp',
  './assets/cats/poses/mochi_wink.webp',
  './assets/cats/poses/mochi_walk_a.webp',
  './assets/cats/poses/mochi_walk_mid_a.webp',
  './assets/cats/poses/mochi_walk_b.webp',
  './assets/cats/poses/mochi_walk_mid_b.webp',
  './assets/cats/poses/mochi_run.webp',
  './assets/cats/poses/mochi_sleep.webp',
  './assets/cats/poses/oreo_wink.webp',
  './assets/cats/poses/oreo_walk_a.webp',
  './assets/cats/poses/oreo_walk_mid_a.webp',
  './assets/cats/poses/oreo_walk_b.webp',
  './assets/cats/poses/oreo_walk_mid_b.webp',
  './assets/cats/poses/oreo_run.webp',
  './assets/cats/poses/oreo_sleep.webp',
  './assets/cats/poses/kong_wink.webp',
  './assets/cats/poses/kong_walk_a.webp',
  './assets/cats/poses/kong_walk_mid_a.webp',
  './assets/cats/poses/kong_walk_b.webp',
  './assets/cats/poses/kong_walk_mid_b.webp',
  './assets/cats/poses/kong_run.webp',
  './assets/cats/poses/kong_sleep.webp',
  './assets/cats/poses/cloud_wink.webp',
  './assets/cats/poses/cloud_walk_a.webp',
  './assets/cats/poses/cloud_walk_mid_a.webp',
  './assets/cats/poses/cloud_walk_b.webp',
  './assets/cats/poses/cloud_walk_mid_b.webp',
  './assets/cats/poses/latte_walk_mid_a.webp',
  './assets/cats/poses/latte_walk_mid_b.webp',
  './assets/cats/poses/snow_walk_mid_a.webp',
  './assets/cats/poses/snow_walk_mid_b.webp',
  './assets/cats/poses/bori_wink.webp',
  './assets/cats/poses/bori_walk_a.webp',
  './assets/cats/poses/bori_walk_mid_a.webp',
  './assets/cats/poses/bori_walk_b.webp',
  './assets/cats/poses/bori_walk_mid_b.webp',
  './assets/cats/poses/bori_run.webp',
  './assets/cats/poses/bori_sleep.webp',
  './assets/cats/poses/peach_wink.webp',
  './assets/cats/poses/peach_walk_a.webp',
  './assets/cats/poses/peach_walk_mid_a.webp',
  './assets/cats/poses/peach_walk_b.webp',
  './assets/cats/poses/peach_walk_mid_b.webp',
  './assets/cats/poses/peach_run.webp',
  './assets/cats/poses/peach_sleep.webp',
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
  './assets/world/house-roof.webp',
  './assets/world/spot-cauldron.webp',
  './assets/world/spot-boutique.webp',
  './assets/world/spot-arcade.webp',
  './assets/world/spot-board.webp',
  './assets/world/spot-bench.webp',
  './assets/world/spot-guestbook.webp',
  './assets/world/facility-workshop.webp',
  './assets/world/guestbook-bg.webp',
  './assets/world/village-bg.webp',
  './assets/world/bg-sharehouse.webp',
  './assets/world/bg-sharehouse-fade.webp',
  './assets/world/bg-cauldron.webp',
  './assets/world/bg-boutique.webp',
  './assets/world/bg-arcade.webp',
  './assets/world/bg-parchment.webp',
  './assets/christmas/tree-stage0.webp',
  './assets/christmas/tree-stage1.webp',
  './assets/christmas/tree-stage2.webp',
  './assets/christmas/tree-stage3.webp',
  './assets/christmas/santany.webp',
  './assets/christmas/poses/santany_wink.webp',
  './assets/christmas/poses/santany_walk_a.webp',
  './assets/christmas/poses/santany_walk_b.webp',
  './assets/christmas/poses/santany_run.webp',
  './assets/christmas/poses/santany_sleep.webp',
  './assets/zones/zone-lab.webp',
  './assets/zones/zone-camp.webp',
  './assets/zones/zone-karaoke.webp',
  './assets/zones/zone-arcade.webp',
  './assets/zones/zone-lab-open.webp',
  './assets/zones/zone-camp-open.webp',
  './assets/zones/zone-karaoke-open.webp',
  './assets/zones/zone-arcade-open.webp',
  './assets/zones/icons/arcade-cabinet.webp',
  './assets/zones/icons/campfire.webp',
  './assets/zones/icons/claw-machine.webp',
  './assets/zones/icons/crystal-ball.webp',
  './assets/zones/icons/disco-ball.webp',
  './assets/zones/icons/flask.webp',
  './assets/zones/icons/hammock.webp',
  './assets/zones/icons/herb-pot.webp',
  './assets/zones/icons/mic.webp',
  './assets/zones/icons/microscope.webp',
  './assets/zones/icons/moon-flower.webp',
  './assets/zones/icons/paw-neon.webp',
  './assets/zones/icons/rainbow-flask.webp',
  './assets/zones/icons/signpost.webp',
  './assets/zones/icons/speaker.webp',
  './assets/zones/icons/star-neon.webp',
  './assets/zones/icons/string-lights.webp',
  './assets/zones/icons/tent.webp',
  './assets/zones/cats/cat-arcade.webp',
  './assets/zones/cats/cat-camp.webp',
  './assets/zones/cats/cat-karaoke.webp',
  './assets/zones/cats/cat-lab.webp',
  './assets/zones/cats/cat-podo.webp',
  './assets/zones/cats/cat-soli.webp',
  './assets/zones/cats/cat-melo.webp',
  './assets/zones/cats/cat-soda.webp',
  './assets/zones/cats/poses/podo_walk_a.webp',
  './assets/zones/cats/poses/podo_walk_b.webp',
  './assets/zones/cats/poses/podo_run.webp',
  './assets/zones/cats/poses/podo_sleep.webp',
  './assets/zones/cats/poses/podo_wink.webp',
  './assets/zones/cats/poses/soli_walk_a.webp',
  './assets/zones/cats/poses/soli_walk_b.webp',
  './assets/zones/cats/poses/soli_run.webp',
  './assets/zones/cats/poses/soli_sleep.webp',
  './assets/zones/cats/poses/soli_wink.webp',
  './assets/zones/cats/poses/melo_walk_a.webp',
  './assets/zones/cats/poses/melo_walk_b.webp',
  './assets/zones/cats/poses/melo_run.webp',
  './assets/zones/cats/poses/melo_sleep.webp',
  './assets/zones/cats/poses/melo_wink.webp',
  './assets/zones/cats/poses/soda_walk_a.webp',
  './assets/zones/cats/poses/soda_walk_b.webp',
  './assets/zones/cats/poses/soda_run.webp',
  './assets/zones/cats/poses/soda_sleep.webp',
  './assets/zones/cats/poses/soda_wink.webp',
  './assets/zones/cats/poses/mascot-lab_walk_a.webp',
  './assets/zones/cats/poses/mascot-lab_walk_b.webp',
  './assets/zones/cats/poses/mascot-lab_wink.webp',
  './assets/zones/cats/poses/mascot-lab_sleep.webp',
  './assets/zones/cats/poses/mascot-camp_walk_a.webp',
  './assets/zones/cats/poses/mascot-camp_walk_b.webp',
  './assets/zones/cats/poses/mascot-camp_wink.webp',
  './assets/zones/cats/poses/mascot-camp_sleep.webp',
  './assets/zones/cats/poses/mascot-karaoke_walk_a.webp',
  './assets/zones/cats/poses/mascot-karaoke_walk_b.webp',
  './assets/zones/cats/poses/mascot-karaoke_wink.webp',
  './assets/zones/cats/poses/mascot-karaoke_sleep.webp',
  './assets/zones/cats/poses/mascot-arcade_walk_a.webp',
  './assets/zones/cats/poses/mascot-arcade_walk_b.webp',
  './assets/zones/cats/poses/mascot-arcade_wink.webp',
  './assets/zones/cats/poses/mascot-arcade_sleep.webp',
  './assets/world/world-backdrop.webp',
  './assets/world/world-backdrop-day.webp',
  './assets/world/village-bg-day.webp',
  './assets/world/viewport-day.webp',
  './assets/world/viewport-dusk.webp',
  './assets/zones/zone-lab-day.webp',
  './assets/zones/zone-camp-day.webp',
  './assets/zones/zone-karaoke-day.webp',
  './assets/zones/zone-arcade-day.webp',
  './assets/zones/zone-lab-locked-day.webp',
  './assets/zones/zone-camp-locked-day.webp',
  './assets/zones/zone-karaoke-locked-day.webp',
  './assets/zones/zone-arcade-locked-day.webp',
  './assets/cats/poses/cloud_run.webp',
  './assets/cats/poses/cloud_sleep.webp',
  './assets/cats/poses/latte_run.webp',
  './assets/cats/poses/latte_sleep.webp',
  './assets/cats/poses/latte_walk_a.webp',
  './assets/cats/poses/latte_walk_b.webp',
  './assets/cats/poses/latte_wink.webp',
  './assets/cats/poses/snow_run.webp',
  './assets/cats/poses/snow_sleep.webp',
  './assets/cats/poses/snow_walk_a.webp',
  './assets/cats/poses/snow_walk_b.webp',
  './assets/cats/poses/snow_wink.webp',
  './assets/zones/cats/poses/mascot-lab_run.webp',
  './assets/zones/cats/poses/mascot-camp_run.webp',
  './assets/zones/cats/poses/mascot-karaoke_run.webp',
  './assets/zones/cats/poses/mascot-arcade_run.webp',
  './assets/zones/items/arcade_cabinet_pro.webp',
  './assets/zones/items/arcade_claw_pro.webp',
  './assets/zones/items/arcade_floor_basic.webp',
  './assets/zones/items/arcade_floor_pro.webp',
  './assets/zones/items/arcade_racing_basic.webp',
  './assets/zones/items/arcade_racing_pro.webp',
  './assets/zones/items/arcade_wall_basic.webp',
  './assets/zones/items/arcade_wall_pro.webp',
  './assets/zones/items/karaoke_booth_basic.webp',
  './assets/zones/items/karaoke_booth_pro.webp',
  './assets/zones/items/karaoke_floor_basic.webp',
  './assets/zones/items/karaoke_floor_pro.webp',
  './assets/zones/items/karaoke_speaker_pro.webp',
  './assets/zones/items/karaoke_stage_basic.webp',
  './assets/zones/items/karaoke_wall_basic.webp',
  './assets/zones/items/karaoke_wall_pro.webp',
  './assets/zones/items/lab_floor_basic.webp',
  './assets/zones/items/lab_floor_pro.webp',
  './assets/zones/items/lab_machine_pro.webp',
  './assets/zones/items/lab_wall_basic.webp',
  './assets/zones/items/lab_wall_pro.webp',
  './assets/zones/items/tent_fire_pro.webp',
  './assets/zones/items/tent_floor_basic.webp',
  './assets/zones/items/tent_floor_pro.webp',
  './assets/zones/items/tent_hammock_pro.webp',
  './assets/zones/items/tent_tent_pro.webp',
  './assets/zones/items/tent_wall_basic.webp',
  './assets/zones/items/tent_wall_pro.webp',
  './assets/roam/cat-orange-walk.svg',
  './assets/roam/cat-orange-run.svg',
  './assets/roam/cat-orange-sit.svg',
  './assets/roam/cat-orange-sleep.svg',
  './assets/roam/cat-grey-walk.svg',
  './assets/roam/cat-grey-run.svg',
  './assets/roam/cat-grey-sit.svg',
  './assets/roam/cat-grey-sleep.svg',
  './assets/roam/cat-cream-walk.svg',
  './assets/roam/cat-cream-run.svg',
  './assets/roam/cat-cream-sit.svg',
  './assets/roam/cat-cream-sleep.svg',
  './assets/roam/cat-tux-walk.svg',
  './assets/roam/cat-tux-run.svg',
  './assets/roam/cat-tux-sit.svg',
  './assets/roam/cat-tux-sleep.svg',
  './assets/roam/prop-lantern.svg',
  './assets/roam/prop-bench.svg',
  './assets/roam/prop-pond.svg',
  './assets/roam/prop-tree.svg',
  './assets/roam/prop-bush.svg',
  './assets/roam/prop-fence.svg',
  './assets/roam/prop-mushroom.svg',
  './assets/roam/prop-basket.svg',
  './assets/roam/prop-sign.svg',
  './assets/roam/prop-pot.svg',
];

const isCoreAsset = (a) => a === './' || a.endsWith('index.html') || a.endsWith('styles.css') || a.indexOf('js/') === 2;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      const addReload = async (url) => {
        const res = await fetch(new Request(url, { cache: 'reload' }));
        if (!res || !res.ok) throw new Error(`precache failed: ${url}`);
        await cache.put(url, res);
      };
      const coreAssets = ASSETS.filter(isCoreAsset);
      const mediaAssets = ASSETS.filter((a) => !isCoreAsset(a));
      await Promise.all(coreAssets.map(addReload));
      await Promise.allSettled(mediaAssets.map(addReload));
    }).then(() => self.skipWaiting())
  );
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

function isCacheable(res) {
  return res && res.status === 200 && res.type === 'basic';
}

self.addEventListener('fetch', (event) => {
  if (event.request.url.includes('/api/')) return;
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  // v114: 관리자 전용 페이지(/admin)는 게임 캐시와 완전히 분리 — 프리캐시·런타임 캐시 모두 하지 않는다
  if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) return;
  if (url.pathname.includes('/apps-script/')) return;

  // v97: 이미지·스크립트·스타일 등 정적 파일은 cache-first — 캐시에 있으면 네트워크·재검증 없이
  // 즉시 반환해 팬 도중 새 요청/깜빡임이 생기지 않는다. 버전이 오르면 activate에서 구 캐시를 지운다.
  const isStatic = /\.(png|jpg|jpeg|svg|webp|css|js|woff2?)$/i.test(url.pathname);
  if (isStatic) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(event.request).then((cached) => {
          if (cached) return cached;
          return fetch(event.request).then((res) => {
            if (isCacheable(res)) {
              cache.put(event.request, res.clone());
            }
            return res;
          });
        })
      )
    );
    return;
  }

  // 문서(HTML)는 네트워크 우선, 오프라인일 때만 캐시 폴백
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (isCacheable(res)) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
