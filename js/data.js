// 냥이네 마법의 레시피 - 게임 마스터 데이터 (고도화 밸런스 & 일일 퀘스트 · 단계별 업적 · 220+ 카탈로그)

// v127: UI 커스텀 아이콘 세트(가격 라벨용)
import { nicon } from './icons.js';

import {
  COSTUME_CATEGORIES, COSTUMES, FURNITURE_CATEGORIES, FURNITURE,
  HIDDEN_COSTUMES, HIDDEN_FURNITURE, HIDDEN_REWARD_POOL,
  RARITY_INFO, getRarityLabel
} from './catalog.js';
import { getZoneIncomePerSec } from './zones.js';
import { getZoneDlcIncomeMultiplier } from './zoneActivities.js';
// v109: 하트 호감도 영구 보너스 · 오늘의 날씨 보너스를 실제 CPS에 반영
import { getAffectionCpsMultiplier, getWeatherIncomeMultiplier } from './cozyLife.js';
// v110: 마법 시설 레벨업 보너스(전체 CPS 배율 · 가마솥 최대 에너지)를 실제 수치에 반영
import { getFacilityCpsMultiplier, getFacilityMaxEnergyBonus } from './facilityUpgrade.js';

export {
  COSTUME_CATEGORIES, COSTUMES, FURNITURE_CATEGORIES, FURNITURE,
  HIDDEN_COSTUMES, HIDDEN_FURNITURE, HIDDEN_REWARD_POOL,
  RARITY_INFO, getRarityLabel
};

// ===== v120: 다프레임 걷기 시범 → v121: 마을 고양이 8종 전원 4프레임 확장 =====
// 마을 고양이 8종 모두 걷기 사이클을 4프레임(walk_a → walk_mid_a → walk_b → walk_mid_b)으로 순환한다.
// (v120 모찌 시범 → v121 오레오·콩이·구름이·라떼·눈송이·보리·복숭아 확장)
export const CAT_WALK_CYCLES = Object.freeze({
  mochi: Object.freeze(['walk_a', 'walk_mid_a', 'walk_b', 'walk_mid_b']),
  oreo: Object.freeze(['walk_a', 'walk_mid_a', 'walk_b', 'walk_mid_b']),
  kong: Object.freeze(['walk_a', 'walk_mid_a', 'walk_b', 'walk_mid_b']),
  cloud: Object.freeze(['walk_a', 'walk_mid_a', 'walk_b', 'walk_mid_b']),
  latte: Object.freeze(['walk_a', 'walk_mid_a', 'walk_b', 'walk_mid_b']),
  snow: Object.freeze(['walk_a', 'walk_mid_a', 'walk_b', 'walk_mid_b']),
  bori: Object.freeze(['walk_a', 'walk_mid_a', 'walk_b', 'walk_mid_b']),
  peach: Object.freeze(['walk_a', 'walk_mid_a', 'walk_b', 'walk_mid_b'])
});
export const DEFAULT_WALK_CYCLE = Object.freeze(['walk_a', 'walk_b']);
export function getCatWalkCycle(catId) {
  return CAT_WALK_CYCLES[catId] || DEFAULT_WALK_CYCLE;
}
export function hasWalk4Cycle(catId) {
  return Array.isArray(CAT_WALK_CYCLES[catId]) && CAT_WALK_CYCLES[catId].length === 4;
}

export const CATS = [
  {
    id: 'mochi',
    name: '모찌',
    breed: '치즈 태비',
    walkFrames: CAT_WALK_CYCLES.mochi,
    tag: '따뜻한 수셰프',
    personality: '다정한 요리사',
    magicTitle: '따끈 스프 마법',
    magicDesc: '스프 재료 생성 시 15% 확률로 Lv.2 바로 등장',
    magicType: 'soup_boost',
    cost: 0,
    jellyPerSec: 0.5,
    heartPerPet: 1,
    color: '#FFCB9A',
    accent: '#E08B52',
    floor: 'kitchen',
    spot: { x: 112, y: 274 },
    favSnack: '바삭 멸치 붕어빵',
    quotes: [
      '스프 끓이다 내 꼬리도 말려들어갈 뻔했다옹 🍲',
      '밤에 몰래 먹는 야식 라면이 국룰 아니냐옹?',
      '방금 꾹꾹이 프로급이었다. 팁은 츄르로 받겠다옹!',
      '오늘 저녁 메뉴 고민돼? 그냥 시켜 먹어라옹. 내가 허락함!',
      '가마솥 불 조절은 나한테 맡기고 발이나 뻗으라옹 🐾',
      '내가 스프에 피로 회복 마법 두 스푼 몰래 넣었다냥 ✨'
    ],
    diaries: [
      { lv: 1, title: '마법 가마솥의 첫날', text: '보글보글 맛있는 냄새가 퍼지는 셰어하우스 부엌에 자리 잡았다 냥. 주인님이 머리를 쓰다듬어 줄 때 제일 따뜻했다.' },
      { lv: 3, title: '비밀 레시피 연구', text: '단호박 두 개를 톡 합쳤더니 반짝이는 황금빛 향기가 났다 냥! 주인님 피로가 싹 풀리는 스프를 꼭 만들어야지.' },
      { lv: 5, title: '우리 집 작은 수호천사', text: '바쁜 하루 중에 잠깐이라도 나를 보러 와줘서 고마워 냥. 나는 언제나 가마솥 옆에서 기다리고 있을게.' }
    ]
  },
  {
    id: 'oreo',
    name: '오레오',
    breed: '턱시도 냥',
    walkFrames: CAT_WALK_CYCLES.oreo,
    tag: '깔끔한 파티시에',
    personality: '외향적인 깔끔쟁이',
    magicTitle: '달콤 오븐 마법',
    magicDesc: '베이커리 재료 생성 시 18% 확률로 Lv.2 바로 등장',
    magicType: 'bakery_boost',
    cost: 520,
    jellyPerSec: 1.2,
    heartPerPet: 2,
    color: '#4E4643',
    accent: '#FFFDF9',
    floor: 'kitchen',
    spot: { x: 266, y: 272 },
    favSnack: '따뜻한 캣밀크',
    quotes: [
      '방금 세수 47분 했는데 또 만지면… 아, 주인님이니까 봐줌 🎀',
      '내 턱시도 털 빠진 거 아니다. 행운의 깃털이 떨어진 거다옹!',
      '오늘 하루 퇴근까지 몇 분 남았냐옹? 카운트다운 같이 해줄까?',
      '크루아상 굽다가 내 앞발 젤리랑 헷갈렸다옹 🥐',
      '방 치워도 3분 뒤 털실이 굴러다니는 마법, 나도 안다옹…',
      '나비넥타이 각도 1도만 틀어져도 못 참는다냥. 완벽주의라옹!'
    ],
    diaries: [
      { lv: 1, title: '나비넥타이 파티시에', text: '턱시도를 단정하게 차려입고 셰어하우스에 입주했다 냥. 여기선 광고 소리도 안 나고 너무 평화롭다.' },
      { lv: 3, title: '완벽한 반죽 비율', text: '모찌 형아가 스프를 끓이는 동안 나는 옆에서 머핀을 구웠다. 주인님이 맛있게 웃어주셔서 꼬리가 저절로 올라갔다.' },
      { lv: 5, title: '오후의 티 파티', text: '힘들 땐 언제든 나한테 기대 냥. 내가 조용히 갸르릉 노래를 불러줄게.' }
    ]
  },
  {
    id: 'kong',
    name: '콩이',
    breed: '삼색 냥',
    walkFrames: CAT_WALK_CYCLES.kong,
    tag: '행운의 티마스터',
    personality: '애교 만점 복덩이',
    magicTitle: '에너지 충전 마법',
    magicDesc: '아이템 머지 시 16% 확률로 에너지 ⚡+2 회복',
    magicType: 'energy_refund',
    cost: 1350,
    jellyPerSec: 2.2,
    heartPerPet: 2,
    color: '#FFF8F0',
    accent: '#F29F67',
    floor: 'kitchen',
    spot: { x: 188, y: 306 },
    favSnack: '특제 연어 츄르',
    quotes: [
      '방금 먼지 뭉치랑 눈싸움해서 이겼다옹! 3초 만에! 👀',
      '주인님 꿀잠 방해 안 되게 내가 발끝으로 걷는 중 🐾',
      '혹시 냉장고 열었는데 뭐 꺼내려 했는지 까먹었냐옹? 나도 그래!',
      '잠깐 숨 돌릴 자유시간 5분 확보! 지금이다 냥! ⚡',
      '털실 굴리다 침대 밑에 숨겼다… 못 본 척해달라옹 🧶',
      '삼색 고양이 만지면 오늘 택배가 빨리 온다는 전설이 있다옹!'
    ],
    diaries: [
      { lv: 1, title: '행운의 삼색이', text: '삼색 고양이는 복을 부른대 냥! 주인님에게 매일 작은 행복이 찾아오게 빌었어.' },
      { lv: 3, title: '털실 뭉치 대소동', text: '분홍 털실을 굴리다가 내 몸에 칭칭 감겨버렸다 냥... 그래도 주인 풀어주며 웃어서 다행이야.' },
      { lv: 5, title: '가장 포근한 무릎', text: '하루 끝자락에 셰어하우스 불빛을 켜면, 셰어하우스의 따뜻한 온기가 느껴져 냥.' }
    ]
  },
  {
    id: 'cloud',
    name: '구름이',
    breed: '러시안블루',
    walkFrames: CAT_WALK_CYCLES.cloud,
    tag: '조용한 독서광',
    personality: '차분한 사색가',
    magicTitle: '티타임 향기 마법',
    magicDesc: '티타임 재료 생성 시 18% 확률로 Lv.2 바로 등장',
    magicType: 'tea_boost',
    cost: 3000,
    requireFloor: 'study',
    jellyPerSec: 3.8,
    heartPerPet: 3,
    color: '#A7B5C4',
    accent: '#7F91A3',
    floor: 'study',
    spot: { x: 120, y: 266 },
    favSnack: '따뜻한 캣밀크',
    quotes: [
      '아무것도 안 하는 것도 엄청난 생산 활동이다냥. 내가 증명함 📖',
      '비 오는 날엔 원래 집안일 파업하는 날이라고 책에 적혀있었다옹.',
      '완벽한 하루는 없지만, 완벽한 식빵 자세는 여기 있다옹 🍞',
      '지금 커피 식고 있다냥. 얼른 한 모금 마셔라옹 ☕',
      '생각이 많을 땐 내 배에 얼굴을 묻어봐라. 해결은 안 돼도 기분은 풀린다옹.',
      '내가 조용한 건 도도해서가 아니라 그냥 졸려서다냥 ☁️'
    ],
    diaries: [
      { lv: 1, title: '2층 독서실의 발견', text: '햇빛이 드는 책장 옆이 내 지정석이야 냥. 조용히 레시피 책을 넘기는 시간이 제일 좋아.' },
      { lv: 3, title: '비 오는 날의 갸르릉', text: '빗소리를 들으며 식빵을 구웠다. 아무것도 하지 않고 멍하니 있어도 좋은 시간이야 냥.' },
      { lv: 5, title: '마음의 쉼표', text: '누군가를 돌보느라 정작 자신을 잊지 말아요 냥. 여기선 오직 주인님이 주인공이야.' }
    ]
  },
  {
    id: 'latte',
    name: '라떼',
    breed: '크림 샴냥',
    walkFrames: CAT_WALK_CYCLES.latte,
    tag: '달콤한 바리스타',
    personality: '섬세한 미식가',
    magicTitle: '소망 별 보너스',
    magicDesc: '주문 배달 시 소망 별 ⭐ 보상 +20% 추가',
    magicType: 'star_bonus',
    cost: 5600,
    requireFloor: 'study',
    jellyPerSec: 6.0,
    heartPerPet: 4,
    color: '#F6E8D7',
    accent: '#8C6A54',
    floor: 'study',
    spot: { x: 248, y: 274 },
    favSnack: '특제 연어 츄르',
    quotes: [
      '아이스 아메리카노 샷 추가에 젤리 2스푼 넣어드릴까요? ☕',
      '오후 3시는 합법적 당 충전 타임이다냥. 초콜릿 어딨냐옹?',
      '손님, 여기서 한숨 쉬시면 서비스로 갸르릉 리필해 드립니다 🍮',
      '내 귀 끝이 탄 게 아니라 에스프레소 로스팅 컬러라옹!',
      '파란 눈에 비친 주인님… 오늘따라 좀 멋지다옹 ✨',
      '디저트는 영 칼로리라고 메뉴판 맨 밑에 내가 적어놨다냥!'
    ],
    diaries: [
      { lv: 1, title: '커피 향기 나는 냥이', text: '내 귀랑 발끝이 꼭 에스프레소 거품 같대 냥. 주인한테 달콤한 휴식을 선물하고 싶어.' },
      { lv: 3, title: '창가 일광욕', text: '오후 3시 햇살이 딱 내 자리에 들어와. 눈이 스르르 감기는 이 순간이 천국이야 냥.' },
      { lv: 5, title: '언제나 열려 있는 카페', text: '잠깐 숨 돌리고 싶은 시간, 라떼네 캣카페는 언제나 주인님을 위해 열려 있어 냥.' }
    ]
  },
  {
    id: 'snow',
    name: '눈송이',
    breed: '화이트 페르시안',
    walkFrames: CAT_WALK_CYCLES.snow,
    tag: '솜사탕 패셔니스타',
    personality: '우아한 멋쟁이',
    magicTitle: '반짝 젤리 보너스',
    magicDesc: '주문 배달 시 발바닥 젤리 🐾 보상 +25% 추가',
    magicType: 'jelly_bonus',
    cost: 9500,
    requireFloor: 'study',
    jellyPerSec: 9.5,
    heartPerPet: 5,
    color: '#FFFFFF',
    accent: '#FFD4DC',
    floor: 'study',
    spot: { x: 185, y: 308 },
    favSnack: '따뜻한 캣밀크',
    quotes: [
      '방금 빗질 안 했는데도 이 미모라니 좀 무섭다옹 ❄️',
      '새 모자 안 사주면 오늘 밤 이불 한가운데 대자로 뻗는다옹 🎀',
      '나 살찐 거 아니다! 겨울이라 공기를 머금은 거다옹!',
      '거울아 거울아, 이 집에서 제일 수고한 사람이 누구니? 바로 주인님이라옹!',
      '다른 냥이한테 내 왕관 빌려주지 마라옹. 내 전용이다냥 👑',
      '폭신한 털 한 번 만질 때마다 스트레스 -30% 효과 보장함!'
    ],
    diaries: [
      { lv: 1, title: '솜사탕이 아니야 냥!', text: '자꾸 친구들이 나를 푹신한 쿠션으로 착각하고 기대 냥. 그래도 따뜻하니까 봐줄게!' },
      { lv: 3, title: '분홍 리본의 날', text: '주인님이 골라준 예쁜 모자를 쓰고 거울을 봤어 냥. 우리 셰어하우스 최고 멋쟁이지?' },
      { lv: 5, title: '작은 동화 속 나라', text: '우리 집이 점점 예쁜 동화책 속처럼 변하고 있어 냥. 모두 주인님의 정성 덕분이야.' }
    ]
  },
  {
    id: 'bori',
    name: '보리',
    breed: '고등어 태비',
    walkFrames: CAT_WALK_CYCLES.bori,
    tag: '정원 탐험가',
    personality: '호기심 많은 나비사냥꾼',
    magicTitle: '더블 머지 행운',
    magicDesc: '머지할 때마다 보너스 발바닥 젤리 🐾+6 획득',
    magicType: 'merge_jelly',
    cost: 15500,
    requireFloor: 'terrace',
    jellyPerSec: 14.5,
    heartPerPet: 6,
    color: '#C7C9CE',
    accent: '#6E7480',
    floor: 'terrace',
    spot: { x: 118, y: 272 },
    favSnack: '바삭 멸치 붕어빵',
    quotes: [
      '수상하다… 방금 오락실에서 신기록 세운 걸 목격했다옹! 🎮',
      '창밖에 비둘기가 날 쳐다봤다. 내일 결투 신청할 거다옹.',
      '스카이 점프에서 날 고르면 구름 위까지 날아간다옹 ☁️',
      '테라스 화분에 몰래 캣닢 심어뒀다. 비밀이다옹 🌿',
      '나비 잡으려다 화분 넘어뜨릴 뻔… 아무도 못 봤지? 🦋',
      '명탐정의 촉이 말한다! 오늘 히든 보물 상자 열 각이다옹!'
    ],
    diaries: [
      { lv: 1, title: '꼬마 명탐정 등장', text: '테라스 구석구석 숨겨진 보물을 찾는 게 내 특기야 냥. 주인님이랑 같이 찾으면 더 재밌겠지?' },
      { lv: 3, title: '틀린그림의 비밀', text: '두 그림을 꼼꼼히 비교하면 작은 차이가 쏙쏙 보여 냥. 주인님 찾는 모습이 제일 멋져!' },
      { lv: 5, title: '보물보다 소중한 시간', text: '사실 내가 찾은 제일 큰 보물은 함께 보내는 이 소소한 순간이야 냥.' }
    ]
  },
  {
    id: 'peach',
    name: '복숭아',
    breed: '크림 칼리코 아기냥',
    walkFrames: CAT_WALK_CYCLES.peach,
    tag: '별빛 막내요정',
    personality: '사랑둥이 막내',
    magicTitle: '별빛 에너지 샘',
    magicDesc: '에너지 최대치 +20 증가 & 자동 회복 속도 향상',
    magicType: 'max_energy',
    cost: 25000,
    requireFloor: 'terrace',
    jellyPerSec: 22.0,
    heartPerPet: 8,
    color: '#FFE5EC',
    accent: '#FFA8B8',
    floor: 'terrace',
    spot: { x: 248, y: 280 },
    favSnack: '특제 연어 츄르',
    quotes: [
      '주인님! 나 오늘 혼자서 점프 10cm 성공했다옹!! (박수 쳐줘!) 🍑',
      '형아들이 나보고 아기래… 나 이제 다 컸는데! (입가에 우유 묻음)',
      '주인님 힘든 거 내가 다 먹어버릴게! 냠냠! 어… 좀 짜다옹!',
      '내 발바닥 젤리 한 번 만지면 피로 -50% 되는 전설이 있다옹 💕',
      '별똥별한테 주인님 로또 되게 해달라고 빌었다옹! (반띵하자 냥 ⭐)',
      '안아줘 안아줘~ 세상에서 주인님 품이 제일 푹신해 냥!'
    ],
    diaries: [
      { lv: 1, title: '아장아장 첫 걸음', text: '셰어하우스 막내로 왔어 냥! 아직 발바닥 젤리가 핑크빛 말랑말랑해.' },
      { lv: 3, title: '다 같이 낮잠 시간', text: '모찌 형아 배 위에 올라가서 쿨쿨 잤어 냥. 모두가 함께 있어서 외롭지 않아!' },
      { lv: 5, title: '영원한 냥이네 가족', text: '여덟 마리 모두가 주인님을 응원해 냥! 오늘도 내일도, 행복만 가득하길!' }
    ]
  },
  {
    id: 'podo',
    name: '포도',
    breed: '라벤더 그레이 냥',
    tag: '실험실 조수',
    personality: '호기심 많은 연구원',
    magicTitle: '보글 실험 마법',
    magicDesc: '실험실 시설 수익이 반짝반짝 빛나요',
    magicType: 'zone_lab',
    cost: 0,
    zoneId: 'lab',
    jellyPerSec: 6.0,
    heartPerPet: 4,
    color: '#C9C2E8',
    accent: '#7E74C4',
    floor: 'lounge',
    spot: { x: 150, y: 288 },
    favSnack: '특제 연어 츄르',
    quotes: [
      '플라스크 속 거품이 오늘따라 보라색이다옹! 성공 신호다냥 🧪',
      '실험 노트에 주인님 응원을 적어 뒀다옹. 제일 중요한 데이터다냥!',
      '캣닢 농도 3% 올렸더니 향기가 두 배가 됐다옹 🌿',
      '실패한 실험도 기록하면 보물이 된다냥. 주인님도 그렇다옹!',
      '현미경으로 젤리를 봤더니 별이 들어 있었다옹 ✨',
      '오늘의 가설: 쓰다듬으면 행복도가 오른다. 검증 부탁한다냥!'
    ],
    diaries: [
      { lv: 1, title: '실험실의 새 조수', text: '반짝 실험실이 열리던 날 셰어하우스 가족이 됐어 냥. 내 플라스크보다 주인님 웃음이 더 반짝여.' },
      { lv: 3, title: '무지개 거품 대성공', text: '일곱 가지 색 거품이 보글보글 올라왔어 냥! 모두에게 자랑했더니 박수를 받았어.' },
      { lv: 5, title: '가장 소중한 실험 결과', text: '오래 연구한 결론이야 냥. 행복은 멀리 있지 않고, 함께 있는 이 방 안에 있어.' }
    ]
  },
  {
    id: 'soli',
    name: '솔이',
    breed: '브라운 태비 냥',
    tag: '캠핑장 지킴이',
    personality: '느긋한 모닥불지기',
    magicTitle: '모닥불 온기 마법',
    magicDesc: '캠핑장 시설 수익이 따뜻하게 타올라요',
    magicType: 'zone_tent',
    cost: 0,
    zoneId: 'tent',
    jellyPerSec: 9.0,
    heartPerPet: 5,
    color: '#C98F5F',
    accent: '#8A5A33',
    floor: 'lounge',
    spot: { x: 185, y: 292 },
    favSnack: '바삭 멸치 붕어빵',
    quotes: [
      '모닥불에 군고구마 구워 뒀다옹. 주인님 몫은 제일 큰 거다냥 🔥',
      '솔잎 향 맡으면 마음이 차분해진다옹. 같이 쉬자냥 🌲',
      '텐트 안에서 빗소리 듣는 게 세상에서 제일 좋다옹.',
      '별자리 공부 중인데, 주인님 자리는 제일 밝은 별 옆이다냥 ⭐',
      '해먹에서 낮잠 자다 떨어질 뻔했다옹. 비밀로 해달라냥.',
      '캠핑의 규칙 첫째, 천천히. 둘째, 맛있게. 셋째, 쓰다듬기다옹!'
    ],
    diaries: [
      { lv: 1, title: '모닥불 곁의 첫 밤', text: '캠핑장이 열리던 날 가족이 됐어 냥. 모닥불보다 셰어하우스 불빛이 더 따뜻했어.' },
      { lv: 3, title: '별빛 돔 텐트', text: '텐트 천장에서 별이 쏟아졌어 냥. 주인님 소원도 같이 빌어 뒀어.' },
      { lv: 5, title: '느긋함의 마법', text: '서두르지 않아도 괜찮아 냥. 모닥불처럼 천천히, 그래도 따뜻하게 타오르면 돼.' }
    ]
  },
  {
    id: 'melo',
    name: '멜로',
    breed: '핑크 크림 냥',
    tag: '노래방 가수',
    personality: '반짝이는 무대 체질',
    magicTitle: '멜로디 응원 마법',
    magicDesc: '노래방 시설 수익이 리듬을 타요',
    magicType: 'zone_karaoke',
    cost: 0,
    zoneId: 'karaoke',
    jellyPerSec: 13.0,
    heartPerPet: 6,
    color: '#FFD3DE',
    accent: '#F28BA8',
    floor: 'lounge',
    spot: { x: 215, y: 300 },
    favSnack: '따뜻한 캣밀크',
    quotes: [
      '오늘 신곡 발표다옹! 제목은 주인님 응원가다냥 🎤',
      '미러볼 아래서 춤추면 젤리가 리듬을 탄다옹 ✨',
      '앵콜 요청이 쇄도 중이다냥. 주인님 자리만 비워 뒀다옹!',
      '고음 연습하다가 새들이 화음을 넣었다옹. 듀엣이다냥 🎵',
      '무대 의상 골라 달라옹. 리본이랑 모자 중에 고민이다냥!',
      '노래 한 곡에 피로가 녹는 마법, 지금 바로 들려줄게옹!'
    ],
    diaries: [
      { lv: 1, title: '첫 무대의 떨림', text: '노래방이 열리던 날 가족이 됐어 냥. 첫 소절에서 주인님이 박수 쳐 줘서 용기가 났어.' },
      { lv: 3, title: '미러볼 아래의 밤', text: '반짝이는 불빛 아래서 다 같이 노래했어 냥. 셰어하우스가 제일 큰 무대였어.' },
      { lv: 5, title: '영원한 앵콜', text: '내 노래는 언제나 주인님을 위한 거야 냥. 힘들 땐 언제든 앵콜을 외쳐 줘.' }
    ]
  },
  {
    id: 'soda',
    name: '소다',
    breed: '민트 화이트 냥',
    tag: '게임존 챔피언',
    personality: '톡톡 튀는 승부사',
    magicTitle: '콤보 보너스 마법',
    magicDesc: '게임존 시설 수익에 콤보가 붙어요',
    magicType: 'zone_arcade',
    cost: 0,
    zoneId: 'arcade',
    jellyPerSec: 18.0,
    heartPerPet: 7,
    color: '#DFF5EC',
    accent: '#4FBFA5',
    floor: 'lounge',
    spot: { x: 150, y: 312 },
    favSnack: '특제 연어 츄르',
    quotes: [
      '뽑기 기계에서 주인님 닮은 인형 뽑았다옹! 선물이다냥 🧸',
      '신기록까지 10점 남았다옹. 응원 버프 걸어 달라냥 🎮',
      '민트 소다처럼 톡 쏘는 하루 보내자옹! 내가 응원한다냥.',
      '콤보 99연속 성공했다옹. 발바닥이 아직 떨린다냥!',
      '게임은 져도 괜찮다옹. 같이 웃으면 그게 승리다냥.',
      '네온사인 아래서 춤추는 게 내 특기다옹. 보여줄까냥?'
    ],
    diaries: [
      { lv: 1, title: '게임존의 새 챔피언', text: '게임존이 열리던 날 가족이 됐어 냥. 첫 판부터 주인님이 응원해 줘서 이겼어.' },
      { lv: 3, title: '뽑기 대작전', text: '인형을 세 개나 뽑았어 냥! 하나는 주인님, 하나는 내 거, 하나는 비밀 선물이야.' },
      { lv: 5, title: '함께라서 즐거운 게임', text: '혼자 하는 신기록보다 함께 웃는 한 판이 더 좋아 냥. 앞으로도 같이 놀자.' }
    ]  },
  {
    id: 'santany',
    name: '산타냥',
    breed: '산타 모자 냥',
    tag: '크리스마스 선물 배달냥',
    personality: '포근한 선물 요정',
    magicTitle: '선물 상자 마법',
    magicDesc: '크리스마스 기간 한정 가족이에요 (12/24~12/31)',
    magicType: 'christmas',
    cost: 0,
    eventId: 'christmas',
    jellyPerSec: 10.0,
    heartPerPet: 6,
    color: '#FFF3E4',
    accent: '#D94F4F',
    floor: 'lounge',
    spot: { x: 245, y: 300 },
    favSnack: '따뜻한 캣밀크',
    quotes: [
      '메리 크리스마스다옹! 선물 상자에 응원을 가득 담아 왔다냥 🎁',
      '트리 별이 반짝이면 내 방울도 같이 울린다옹 🔔',
      '착한 주인님 목록에 이름이 제일 위에 있다냥!',
      '눈송이처럼 포근한 하루 보내자옹 ❄️',
      '루돌프보다 빠른 건 내 선물 배달이다냥!',
      '올해도 수고 많았다옹. 내년 선물도 예약해 뒀다냥 🎄'
    ],
    diaries: [
      { lv: 1, title: '트리 아래에서 만난 날', text: '마을 트리가 완성되던 밤, 선물 상자를 안고 셰어하우스 가족이 됐어 냥.' },
      { lv: 3, title: '선물 배달 대작전', text: '모두의 양말에 작은 선물을 넣어 뒀어 냥. 주인님 양말엔 제일 큰 응원을 넣었어.' },
      { lv: 5, title: '겨울이 지나도', text: '크리스마스가 지나도 나는 여기 있을게 냥. 포근함은 기간 한정이 아니니까.' }
    ]
  }
];

// 셰어하우스 3개 층 확장 시스템 (소망 별 ⭐로 해금!)
export const HOUSE_FLOORS = [
  {
    id: 'kitchen',
    name: '1층 · 마법의 부엌',
    shortName: '1층 부엌',
    icon: '🍲',
    unlockStars: 0,
    desc: '보글보글 마법 가마솥과 따뜻한 다락방 거실',
    cats: ['mochi', 'oreo', 'kong']
  },
  {
    id: 'study',
    name: '2층 · 햇살 독서실',
    shortName: '2층 독서실',
    icon: '📚',
    unlockStars: 90,
    desc: '포근한 레시피 책장과 햇살 창가 휴식 공간 (구름이·라떼·눈송이 입양 해금!)',
    cats: ['cloud', 'latte', 'snow']
  },
  {
    id: 'terrace',
    name: '3층 · 별빛 꽃 테라스',
    shortName: '3층 테라스',
    icon: '🌸',
    unlockStars: 240,
    desc: '꽃덩굴과 반짝 별빛 아래 나비가 날아드는 정원 (보리·복숭아 입양 해금!)',
    cats: ['bori', 'peach']
  },
  {
    id: 'lounge',
    name: '4층 · 존 라운지',
    shortName: '4층 라운지',
    icon: '🌈',
    unlockStars: 0,
    desc: '동서남북 존에서 온 친구들의 아지트 (첫 존 오픈 시 자동 개장!)',
    cats: ['podo', 'soli', 'melo', 'soda', 'santany']
  }
];

// 마법의 레시피 머지 체인 (3계열 × 5~6단계)
export const MERGE_CHAINS = {
  soup: {
    id: 'soup',
    name: '마법 스프',
    generatorName: '마법 가마솥',
    generatorIcon: '🫖',
    tint: '#FFE8D6',
    accent: '#D96B38',
    items: [
      { level: 1, id: 'soup_1', name: '새싹 허브', icon: '🌱', desc: '향긋한 숲속 어린 잎사귀' },
      { level: 2, id: 'soup_2', name: '아기 당근', icon: '🥕', desc: '아삭아삭 달콤한 미니 당근' },
      { level: 3, id: 'soup_3', name: '송이 버섯', icon: '🍄', desc: '숲속 이슬 먹고 자란 통통 버섯' },
      { level: 4, id: 'soup_4', name: '달콤 단호박', icon: '🎃', desc: '포슬포슬 노란 꿀단호박' },
      { level: 5, id: 'soup_5', name: '따끈 호박죽', icon: '🥣', desc: '부드럽게 끓여낸 엄마표 호박죽' },
      { level: 6, id: 'soup_6', name: '마법의 황금 스프', icon: '🍲', desc: '한 숟갈에 피로가 녹는 전설의 스프 ✨' }
    ]
  },
  bakery: {
    id: 'bakery',
    name: '달콤 베이커리',
    generatorName: '오븐 바구니',
    generatorIcon: '🧺',
    tint: '#FFE6EE',
    accent: '#D45274',
    items: [
      { level: 1, id: 'bakery_1', name: '고소한 밀가루', icon: '🌾', desc: '보송보송 갓 빻은 황금 밀' },
      { level: 2, id: 'bakery_2', name: '버터 크루아상', icon: '🥐', desc: '바삭하고 고소한 초승달 빵' },
      { level: 3, id: 'bakery_3', name: '딸기 머핀', icon: '🧁', desc: '핑크 생크림이 올라간 머핀' },
      { level: 4, id: 'bakery_4', name: '생크림 케이크', icon: '🍰', desc: '달콤한 딸기 한 조각 케이크' },
      { level: 5, id: 'bakery_5', name: '냥이 마카롱 타워', icon: '🎂', desc: '파스텔 마카롱이 쌓인 꿈의 디저트 ✨' }
    ]
  },
  tea: {
    id: 'tea',
    name: '힐링 티타임',
    generatorName: '찻잎 주전자',
    generatorIcon: '🍵',
    tint: '#E2F4E9',
    accent: '#3F8459',
    items: [
      { level: 1, id: 'tea_1', name: '향긋한 찻잎', icon: '🍃', desc: '아침 햇살 머금은 어린 찻잎' },
      { level: 2, id: 'tea_2', name: '캐모마일 티', icon: '🫖', desc: '마음이 차분해지는 따뜻한 꽃차' },
      { level: 3, id: 'tea_3', name: '꿀 레몬에이드', icon: '🍋', desc: '상큼달콤 비타민 충전 한 잔' },
      { level: 4, id: 'tea_4', name: '딸기 밀크티', icon: '🧋', desc: '부드러운 우유와 딸기 과육 듬뿍' },
      { level: 5, id: 'tea_5', name: '별빛 매직 포션', icon: '✨', desc: '소원이 이루어지는 반짝이는 차 🪄' }
    ]
  }
};

export function getMergeItemMeta(itemId) {
  for (const chain of Object.values(MERGE_CHAINS)) {
    const found = chain.items.find(it => it.id === itemId);
    if (found) return { ...found, chainId: chain.id, chainName: chain.name, tint: chain.tint, accent: chain.accent, maxLevel: chain.items.length };
  }
  return null;
}

// v81: 간식 3종 → 6종 확장 (기존 3종 보존 + 중간~고급 단계 3종 추가, 3열×2행 그리드)
export function getSnackByName(name) {
  return SNACKS.find(s => s.name === name) || null;
}

export const SNACKS = [
  { id: 'snack_milk', name: '따뜻한 캣밀크', icon: '🥛', cost: 75, exp: 20, hearts: 6, desc: '모든 고양이 친밀도 +20, 하트 +6' },
  { id: 'snack_fish', name: '바삭 멸치 붕어빵', icon: '🐟', cost: 190, exp: 52, hearts: 15, desc: '모든 고양이 친밀도 +52, 하트 +15' },
  { id: 'snack_churu', name: '특제 연어 츄르', icon: '🍤', cost: 420, exp: 120, hearts: 36, desc: '모든 고양이 친밀도 +120, 하트 +36' },
  { id: 'snack_tuna_tart', name: '촉촉 참치 타르트', icon: '🥧', cost: 1200, exp: 260, hearts: 75, desc: '모든 고양이 친밀도 +260, 하트 +75' },
  { id: 'snack_salmon_steak', name: '노릇 연어 스테이크', icon: '🍣', cost: 4500, exp: 600, hearts: 180, desc: '모든 고양이 친밀도 +600, 하트 +180' },
  { id: 'snack_magic_platter', name: '황금 마법 츄르 플래터', icon: '🍱', cost: 18000, exp: 1500, hearts: 450, desc: '모든 고양이 친밀도 +1500, 하트 +450' }
];

// v113: 이원화됐던 일일 퀘스트/미션을 KST 자정 기준 「오늘의 할 일」(dailyBoard.js) 하나로 통합했다.
// 기존 DAILY_QUESTS 6종 · DAILY_MILESTONES 3종은 제거됐고, 진행 카운터(state.daily)만 통계·숨은 상자 판정에 남는다.

// 단계별 장기 업적 (진행도 바 + 브론즈/실버/골드 티어!)
export const ACHIEVEMENTS = [
  // 머지 시리즈
  { id: 'ach_merge_30', tier: 'bronze', title: '마법 요리 입문', desc: '재료 30번 머지(합성)하기', target: 30, getVal: s => s.stats.totalMerges || 0, rewardJelly: 140, rewardStars: 10, rewardHearts: 8 },
  { id: 'ach_merge_120', tier: 'silver', title: '손맛의 달인 셰프', desc: '재료 120번 머지(합성)하기', target: 120, getVal: s => s.stats.totalMerges || 0, rewardJelly: 420, rewardStars: 24, rewardHearts: 20 },
  { id: 'ach_merge_350', tier: 'gold', title: '전설의 가마솥 마스터', desc: '재료 350번 머지(합성)하기', target: 350, getVal: s => s.stats.totalMerges || 0, rewardJelly: 1100, rewardStars: 55, rewardHearts: 45 },

  // 주문 배달 시리즈
  { id: 'ach_order_10', tier: 'bronze', title: '단골 손님 맞이', desc: '고양이 주문 10번 배달하기', target: 10, getVal: s => s.stats.ordersCompleted || 0, rewardJelly: 220, rewardStars: 14, rewardHearts: 12 },
  { id: 'ach_order_35', tier: 'silver', title: '소문난 마법 식당', desc: '고양이 주문 35번 배달하기', target: 35, getVal: s => s.stats.ordersCompleted || 0, rewardJelly: 680, rewardStars: 32, rewardHearts: 30 },
  { id: 'ach_order_100', tier: 'gold', title: '미슐랭 냥이 레스토랑', desc: '고양이 주문 100번 배달하기', target: 100, getVal: s => s.stats.ordersCompleted || 0, rewardJelly: 1800, rewardStars: 70, rewardHearts: 65 },

  // 오락실 미니게임 시리즈
  { id: 'ach_hidden_3', tier: 'bronze', title: '오락실 새내기', desc: '미니게임 5판 플레이하기', target: 5, getVal: s => (s.stats.arcadePlays || 0) + (s.stats.hiddenClearedCount || 0), rewardJelly: 180, rewardStars: 14, rewardHearts: 12 },
  { id: 'ach_hidden_12', tier: 'silver', title: '오락실 단골 냥이', desc: '미니게임 25판 플레이하기', target: 25, getVal: s => (s.stats.arcadePlays || 0) + (s.stats.hiddenClearedCount || 0), rewardJelly: 620, rewardStars: 36, rewardHearts: 35 },
  { id: 'ach_diff_3', tier: 'bronze', title: '다재다능 게이머', desc: '서로 다른 미니게임 8종 기록 세우기', target: 8, getVal: s => Object.keys(s.arcadeHighScores || {}).length, rewardJelly: 220, rewardStars: 16, rewardHearts: 14 },
  { id: 'ach_diff_12', tier: 'silver', title: '20종 올마스터', desc: '모든 미니게임(20종) 기록 달성하기', target: 20, getVal: s => Object.keys(s.arcadeHighScores || {}).length, rewardJelly: 950, rewardStars: 48, rewardHearts: 42 },
  { id: 'ach_perfect_5', tier: 'gold', title: 'S등급 하이스코어러', desc: '미니게임 S등급 10회 달성', target: 10, getVal: s => (s.stats.arcadeSGrades || 0) + (s.stats.perfectPuzzleCount || 0), rewardJelly: 820, rewardStars: 45, rewardHearts: 40 },

  // 하우스 & 가족 & 꾸미기
  { id: 'ach_floor_2', tier: 'silver', title: '2층 독서실 오픈', desc: '셰어하우스 2층 해금하기', target: 1, getVal: s => (s.unlockedFloors || []).includes('study') ? 1 : 0, rewardJelly: 480, rewardStars: 15, rewardHearts: 25 },
  { id: 'ach_floor_3', tier: 'gold', title: '3층 별빛 테라스', desc: '셰어하우스 3층 해금하기', target: 1, getVal: s => (s.unlockedFloors || []).includes('terrace') ? 1 : 0, rewardJelly: 1200, rewardStars: 30, rewardHearts: 50 },
  { id: 'ach_pet_40', tier: 'bronze', title: '다정한 손길', desc: '고양이 40번 쓰다듬기', target: 40, getVal: s => s.stats.totalPets || 0, rewardJelly: 160, rewardStars: 10, rewardHearts: 16 },
  { id: 'ach_pet_200', tier: 'silver', title: '프로 집사의 품격', desc: '고양이 200번 쓰다듬기', target: 200, getVal: s => s.stats.totalPets || 0, rewardJelly: 650, rewardStars: 28, rewardHearts: 45 },
  { id: 'ach_costume_3', tier: 'bronze', title: '귀여운 코디네이터', desc: '고양이 코스튬 5종 모으기', target: 5, getVal: s => Math.max(0, (s.ownedCostumes || []).filter(c => c !== 'none').length), rewardJelly: 360, rewardStars: 20, rewardHearts: 20 },
  { id: 'ach_costume_all', tier: 'gold', title: '냥이 패션쇼 디렉터', desc: '고양이 코스튬 25종 수집하기', target: 25, getVal: s => Math.max(0, (s.ownedCostumes || []).filter(c => c !== 'none').length), rewardJelly: 1800, rewardStars: 65, rewardHearts: 60 },
  { id: 'ach_hidden_item_1', tier: 'gold', title: '숨겨진 전설의 발견', desc: '히든 전설 아이템 1개 이상 획득하기', target: 1, getVal: s => (s.unlockedHiddenItems || []).length, rewardJelly: 900, rewardStars: 45, rewardHearts: 40 },
  { id: 'ach_cats_4', tier: 'silver', title: '북적북적 셰어하우스', desc: '고양이 4마리 가족 되기', target: 4, getVal: s => s.ownedCats.length, rewardJelly: 550, rewardStars: 26, rewardHearts: 30 },
  { id: 'ach_cats_8', tier: 'gold', title: '완벽한 냥이네 가족', desc: '모든 고양이(8마리) 만나기', target: 8, getVal: s => s.ownedCats.length, rewardJelly: 2600, rewardStars: 85, rewardHearts: 100 },
  { id: 'ach_recipes_all', tier: 'gold', title: '마법 레시피 백과사전', desc: '모든 요리 레시피(16종) 발견하기', target: 16, getVal: s => (s.discoveredRecipes || []).length, rewardJelly: 1500, rewardStars: 65, rewardHearts: 60 },
  { id: 'ach_streak_3', tier: 'silver', title: '꾸준한 힐링 루틴', desc: '일일 퀘스트 올클리어 3회 달성', target: 3, getVal: s => s.stats.dailyAllClearCount || 0, rewardJelly: 700, rewardStars: 40, rewardHearts: 40 }
].map(a => ({ ...a, check: s => a.getVal(s) >= a.target }));

// 오늘의 손님 (매일 KST 자정 바뀌는 특별한 냥이 손님 부탁!) — v113: 별 공급 축소(★4~7 · 🐾80~140)
export const DAILY_GUESTS = [
  { catId: 'mochi', item: 'soup_3', itemName: '송이 버섯', msg: '오늘은 모찌가 따끈한 버섯 스프 재료를 찾고 있어요! 🍄', rewardStars: 4, rewardJelly: 90 },
  { catId: 'oreo', item: 'bakery_3', itemName: '딸기 머핀', msg: '오레오가 달콤한 딸기 머핀을 먹고 싶대요! 🧁', rewardStars: 5, rewardJelly: 100 },
  { catId: 'kong', item: 'tea_3', itemName: '꿀 레몬에이드', msg: '콩이가 상큼한 꿀 레몬에이드 한 잔을 기다려요! 🍋', rewardStars: 5, rewardJelly: 100 },
  { catId: 'cloud', item: 'tea_2', itemName: '캐모마일 티', msg: '구름이가 독서하며 마실 따뜻한 꽃차를 찾고 있어요! 🫖', rewardStars: 4, rewardJelly: 80 },
  { catId: 'latte', item: 'bakery_2', itemName: '버터 크루아상', msg: '라떼가 갓 구운 버터 크루아상 냄새를 맡았대요! 🥐', rewardStars: 4, rewardJelly: 80 },
  { catId: 'snow', item: 'soup_4', itemName: '달콤 단호박', msg: '눈송이가 포슬포슬한 꿀단호박을 구해달래요! 🎃', rewardStars: 6, rewardJelly: 120 },
  { catId: 'bori', item: 'tea_4', itemName: '딸기 밀크티', msg: '보리가 테라스에서 마실 딸기 밀크티를 찾고 있어요! 🧋', rewardStars: 6, rewardJelly: 130 },
  { catId: 'peach', item: 'bakery_4', itemName: '생크림 케이크', msg: '막내 복숭아가 달콤한 생크림 케이크를 먹고 싶대요! 🍰', rewardStars: 7, rewardJelly: 140 }
];

export function getTodayGuest(dateKey) {
  let sum = 0;
  for (let i = 0; i < dateKey.length; i++) sum += dateKey.charCodeAt(i) * (i + 1);
  return DAILY_GUESTS[sum % DAILY_GUESTS.length];
}

// 스페셜 이스터에그 쿠폰
export const FAMILY_COUPONS = [
  { id: 'coupon_free_1h', title: '여유로운 휴식 티켓', icon: '🎟️', desc: '잠시 모든 걸 내려놓고 푹 쉬어가는 시간! 고양이들이 갸르릉 소리로 응원하고 있어요.', triggerLabel: '오락실 누적 3판 플레이' },
  { id: 'coupon_dish_bed', title: '포근한 밤하늘 티켓', icon: '🌙', desc: '오늘 하루도 정말 수고 많았어요. 달콤하고 편안한 저녁 시간을 보내세요!', triggerLabel: '오락실 누적 7판 플레이' },
  { id: 'coupon_coffee_chicken', title: '달콤한 간식 타임 티켓', icon: '☕', desc: '열심히 플레이한 주인님을 위한 작은 응원! 좋아하는 커피나 맛있는 간식으로 당 충전하세요.', triggerLabel: '오락실 누적 15판 플레이' },
  { id: 'coupon_secret_cat', title: '비밀의 반짝이 티켓', icon: '💝', desc: '하우스에 숨겨진 반짝이를 찾았어요! 언제나 행운이 가득한 하루가 되길 바랄게요.', triggerLabel: '하우스 비밀 반짝이 터치' }
];

// v113: getDailyHiddenProgress 는 통합 「오늘의 할 일」 기준으로 dailyBoard.js 로 이동했다.

export function getChefRank(state) {
  const score =
    (state.ownedCats?.length || 1) * 18 +
    ((state.unlockedFloors?.length || 1) - 1) * 35 +
    (state.stats?.ordersCompleted || 0) * 3 +
    ((state.stats?.arcadePlays || 0) + (state.stats?.hiddenClearedCount || 0) + (state.stats?.diffClearedCount || 0)) * 4 +
    (state.discoveredRecipes?.length || 0) * 4 +
    (state.ownedFurniture?.length || 0) * 3;

  const ranks = [
    { lv: 1, min: 0, title: '초보 냥집사' },
    { lv: 2, min: 45, title: '수습 스프셰프' },
    { lv: 3, min: 110, title: '다정한 파티시에' },
    { lv: 4, min: 200, title: '마법 레시피 연구가' },
    { lv: 5, min: 320, title: '셰어하우스 매니저' },
    { lv: 6, min: 480, title: '별빛 가마솥 장인' },
    { lv: 7, min: 680, title: '전설의 힐링 마스터' }
  ];
  let cur = ranks[0];
  for (const r of ranks) {
    if (score >= r.min) cur = r;
  }
  return cur;
}

// Phase 4: 보유 고양이 친밀도 레벨업(Lv.1 초과분)당 최대 에너지 +2 영구 보너스
export function getCatAffinityEnergyBonus(state) {
  const owned = Array.isArray(state?.ownedCats) ? state.ownedCats : [];
  let totalLevelUps = 0;
  for (const catId of owned) {
    const { lv } = getCatLevelInfo(state?.catExp?.[catId] || 0);
    totalLevelUps += Math.max(0, lv - 1);
  }
  return totalLevelUps * 2;
}

export function getMaxEnergy(state) {
  const base = (state?.ownedCats || []).includes('peach') ? 70 : 50;
  // v110: 마법의 가마솥 강화 레벨당 최대 에너지 +2 (Lv.10 +18)
  return base + getCatAffinityEnergyBonus(state) + getFacilityMaxEnergyBonus(state);
}

export function getExpForLevel(lv) {
  return Math.floor(45 * Math.pow(1.48, lv - 1));
}

export function getCatLevelInfo(exp = 0) {
  let lv = 1;
  let remaining = exp;
  while (lv < 10) {
    const needed = getExpForLevel(lv);
    if (remaining >= needed) {
      remaining -= needed;
      lv++;
    } else {
      return { lv, current: remaining, needed, pct: Math.min(100, Math.round((remaining / needed) * 100)) };
    }
  }
  return { lv: 10, current: 1, needed: 1, pct: 100 };
}

// 고양이 표시 이름 (사용자가 변경한 이름 우선!)
export function getCatDisplayName(catOrId, state) {
  const id = typeof catOrId === 'string' ? catOrId : catOrId?.id;
  if (!id) return '냥이';
  const custom = state?.catNames?.[id];
  if (custom && custom.trim()) return custom.trim();
  const cat = typeof catOrId === 'string' ? CATS.find(c => c.id === id) : catOrId;
  return cat ? cat.name : '냥이';
}

// 코스튬 보유 수량 & 착용 중인 고양이 목록 (1개 보유 = 1마리만 착용!)
export function getCostumeInventoryInfo(costumeId, state) {
  if (!costumeId || costumeId === 'none') {
    return { owned: 99, wornBy: [], free: 99 };
  }
  const counts = state?.costumeCounts || {};
  const owned = typeof counts[costumeId] === 'number'
    ? counts[costumeId]
    : ((state?.ownedCostumes || []).includes(costumeId) ? 1 : 0);
  const wornBy = Object.entries(state?.catCostumes || {})
    .filter(([cid, coId]) => coId === costumeId && (state?.ownedCats || []).includes(cid))
    .map(([cid]) => cid);
  return {
    owned,
    wornBy,
    free: Math.max(0, owned - wornBy.length)
  };
}

// POU 스타일 고양이 컨디션 (포만감 · 기분 -> 최상 컨디션 시 수익 ×1.4 보너스!)
export function getCatCareStatus(catId, state) {
  const now = Date.now();
  const care = state?.catCare?.[catId] || {};
  const lastFed = care.lastFedAt || (now - 1000 * 60 * 45);
  const lastPet = care.lastPetAt || (now - 1000 * 60 * 30);

  // 포만감: 7시간에 걸쳐 100 -> 15, 기분: 5시간에 걸쳐 100 -> 20
  const fullness = Math.max(15, Math.min(100, Math.round(100 - ((now - lastFed) / (1000 * 3600 * 7)) * 85)));
  const mood = Math.max(20, Math.min(100, Math.round(100 - ((now - lastPet) / (1000 * 3600 * 5)) * 80)));
  const avg = Math.round((fullness + mood) / 2);

  if (avg >= 72) return { fullness, mood, avg, mult: 1.4, tag: '✨ 최상', cls: 'great' };
  if (avg >= 38) return { fullness, mood, avg, mult: 1.0, tag: '😊 보통', cls: 'normal' };
  return { fullness, mood, avg, mult: 0.75, tag: '🍽️ 출출', cls: 'hungry' };
}

export function getOrderComboMult(combo = 0) {
  const c = Math.max(0, Math.min(4, combo));
  return Number((1 + c * 0.1).toFixed(2)); // 최대 +40%!
}

// v113: 친밀도 레벨 배율 14%/Lv → 5%/Lv (Lv.10 ×1.45) — 곱연산 폭주 완화
export const CAT_LEVEL_CPS_PCT_PER_LEVEL = 0.05;

export function getCatEffectiveRate(cat, state) {
  const { lv } = getCatLevelInfo(state.catExp?.[cat.id] || 0);
  const costumeId = state.catCostumes?.[cat.id] || 'none';
  const costume = COSTUMES.find(c => c.id === costumeId);
  const costumeMult = 1 + ((costume?.bonusPct || 0) / 100);
  const careMult = getCatCareStatus(cat.id, state).mult;
  return Number((cat.jellyPerSec * (1 + (lv - 1) * CAT_LEVEL_CPS_PCT_PER_LEVEL) * costumeMult * careMult).toFixed(1));
}

export function getEquippedForFloor(state, floorId = 'kitchen') {
  return state?.equippedByFloor?.[floorId] || state?.equipped || {};
}

// v74: 각 층(1·2·3층)에 배치(장착)된 가구만 100% CPS, 보유 중이지만 미배치된 가구는 20% CPS만 합산
export const UNPLACED_FURNITURE_CPS_RATIO = 0.2;
export const FURNITURE_CPS_BASE_MULT = 0.65;

// v113: 해금된 층(unlockedFloors)에 배치된 가구만 수익에 포함한다.
// (잠긴 2·3·4층 기본 배치 wall_vanilla·wall_mint 가 시작부터 합산돼 CPS 6.22/s 로 새던 누수 수정 → 시작 0.5/s)
export function getPlacedFurnitureIds(state) {
  const unlocked = Array.isArray(state?.unlockedFloors) && state.unlockedFloors.length ? state.unlockedFloors : ['kitchen'];
  const byFloor = state?.equippedByFloor || { kitchen: state?.equipped || {} };
  const placed = new Set();
  for (const floorId of unlocked) {
    const floorEq = byFloor[floorId];
    if (!floorEq) continue;
    for (const furnId of Object.values(floorEq)) {
      if (furnId) placed.add(furnId);
    }
  }
  return placed;
}

// 모든 층(잠긴 층 포함)에 배치된 가구 ID — 잠긴 층의 기본 배치는 '보관 중'으로도 세지 않는다
export function getAllEquippedFurnitureIds(state) {
  const byFloor = state?.equippedByFloor || { kitchen: state?.equipped || {} };
  const all = new Set();
  for (const floorEq of Object.values(byFloor)) {
    for (const furnId of Object.values(floorEq || {})) {
      if (furnId) all.add(furnId);
    }
  }
  return all;
}

export function getIncomePerSec(state) {
  let total = 0;
  for (const catId of state.ownedCats) {
    const cat = CATS.find(c => c.id === catId);
    if (cat) total += getCatEffectiveRate(cat, state);
  }
  const placedIds = getPlacedFurnitureIds(state);
  // 1) 해금된 층에 배치(장착)된 가구: 100% CPS
  for (const furnId of placedIds) {
    const f = FURNITURE.find(item => item.id === furnId);
    if (f) total += f.jellyPerSec * FURNITURE_CPS_BASE_MULT;
  }
  // 2) 보유 중이지만 어느 층에도 배치하지 않은 가구: 20% CPS (v74 인플레이션 브레이크)
  //    잠긴 층에 기본 배치된 가구는 보관 중으로도 세지 않는다 (v113)
  const equippedAnywhere = getAllEquippedFurnitureIds(state);
  const ownedFurn = Array.isArray(state.ownedFurniture) ? state.ownedFurniture : [];
  for (const furnId of new Set(ownedFurn)) {
    if (placedIds.has(furnId) || equippedAnywhere.has(furnId)) continue;
    const f = FURNITURE.find(item => item.id === furnId);
    if (f) total += f.jellyPerSec * FURNITURE_CPS_BASE_MULT * UNPLACED_FURNITURE_CPS_RATIO;
  }
  const extraFloors = Math.max(0, (state.unlockedFloors?.length || 1) - 1);
  total += extraFloors * 2.0;
  // v84: 맵 확장 존 시설·꾸미기 수익 (존 미해금 구세이브에서는 0)
  total += getZoneIncomePerSec(state);
  // v99: 존 전용 활동 버프(황금 젤리 물약 ×2 · 응원 버프 · 기분 버프)를 실제 CPS에 반영
  const dlcMult = getZoneDlcIncomeMultiplier(state);
  if (dlcMult !== 1) total *= dlcMult;
  // v109: 고양이 하트 호감도 레벨 보너스(Lv.2부터 레벨당 +0.5%) — Lv.1만 있으면 정확히 ×1
  const affectionMult = getAffectionCpsMultiplier(state);
  if (affectionMult !== 1) total *= affectionMult;
  // v109: 오늘의 날씨 보너스(맑음·흐림·밤 +10%) — 실시간 날씨가 없으면 정확히 ×1
  const weatherMult = getWeatherIncomeMultiplier();
  if (weatherMult !== 1) total *= weatherMult;
  // v110: 마법 시설 강화 보너스(시설별 합연산 %를 하나의 배율로) — 기존 곱연산 체인에 합류, Lv.1만 있으면 정확히 ×1
  const facilityMult = getFacilityCpsMultiplier(state);
  if (facilityMult !== 1) total *= facilityMult;
  return Number(total.toFixed(1));
}

// v74 이중 재화(젤리 + 별): 아이템의 실제 소모량
export function getItemPrice(item) {
  if (!item) return { jelly: 0, stars: 0 };
  const jellyCost = Number.isFinite(item.jellyCost)
    ? item.jellyCost
    : (item.costType === 'jelly' ? (item.cost || 0) : 0);
  const starCost = Number.isFinite(item.starCost)
    ? item.starCost
    : (item.costType === 'stars' ? (item.cost || 0) : 0);
  return { jelly: Math.max(0, jellyCost), stars: Math.max(0, starCost) };
}

export function canAffordItem(item, state) {
  const price = getItemPrice(item);
  return (state?.jelly || 0) >= price.jelly && (state?.stars || 0) >= price.stars;
}

// '🐾 1.2M + ★ 350' / '🐾 800' / '★ 120' / '무료'
// v127: 가격 표기도 커스텀 아이콘(발바닥 젤리·소망 별)으로 통일
export function formatPriceLabel(item) {
  const price = getItemPrice(item);
  const parts = [];
  if (price.jelly > 0) parts.push(`${nicon('paw')} ${formatNum(price.jelly)}`);
  if (price.stars > 0) parts.push(`${nicon('star')} ${formatNum(price.stars)}`);
  return parts.length ? parts.join(' + ') : '무료';
}

export function rarityBadgeHtml(rarity) {
  const key = RARITY_INFO[rarity] ? rarity : 'common';
  return `<span class="rarity-badge rarity-${key}">${getRarityLabel(key)}</span>`;
}

export function formatNum(n) {
  const safe = Number.isFinite(n) ? n : 0;
  const num = Math.floor(safe);
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 10000) return (num / 1000).toFixed(1) + 'K';
  return num.toLocaleString('ko-KR');
}
