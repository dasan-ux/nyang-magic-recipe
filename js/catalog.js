// 냥이네 마법의 레시피 - 고양이 코스튬 262종 & 하우스 가구 246종 대규모 카탈로그 + 전설 히든 아이템
// v74 재화 희소성 패치: 4등급(Rarity Tier) · 지수 가격 커브 · 별·젤리 동시 소모(jellyCost / starCost)
//   - 등급 컷(카테고리 내 순서): 가구 1~12 일반 / 13~24 레어 / 25~33 에픽 / 34~40 전설(40종×6=240종)
//                              의상 1~8 일반 / 9~18 레어 / 19~26 에픽 / 27~32 전설(32종×8=256종)
//   - 히든 6+6종은 rarity 'hidden' 유지(기존처럼 무료 해금 보상, 가격 0)
//   - v74 가격 합계: 방 가구 49,606,500 젤리 + 10,050 별 (최고 1,500,000 젤리 + 500 별)
//                    의상     18,791,560 젤리 + 53,957 별 (최고 450,000 젤리 + 1,200 별)
//   - v73 이전: 방 가구 3,521,410 젤리(최고 48,500) · 젤리 의상 304,220 젤리(최고 6,600) · 별 의상 17,326 별(최고 480)

export const COSTUME_CATEGORIES = [
  { id: 'all', label: '전체', icon: '✨' },
  { id: 'ribbon', label: '리본·핀', icon: '🎀' },
  { id: 'hat', label: '모자', icon: '👒' },
  { id: 'magic', label: '마법', icon: '🧙' },
  { id: 'crown', label: '왕관', icon: '👑' },
  { id: 'flower', label: '화관', icon: '🌸' },
  { id: 'glasses', label: '안경', icon: '👓' },
  { id: 'neck', label: '목도리', icon: '🧣' },
  { id: 'aura', label: '오라', icon: '🌟' },
  { id: 'hidden', label: '히든', icon: '💎' }
];

// [id, category, shape, name, icon, primary, secondary, accent, costType, cost(원본 기준), bonusPct, desc]
//   v74: costType(jelly/stars) 방향만 쓰고, 실제 가격은 등급·순서 기반 지수 커브로 priceCostume()에서 jellyCost/starCost를 산출한다.
const RAW_COSTUMES = [
  // 1. 리본 · 머리핀 (32종)
  ['ribbon', 'ribbon', 'bow', '핑크 리본', '🎀', '#FFC2D1', '#FF8DA5', '#FFE6EE', 'jelly', 320, 5, '귀 옆에 살포시 얹는 파스텔 리본'],
  ['rib_lavender', 'ribbon', 'bow', '라벤더 리본', '🎀', '#DFCCF8', '#A882E0', '#F5EEFF', 'jelly', 420, 6, '은은한 보랏빛 새틴 리본'],
  ['rib_mint', 'ribbon', 'bow_dot', '민트 도트 리본', '🎀', '#B8EDD0', '#6AC496', '#FFFFFF', 'jelly', 540, 7, '상큼한 물방울 무늬 민트 리본'],
  ['rib_velvet', 'ribbon', 'bow', '버건디 벨벳 리본', '🎀', '#D65A76', '#942843', '#FFD6E0', 'stars', 28, 9, '고급스러운 와인빛 벨벳 리본'],
  ['rib_gold', 'ribbon', 'bow', '샴페인 골드 리본', '🎀', '#FCE39C', '#D9A43B', '#FFF9E0', 'stars', 34, 10, '반짝이는 파티용 골드 리본'],
  ['rib_sky', 'ribbon', 'bow_dot', '하늘 구름 리본', '🎀', '#BCE0FF', '#6DAEEB', '#FFFFFF', 'jelly', 680, 8, '맑은 하늘색 도트 리본'],
  ['rib_cherry', 'ribbon', 'pin_cherry', '체리 머리핀', '🍒', '#FF6B81', '#5EB870', '#FFE3E8', 'jelly', 760, 8, '앙증맞은 빨간 체리 한 쌍 핀'],
  ['rib_star', 'ribbon', 'pin_star', '별빛 머리핀', '⭐', '#FFE57F', '#F0A82E', '#FFFBE0', 'jelly', 880, 9, '반짝반짝 작은 황금 별핀'],
  ['rib_berry', 'ribbon', 'pin_berry', '딸기 머리핀', '🍓', '#FF7C98', '#68B874', '#FFE5EC', 'jelly', 1050, 10, '달콤한 딸기 모양 똑딱핀'],
  ['rib_heart', 'ribbon', 'pin_heart', '하트 뿅뿅 핀', '💗', '#FF9EB5', '#E85D82', '#FFF0F4', 'stars', 42, 11, '사랑이 넘치는 분홍 하트 핀'],
  ['rib_butterfly', 'ribbon', 'pin_butterfly', '나비 보석 핀', '🦋', '#B5D8FF', '#7A9BE8', '#FFF3B0', 'stars', 52, 13, '살포시 앉은 파스텔 나비 핀'],
  ['rib_pearl', 'ribbon', 'bow_pearl', '진주 레이스 리본', '🤍', '#FFF8F0', '#E8D5C4', '#FFFDF9', 'stars', 64, 15, '진주가 박힌 우아한 레이스 리본'],

  ['rib_plaid_red', 'ribbon', 'bow_plaid', '레드 체크 리본', '🎀', '#E87888', '#B8485C', '#FFF0D8', 'jelly', 1150, 16, '포근한 겨울 체크무늬 빨간 리본'],
  ['rib_daisy', 'ribbon', 'pin_daisy', '데이지 꽃핀', '🌼', '#FFFDF4', '#FFD65C', '#7FBF76', 'stars', 72, 16, '하얀 꽃잎에 노란 마음이 든 데이지 핀'],
  ['rib_clover', 'ribbon', 'pin_clover', '네잎클로버 핀', '🍀', '#9AE39C', '#4E9E56', '#FFF6A6', 'jelly', 1300, 17, '행운을 담은 초록 네잎클로버 똑딱핀'],
  ['rib_moon', 'ribbon', 'pin_moon', '초승달 머리핀', '🌙', '#FFF0A6', '#E3AE34', '#FFFDF0', 'stars', 78, 17, '달빛처럼 은은하게 빛나는 초승달 핀'],
  ['rib_gem', 'ribbon', 'pin_gem', '큐빅 보석 핀', '💎', '#D8F1FF', '#8FC6F0', '#FFFFFF', 'jelly', 1450, 17, '반짝반짝 빛나는 미니 큐빅 보석 핀'],
  ['rib_lace_sky', 'ribbon', 'bow_lace', '하늘 레이스 리본', '🎀', '#D6ECFF', '#7AB4E8', '#FFFFFF', 'stars', 84, 18, '구름처럼 폭신한 하늘빛 레이스 리본'],
  ['rib_berry_dot', 'ribbon', 'bow_dot', '딸기 솜사탕 리본', '🍓', '#FF9DB0', '#F06280', '#FFF1D8', 'jelly', 1620, 18, '분홍 도트가 귀여운 딸기 우유빛 리본'],
  ['rib_sunflower', 'ribbon', 'pin_sunflower', '해바라기 머리핀', '🌻', '#FFE066', '#F0A82E', '#6FB46A', 'stars', 90, 18, '햇살 가득한 노란 해바라기 꽃핀'],
  ['rib_peach', 'ribbon', 'bow', '복숭아 블러시 리본', '🍑', '#FFD0B8', '#F0957A', '#FFF3E8', 'jelly', 1800, 19, '말랑한 복숭아빛 블러셔 리본'],
  ['rib_leaf', 'ribbon', 'pin_leaf', '민트 잎사귀 핀', '🌿', '#B8EDD0', '#6AC496', '#FFF7D6', 'stars', 96, 19, '산뜻한 허브 향이 나는 잎사귀 핀'],
  ['rib_shooting', 'ribbon', 'pin_star', '별똥별 머리핀', '🌠', '#FFF2A1', '#F0A82E', '#B8D8FF', 'jelly', 2000, 20, '꼬리를 살랑거리는 별똥별 핀'],
  ['rib_bee', 'ribbon', 'pin_bee', '꿀벌 친구 핀', '🐝', '#FFE066', '#C8962E', '#FFFFFF', 'stars', 104, 20, '윙윙! 귀여운 꿀벌 보석 핀'],
  ['rib_latte', 'ribbon', 'bow_tea', '밀크티 리본', '☕', '#E8C8A8', '#B88A5A', '#FFF8EC', 'jelly', 2200, 20, '크림 한 스푼 얹은 밀크티 리본'],
  ['rib_candy', 'ribbon', 'pin_candy', '단추 사탕 핀', '🍬', '#FFB8D2', '#FF7CA8', '#B8ECFF', 'stars', 112, 21, '알록달록 단추 사탕 머리핀'],
  ['rib_fluff', 'ribbon', 'bow_fluff', '구름 폼폼 리본', '☁️', '#F2F8FF', '#C4E0FF', '#FFE699', 'jelly', 2450, 21, '폭신한 폼폼이 달린 구름 리본'],
  ['rib_mini_crown', 'ribbon', 'pin_mini_crown', '미니 왕관 핀', '👑', '#FFF2A1', '#E5AA2C', '#FF8FA8', 'stars', 122, 22, '작은 공주의 똑딱 왕관 핀'],
  ['rib_hydrangea', 'ribbon', 'pin_hydrangea', '수국 꽃송이 핀', '💠', '#C4E0FF', '#B8B8F0', '#70B886', 'jelly', 2700, 22, '하늘빛 수국이 포근히 피어난 꽃핀'],
  ['rib_rose', 'ribbon', 'pin_rose', '장미 리본 핀', '🌹', '#FF8CA0', '#D9506A', '#5CA066', 'stars', 132, 23, '한 송이 장미가 올라간 우아한 핀'],
  ['rib_royal', 'ribbon', 'bow_royal', '로열 골드 리본', '✨', '#FFE9A8', '#D9A43B', '#FFF0F4', 'jelly', 2950, 23, '황금 자수가 놓인 왕실 리본'],
  ['rib_aurora', 'ribbon', 'bow_pearl', '오로라 진주 리본', '🫧', '#D8F5FF', '#C0A8F8', '#FFB8DC', 'stars', 146, 24, '오로라빛이 흐르는 전설의 진주 리본'],

  // 2. 모자 · 베레모 (32종)
  ['chef', 'hat', 'chef', '꼬마 셰프 모자', '👨‍🍳', '#FFFFFF', '#F5EAD9', '#FF8FA3', 'stars', 40, 8, '마법 스프를 끓이는 하얀 셰프 모자'],
  ['strawhat', 'hat', 'straw', '햇살 밀짚모자', '👒', '#FDF0BE', '#E3B96A', '#FF8FA3', 'jelly', 850, 10, '꽃 장식이 달린 포근한 밀짚모자'],
  ['hat_beret_pink', 'hat', 'beret', '딸기 베레모', '🍓', '#FFAEC2', '#DF7591', '#FFF0F4', 'jelly', 620, 8, '화실 화가 느낌의 파스텔 베레모'],
  ['hat_beret_cocoa', 'hat', 'beret', '코코아 베레모', '🍫', '#C89B7B', '#8E6245', '#FFE8D2', 'jelly', 740, 9, '따뜻한 밀크초코 감성 베레모'],
  ['hat_beret_mint', 'hat', 'beret', '민트 체크 베레모', '🌿', '#A8E2C2', '#5FA681', '#FFF7D6', 'jelly', 920, 10, '산뜻한 봄바람 민트 베레모'],
  ['hat_beanie', 'hat', 'beanie', '폼폼 니트 비니', '🧶', '#FFBCA8', '#E07B62', '#FFF6E8', 'jelly', 1100, 11, '방울이 달린 포근한 뜨개 모자'],
  ['hat_sailor', 'hat', 'sailor', '마린 세일러 모자', '⚓', '#FFFFFF', '#5B84C4', '#FFD25A', 'stars', 46, 12, '시원한 바다 향기 세일러 캡'],
  ['hat_detective', 'hat', 'detective', '명탐정 체크 모자', '🕵️', '#D8BC98', '#8C6C4A', '#6B4F3E', 'jelly', 1350, 12, '숨은그림 찾기 전문 탐정 모자'],
  ['hat_acorn', 'hat', 'acorn', '숲속 도토리 모자', '🌰', '#C68B59', '#8A5630', '#7FC47F', 'jelly', 1500, 13, '다람쥐도 탐내는 귀여운 도토리 모자'],
  ['hat_bear', 'hat', 'animal_bear', '곰돌이 귀 모자', '🐻', '#E2B488', '#B88456', '#FFE5CC', 'stars', 58, 14, '동글동글 곰돌이 귀가 달린 모자'],
  ['hat_bunny', 'hat', 'animal_bunny', '토끼 귀 모자', '🐰', '#FFF5F8', '#FFD0DE', '#FF9EB5', 'stars', 68, 15, '쫑긋 토끼 귀가 흔들리는 모자'],
  ['hat_cloud', 'hat', 'chef', '솜사탕 구름 모자', '☁️', '#EEF7FF', '#CBE4FF', '#FFE699', 'stars', 82, 17, '몽글몽글 구름을 얹은 듯한 모자'],

  ['hat_mushroom', 'hat', 'mushroom', '빨간 버섯 모자', '🍄', '#FF8C88', '#E04858', '#FFF2D8', 'jelly', 1650, 18, '하얀 물방울 무늬가 귀여운 숲속 버섯 모자'],
  ['hat_fox', 'hat', 'animal_fox', '여우 귀 모자', '🦊', '#F5A86A', '#D9703A', '#FFF2E0', 'stars', 90, 18, '쫑긋 여우 귀가 달린 포근한 모자'],
  ['hat_cat', 'hat', 'animal_cat', '냥이 귀 모자', '🐱', '#FFE0C0', '#E0A060', '#FF9EB5', 'jelly', 1780, 18, '꼬마 고양이 귀가 달린 앙증 모자'],
  ['hat_panda', 'hat', 'animal_panda', '판다 귀 모자', '🐼', '#FFFFFF', '#3E3A3A', '#B8E0C8', 'stars', 96, 19, '동글 판다 귀가 올라간 대나무 모자'],
  ['hat_frog', 'hat', 'animal_frog', '개구리 눈 모자', '🐸', '#A8E090', '#5EA84E', '#FFFFFF', 'jelly', 1920, 19, '데굴데굴 개구리 눈이 달린 모자'],
  ['hat_deer', 'hat', 'animal_deer', '아기 사슴 뿔 모자', '🦌', '#E8B888', '#B07848', '#FFE6B8', 'stars', 102, 20, '살랑살랑 작은 사슴 뿔 모자'],
  ['hat_penguin', 'hat', 'animal_penguin', '펭귄 후드 모자', '🐧', '#4A5A78', '#2E3A56', '#FFD25A', 'jelly', 2050, 20, '뒤뚱뒤뚱 귀여운 펭귄 후드'],
  ['hat_picnic', 'hat', 'straw', '피크닉 밀짚모자', '🧺', '#FDF0BE', '#E3B96A', '#FF9EB5', 'stars', 108, 20, '체크 리본을 두른 피크닉 밀짚모자'],
  ['hat_sakura', 'hat', 'cap', '벚꽃 캡 모자', '🌸', '#FFE0EC', '#F49AB8', '#FFF3A6', 'jelly', 2200, 21, '분홍 벚꽃이 수놓인 봄 캡 모자'],
  ['hat_party', 'hat', 'cone', '생일 파티 고깔', '🎉', '#FFB8D0', '#FFE066', '#8CD8FF', 'stars', 114, 21, '알록달록 폼폼이 달린 파티 고깔'],
  ['hat_grad', 'hat', 'grad', '아기 졸업 학사모', '🎓', '#3E3A48', '#2A2832', '#FFE066', 'jelly', 2350, 21, '꼬마 졸업생의 앙증맞은 학사모'],
  ['hat_knight', 'hat', 'helmet', '동화 기사 투구', '🛡️', '#D8E0EC', '#9AA8BC', '#FFE07A', 'stars', 120, 22, '용감한 꼬마 기사의 은빛 투구'],
  ['hat_santa', 'hat', 'santa', '꼬마 산타 모자', '🎅', '#E85868', '#B83A4C', '#FFFFFF', 'jelly', 2500, 22, '폭신한 흰 테두리의 산타 모자'],
  ['hat_bamboo', 'hat', 'bamboo', '대나무 삿갓', '🎋', '#E8D8A8', '#B89A5A', '#7FBF76', 'stars', 126, 22, '바람 솔솔 대나무 삿갓 모자'],
  ['hat_aviator', 'hat', 'aviator', '하늘 비행사 모자', '✈️', '#C8A888', '#8E6A4A', '#8CD8FF', 'jelly', 2650, 23, '고글을 올린 멋쟁이 비행사 모자'],
  ['hat_hood', 'hat', 'hood', '빨간 두건 모자', '🧣', '#E86878', '#B83C4E', '#FFF0D8', 'stars', 132, 23, '할머니께 드릴 과자 바구니 두건'],
  ['hat_tulip', 'hat', 'flower_pot', '튤립 꽃모자', '🌷', '#FFB8C8', '#E87A98', '#7FBF76', 'jelly', 2800, 24, '봄 정원에서 톡 피어난 튤립 모자'],
  ['hat_melon', 'hat', 'fruit', '수박 모자', '🍉', '#7FC47F', '#E85868', '#2E5A3A', 'stars', 140, 24, '시원한 여름 수박 조각 모자'],
  ['hat_whale', 'hat', 'whale', '고래 분수 모자', '🐳', '#8CC8F0', '#4E88C0', '#FFFFFF', 'jelly', 3050, 25, '머리 위로 물줄기 뿜는 고래 모자'],
  ['hat_feather', 'hat', 'feather', '로열 깃털 모자', '🪶', '#FFF2E0', '#E0C8A0', '#FFD25A', 'stars', 152, 25, '우아한 깃털이 꽂힌 왕실 모자'],

  // 3. 마법 · 판타지 (32종)
  ['wizard', 'magic', 'wizard', '별빛 마법사 모자', '🧙', '#B09BE8', '#69549C', '#FFE066', 'stars', 120, 18, '반짝이는 별이 수놓인 꼬깔 마법 모자'],
  ['mag_sakura', 'magic', 'wizard', '벚꽃 마녀 모자', '🌸', '#FFC4D8', '#D97598', '#FFF2A6', 'stars', 74, 15, '분홍 꽃잎이 반짝이는 봄 마녀모'],
  ['mag_emerald', 'magic', 'wizard', '숲의 현자 모자', '🍀', '#8FD9A8', '#448B5C', '#FFE48A', 'jelly', 1750, 14, '자연의 마력이 깃든 초록 마법모'],
  ['mag_midnight', 'magic', 'wizard', '밤하늘 천문 모자', '🌙', '#5C6BA8', '#333F73', '#FFF099', 'stars', 96, 17, '초승달이 빛나는 밤하늘 마법모'],
  ['mag_angel', 'magic', 'halo', '천사 황금 링', '😇', '#FFF2A1', '#F0B83A', '#FFFFFF', 'stars', 66, 15, '머리 위로 둥실 떠있는 천사 링'],
  ['mag_devil', 'magic', 'horns', '꼬마 장난꾸러기 뿔', '😈', '#9E78C8', '#61418A', '#FFB5C8', 'jelly', 1600, 13, '귀여운 미니 보라색 악마 뿔'],
  ['mag_unicorn', 'magic', 'unicorn', '유니콘 파스텔 뿔', '🦄', '#FFD6F0', '#9BE0FF', '#FFF0A6', 'stars', 88, 17, '꿈빛 그라데이션 유니콘 뿔'],
  ['mag_leaf', 'magic', 'sprout', '요정 새싹 안테나', '🌱', '#9AE39C', '#4E9E56', '#E5FFD8', 'jelly', 480, 7, '머리 위에 톡 돋아난 싱그러운 새싹'],
  ['mag_clover', 'magic', 'sprout', '행운 네잎클로버', '🍀', '#7ED687', '#3E8F4B', '#FFF59E', 'jelly', 980, 10, '행운을 불러오는 네잎클로버 싹'],
  ['mag_moon', 'magic', 'crescent', '달빛 초승달 장식', '🌙', '#FFF0A6', '#E3AE34', '#FFFDF0', 'stars', 78, 16, '은은하게 빛나는 황금 초승달'],
  ['mag_crystal', 'magic', 'crystal', '수정구 마법 띠', '🔮', '#D5B8FF', '#8F6AD4', '#FFFFFF', 'stars', 108, 19, '보랏빛 수정 보석이 박힌 서클릿'],
  ['mag_rainbow', 'magic', 'rainbow', '무지개 아치 장식', '🌈', '#FF9EB5', '#FFE58A', '#8DD8FF', 'stars', 135, 21, '머리 위로 뜨는 파스텔 무지개'],

  ['mag_galaxy', 'magic', 'galaxy_band', '은하수 별자리 띠', '🌌', '#5C68B8', '#2E3878', '#FFE97F', 'stars', 145, 22, '은하수가 흐르는 듯한 별자리 서클릿'],
  ['mag_sun', 'magic', 'sun_halo', '햇살 태양 고리', '☀️', '#FFE88A', '#F5A83A', '#FFF6CC', 'jelly', 1900, 22, '머리 위로 둥실 뜬 따듯한 태양 고리'],
  ['mag_thunder', 'magic', 'thunder', '천둥 번개 뿔', '⚡', '#FFE066', '#F0B02E', '#B8D8FF', 'stars', 152, 23, '찌릿찌릿 번개가 번쩍이는 뿔 장식'],
  ['mag_dragon', 'magic', 'horns', '아기 용 뿔 장식', '🐉', '#9AD8B8', '#4E9E78', '#FFE07A', 'jelly', 2050, 23, '동글동글 귀여운 아기 용 뿔'],
  ['mag_phoenix', 'magic', 'feather', '불사조 깃털 장식', '🔥', '#FFA86A', '#E05A3A', '#FFE58A', 'stars', 160, 24, '불꽃처럼 타오르는 불사조 깃털'],
  ['mag_cloud', 'magic', 'halo', '둥실 구름 링', '☁️', '#EEF7FF', '#CBE4FF', '#FFE699', 'jelly', 2200, 24, '머리 위에 몽글 떠 있는 구름 링'],
  ['mag_ocean', 'magic', 'crystal', '바다 물결 서클릿', '🌊', '#8CD4F0', '#3E88C0', '#FFFFFF', 'stars', 168, 24, '찰랑이는 푸른 물결이 감싸는 서클릿'],
  ['mag_snow', 'magic', 'crystal', '눈꽃 결정 후광', '❄️', '#D4F2FF', '#8CCEF8', '#FFFFFF', 'jelly', 2350, 25, '반짝반짝 눈꽃 결정이 맺힌 후광'],
  ['mag_star_halo', 'magic', 'halo', '별자리 황금 후광', '🌟', '#FFF0A0', '#E8B83A', '#FFFFFF', 'stars', 176, 25, '작은 별들이 이어진 황금 후광'],
  ['mag_wing', 'magic', 'headband', '천사 날개 머리띠', '🪽', '#FFFFFF', '#FFE6F0', '#FFD25A', 'jelly', 2500, 25, '폭신한 천사 날개가 달린 머리띠'],
  ['mag_rose', 'magic', 'crystal', '장미 정령 띠', '🌹', '#FF8CA0', '#D9506A', '#7FBF76', 'stars', 186, 26, '장미 덩굴과 꽃봉오리가 감긴 요정 띠'],
  ['mag_aurora', 'magic', 'halo', '오로라 빛 머리띠', '🫧', '#D8F5FF', '#B8A8F8', '#FFA8D8', 'jelly', 2700, 26, '오로라처럼 일렁이는 신비로운 머리띠'],
  ['mag_clock', 'magic', 'crystal', '시간의 모래시계 띠', '⏳', '#F0D8A8', '#C09A5A', '#9AD8F0', 'stars', 198, 27, '시간이 멈춘 듯한 모래시계 보석 띠'],
  ['mag_fairy', 'magic', 'headband', '요정 나비 날개 띠', '🦋', '#B5D8FF', '#C8A8F0', '#FFF3B0', 'jelly', 2900, 27, '파스텔 나비 날개가 달린 요정 머리띠'],
  ['mag_heart', 'magic', 'halo', '두근두근 하트 후광', '💗', '#FF9EB5', '#E85D82', '#FFF0F4', 'stars', 212, 28, '사랑스러운 하트가 둘러진 후광'],
  ['mag_bubble', 'magic', 'halo', '비눗방울 서클릿', '🫧', '#BCE8FF', '#FFD8F0', '#FFFFFF', 'jelly', 3100, 28, '무지개빛 비눗방울이 맴도는 서클릿'],
  ['mag_fox', 'magic', 'horns', '구미호 불꽃 뿔', '🦊', '#FFB07A', '#E06A3A', '#FFF0A6', 'stars', 228, 29, '도깨비불이 아른거리는 여우 뿔'],
  ['mag_mushroom', 'magic', 'crystal', '요정 버섯 띠', '🍄', '#FF9890', '#E05860', '#FFF2D8', 'jelly', 3500, 29, '숲속 요정이 쓴 버섯 장식 띠'],
  ['mag_meteor', 'magic', 'halo', '별똥별 궤도 띠', '🌠', '#FFF2A1', '#F0A82E', '#A8C8FF', 'stars', 246, 30, '별똥별이 궤도를 그리며 도는 띠'],
  ['mag_celestial', 'magic', 'halo', '천상의 별빛 왕관 띠', '✨', '#FFF6D8', '#E8C060', '#C0B0FF', 'jelly', 4200, 31, '하늘의 별을 모두 수놓은 전설의 띠'],

  // 4. 왕관 · 티아라 (32종)
  ['crown', 'crown', 'crown', '황금 미니 왕관', '👑', '#FFF2A1', '#E5AA2C', '#FF758F', 'stars', 180, 22, '우리 집 주인공을 위한 반짝 왕관'],
  ['crn_rose', 'crown', 'tiara', '로즈골드 티아라', '👑', '#FFD2D8', '#E0929F', '#FFF0F5', 'stars', 85, 16, '우아한 핑크골드 공주 티아라'],
  ['crn_pearl', 'crown', 'tiara', '진주 웨딩 티아라', '🤍', '#FFFDF8', '#E0D4C8', '#AEE6FF', 'stars', 98, 17, '순백 진주가 세팅된 미니 티아라'],
  ['crn_ice', 'crown', 'tiara', '얼음 여왕 티아라', '❄️', '#D4F0FF', '#74BEEB', '#FFFFFF', 'stars', 112, 18, '눈꽃 결정이 빛나는 겨울 티아라'],
  ['crn_ruby', 'crown', 'crown', '루비 로열 왕관', '❤️', '#FFE89E', '#D89624', '#FF4D6D', 'stars', 128, 19, '선명한 루비가 박힌 왕실 왕관'],
  ['crn_sapphire', 'crown', 'crown', '사파이어 왕관', '💙', '#E6EEFF', '#8FAAD9', '#4A7CE0', 'stars', 132, 19, '깊은 푸른 보석이 박힌 은빛 왕관'],
  ['crn_emerald', 'crown', 'crown', '에메랄드 왕관', '💚', '#FFF0A8', '#D49E2A', '#4AC47B', 'stars', 136, 20, '초록 보석이 빛나는 숲속 왕관'],
  ['crn_sakura', 'crown', 'tiara', '벚꽃 공주 티아라', '🌸', '#FFD8E6', '#E88EB0', '#FFF3A6', 'jelly', 2400, 16, '벚꽃 장식이 어우러진 핑크 티아라'],
  ['crn_star', 'crown', 'tiara', '별빛 여왕 티아라', '⭐', '#FFF3B0', '#E0A82E', '#B4D8FF', 'stars', 148, 21, '작은 별들이 수놓인 은하 티아라'],
  ['crn_cat', 'crown', 'crown', '고양이 귀 왕관', '🐱', '#FFE4B5', '#D99B4E', '#FF8FA3', 'jelly', 2800, 17, '앙증맞은 냥이 실루엣 왕관'],
  ['crn_lavender', 'crown', 'tiara', '라벤더 수정 왕관', '💜', '#E8D8FF', '#9F7CE0', '#FFE699', 'stars', 155, 21, '신비로운 연보라 크리스탈 티아라'],
  ['crn_diamond', 'crown', 'crown', '다이아 황제 왕관', '💎', '#FFFFFF', '#B8D8F8', '#FFE47A', 'stars', 210, 25, '찬란하게 빛나는 최고급 보석 왕관'],

  ['crn_sunflower', 'crown', 'tiara', '해바라기 티아라', '🌻', '#FFE26A', '#F0A623', '#6FB46A', 'stars', 230, 26, '햇살처럼 환한 해바라기 공주 티아라'],
  ['crn_moon', 'crown', 'tiara', '달빛 초승달 왕관', '🌙', '#FFF0A6', '#D8A838', '#D8E0FF', 'jelly', 3200, 26, '초승달이 살포시 앉은 밤하늘 왕관'],
  ['crn_ocean', 'crown', 'tiara', '인어 바다 티아라', '🌊', '#A8E4F8', '#4E9AD0', '#FFF2B8', 'stars', 242, 27, '물방울 진주가 반짝이는 바다 티아라'],
  ['crn_butterfly', 'crown', 'tiara', '나비 보석 티아라', '🦋', '#C8E0FF', '#8CA8F0', '#FFF3B0', 'jelly', 3400, 27, '파스텔 나비가 날개를 편 티아라'],
  ['crn_cherry', 'crown', 'crown', '체리 보석 왕관', '🍒', '#FF7088', '#D8405A', '#FFE0E8', 'stars', 255, 28, '앙증맞은 체리 보석이 박힌 왕관'],
  ['crn_peach', 'crown', 'tiara', '복숭아 꽃 티아라', '🍑', '#FFD4C0', '#F0A080', '#FFF4EC', 'jelly', 3600, 28, '복숭아빛 꽃잎이 겹겹이 핀 티아라'],
  ['crn_forest', 'crown', 'tiara', '숲속 잎사귀 티아라', '🌿', '#B8E8C0', '#5CA870', '#FFF3B0', 'stars', 268, 28, '초록 잎과 이슬이 어우러진 티아라'],
  ['crn_snow', 'crown', 'crown', '눈꽃 결정 왕관', '❄️', '#E0F6FF', '#98D4F8', '#FFFFFF', 'jelly', 3900, 29, '육각 눈꽃이 빛나는 겨울 왕관'],
  ['crn_fairy', 'crown', 'tiara', '요정 꽃봉오리 티아라', '🧚', '#FFD8EC', '#D898E8', '#FFF2A6', 'stars', 282, 29, '꽃봉오리에서 태어난 요정 티아라'],
  ['crn_amber', 'crown', 'crown', '호박빛 앰버 왕관', '🍯', '#FFD890', '#D8983A', '#FFF6D8', 'jelly', 4200, 30, '꿀처럼 투명하게 빛나는 호박 왕관'],
  ['crn_royal_blue', 'crown', 'crown', '로열 블루 벨벳 왕관', '💠', '#D8E4FF', '#6A88D8', '#FFE066', 'stars', 298, 30, '짙은 푸른 벨벳이 감싼 왕관'],
  ['crn_phoenix', 'crown', 'crown', '불사조 깃털 왕관', '🔥', '#FFB47A', '#E05A3A', '#FFE58A', 'jelly', 4550, 31, '불꽃 깃털이 타오르는 불사조 왕관'],
  ['crn_galaxy', 'crown', 'tiara', '은하수 별자리 티아라', '🌌', '#A8B0F0', '#5A58B0', '#FFE97F', 'stars', 315, 31, '별자리 선으로 이어진 은하수 티아라'],
  ['crn_bloom', 'crown', 'tiara', '봄꽃 만발 티아라', '🌸', '#FFE0EC', '#F098B8', '#FFF3A6', 'jelly', 4950, 31, '온갖 봄꽃이 가득 핀 화사한 티아라'],
  ['crn_dragon', 'crown', 'crown', '용의 보석 왕관', '🐉', '#B8E8C8', '#4E9E78', '#FFD45A', 'stars', 335, 32, '비취빛 비늘과 용의 보석이 빛나는 왕관'],
  ['crn_rainbow', 'crown', 'tiara', '무지개 프리즘 티아라', '🌈', '#FFB5C8', '#FFF0A0', '#AEE4FF', 'jelly', 5400, 32, '빛을 받으면 무지개가 번지는 티아라'],
  ['crn_platinum', 'crown', 'crown', '백금 별빛 왕관', '🤍', '#FFFFFF', '#D8E0EC', '#FFE680', 'stars', 360, 32, '순백 백금에 별빛이 내려앉은 왕관'],
  ['crn_celestial', 'crown', 'crown', '천상의 별빛 대왕관', '✨', '#FFF8E0', '#E8C868', '#C8B8FF', 'jelly', 6000, 33, '하늘의 모든 별을 모아 만든 대왕관'],
  ['crn_aurora_tiara', 'crown', 'tiara', '오로라 크리스탈 티아라', '🫧', '#D8F5FF', '#B8A8F8', '#FFA8D8', 'stars', 395, 33, '오로라빛 크리스탈이 빛나는 티아라'],
  ['crn_morningstar', 'crown', 'crown', '샛별의 티아라', '🌟', '#FFF6D8', '#E8C868', '#C8B8FF', 'jelly', 6600, 33, '동이 트는 하늘의 샛별을 담은 티아라'],

  // 5. 화관 · 자연 (32종)
  ['flower', 'flower', 'flower', '데이지 화관', '🌸', '#FFFDF9', '#FFB8C9', '#6FB678', 'stars', 75, 12, '봄꽃을 엮어 만든 아기자기 화관'],
  ['flw_sakura', 'flower', 'flower', '벚꽃 만개 화관', '🌸', '#FFD6E5', '#FF9EB8', '#8CC892', 'jelly', 960, 10, '분홍 벚꽃 송이가 가득한 화관'],
  ['flw_sunflower', 'flower', 'flower', '해바라기 화관', '🌻', '#FFE26A', '#F5A623', '#68B064', 'jelly', 1120, 11, '햇살처럼 환한 노란 해바라기 화관'],
  ['flw_lavender', 'flower', 'flower', '라벤더 허브 화관', '💜', '#D6B8FF', '#9B72DC', '#76B583', 'jelly', 1240, 12, '향기로운 보랏빛 라벤더 화관'],
  ['flw_rose', 'flower', 'flower', '장미 정원 화관', '🌹', '#FF8CA0', '#E04D6B', '#5CA066', 'stars', 55, 13, '로맨틱한 빨간 장미 화관'],
  ['flw_hydrangea', 'flower', 'flower', '파스텔 수국 화관', '💠', '#BEE3FF', '#CBB8FF', '#70B886', 'jelly', 1420, 13, '하늘빛과 연보라가 섞인 수국 화관'],
  ['flw_camellia', 'flower', 'flower', '겨울 동백 화관', '🌺', '#FF7288', '#D93B58', '#4A8C56', 'stars', 62, 14, '붉은 동백꽃이 포인트인 화관'],
  ['flw_canola', 'flower', 'flower', '제주 유채꽃 화관', '🌼', '#FFF078', '#F2C94C', '#78BF6E', 'jelly', 820, 9, '노란 유채꽃이 가득한 봄 화관'],
  ['flw_autumn', 'flower', 'flower', '가을 단풍 화관', '🍁', '#FFAE70', '#DE6B3A', '#B87B3E', 'jelly', 1320, 12, '알록달록 단풍잎으로 엮은 화관'],
  ['flw_berry', 'flower', 'flower', '딸기 열매 화관', '🍓', '#FFFFFF', '#FF7894', '#63B26F', 'stars', 72, 15, '하얀 딸기꽃과 빨간 열매 화관'],
  ['flw_babybreath', 'flower', 'flower', '안개꽃 순백 화관', '🤍', '#FFFFFF', '#F0F5FF', '#93CC9E', 'jelly', 1650, 14, '여리여리 하얀 안개꽃 화관'],
  ['flw_gold', 'flower', 'flower', '황금 월계수 관', '🌿', '#FFE994', '#D9A638', '#FFF7D0', 'stars', 110, 19, '우아한 황금빛 월계수 잎 화관'],

  ['flw_tulip', 'flower', 'flower', '봄동산 튤립 화관', '🌷', '#FFB8C8', '#E87A98', '#7FBF76', 'jelly', 1780, 15, '분홍 튤립이 해사하게 핀 봄동산 화관'],
  ['flw_lily', 'flower', 'flower', '성스러운 백합 화관', '🕊️', '#FFFDF4', '#F5E7C8', '#E8C05A', 'jelly', 1900, 16, '순백 백합이 고고하게 핀 우아한 화관'],
  ['flw_cosmos', 'flower', 'flower', '가을 코스모스 화관', '🌸', '#FFC4DC', '#E88CB0', '#8CC892', 'stars', 118, 17, '바람에 살랑이는 분홍 코스모스 가을 화관'],
  ['flw_hibiscus', 'flower', 'flower', '여름 히비스커스 화관', '🌺', '#FF8CA0', '#F5C04A', '#5CA066', 'jelly', 2040, 18, '태양처럼 활짝 핀 주황빛 히비스커스 화관'],
  ['flw_orchid', 'flower', 'flower', '보랏빛 난초 화관', '🌸', '#D8B8F8', '#A87ADC', '#FFF2B8', 'jelly', 2180, 19, '신비로운 보라 난초가 어우러진 화관'],
  ['flw_peony', 'flower', 'flower', '모란 장미빛 화관', '🌺', '#FFA8C0', '#E86A92', '#8CC892', 'stars', 128, 20, '풍성한 복숭아빛 모란이 가득한 화관'],
  ['flw_poppy', 'flower', 'flower', '노을 양귀비 화관', '🌺', '#FF9A6A', '#E04838', '#4A8C56', 'jelly', 2320, 21, '주홍빛 양귀비가 노을처럼 물든 화관'],
  ['flw_dahlia', 'flower', 'flower', '달리아 가을 화관', '🌻', '#FFB06A', '#D9547A', '#7FBF76', 'jelly', 2460, 22, '알록달록 달리아가 피어난 풍성한 가을 화관'],
  ['flw_violet', 'flower', 'flower', '야생 제비꽃 화관', '💜', '#D6B0FF', '#8F6AD4', '#B8E8B8', 'stars', 138, 23, '작고 앙증맞은 보라 제비꽃이 엮인 화관'],
  ['flw_magnolia', 'flower', 'flower', '목련 봄빛 화관', '🤍', '#FFFFFF', '#F2E4EC', '#E8B8C8', 'jelly', 2610, 24, '하얀 목련이 봄빛처럼 환한 화관'],
  ['flw_freesia', 'flower', 'flower', '프리지아 노란 화관', '💛', '#FFF2A0', '#F5C84A', '#93CC9E', 'jelly', 2760, 25, '향긋한 노란 프리지아가 가득한 화관'],
  ['flw_bluebell', 'flower', 'flower', '블루벨 종소리 화관', '🔔', '#B8CCFF', '#7A9AE8', '#93CC9E', 'stars', 150, 26, '작은 파란 종꽃이 달랑달랑 달린 화관'],
  ['flw_peachblossom', 'flower', 'flower', '복숭아 꽃 화관', '🍑', '#FFD4C8', '#F59AA8', '#8CC892', 'jelly', 2920, 27, '복숭아빛 꽃잎이 사랑스러운 봄 화관'],
  ['flw_marigold', 'flower', 'flower', '메리골드 햇살 화관', '🌼', '#FFC84A', '#F08A2A', '#6FB46A', 'jelly', 3080, 28, '주황빛 메리골드가 햇살처럼 활짝 핀 화관'],
  ['flw_valley', 'flower', 'flower', '은방울꽃 화관', '🤍', '#FFFFFF', '#E8F2E0', '#A8D8A8', 'stars', 162, 29, '하얀 은방울꽃이 조용히 피어난 숲속 화관'],
  ['flw_whitecamellia', 'flower', 'flower', '겨울 흰동백 화관', '❄️', '#FFFFFF', '#F0E8DC', '#FFC2D0', 'jelly', 3250, 30, '눈 내린 듯 하얀 흰동백이 핀 겨울 화관'],
  ['flw_carnation', 'flower', 'flower', '카네이션 감사 화관', '💐', '#FF9EB0', '#E85D7A', '#5CA066', 'jelly', 3430, 31, '감사의 마음을 담은 분홍 카네이션 화관'],
  ['flw_wildflower', 'flower', 'flower', '무지개 들꽃 화관', '🌈', '#FFC2D8', '#FFE68A', '#B8E0FF', 'stars', 176, 32, '일곱 빛깔 들꽃이 모여 핀 동화 속 화관'],
  ['flw_ice', 'flower', 'flower', '얼음꽃 결정 화관', '💎', '#D8F2FF', '#9AD4F8', '#FFFFFF', 'jelly', 3620, 33, '영롱한 얼음꽃 결정이 피어난 겨울 요정 화관'],
  ['flw_royal', 'flower', 'flower', '로열 골드 장미 화관', '👑', '#FFF0B8', '#E2B04A', '#FF9EB8', 'stars', 210, 34, '황금빛이 감도는 전설의 장미 화관'],

  // 6. 안경 · 선글라스 (32종)
  ['glasses', 'glasses', 'round', '동글 학자 안경', '👓', '#C6892E', 'rgba(255,252,244,0.28)', '#FFFFFF', 'jelly', 1450, 14, '똑똑해 보이는 동그란 금테 안경'],
  ['gls_silver', 'glasses', 'round', '은테 도서관 안경', '👓', '#9BA8B8', 'rgba(235,245,255,0.28)', '#FFFFFF', 'jelly', 780, 9, '깔끔한 실버 프레임 동글 안경'],
  ['gls_tortoise', 'glasses', 'round', '호박 뿔테 안경', '👓', '#8C5835', 'rgba(255,244,230,0.26)', '#FFE8C8', 'jelly', 940, 10, '포근한 브라운 빈티지 뿔테 안경'],
  ['gls_pink_heart', 'glasses', 'heart', '핑크 하트 선글라스', '💗', '#FF7A9C', 'rgba(255,158,185,0.58)', '#FFFFFF', 'stars', 48, 13, '사랑스러운 분홍 하트 선글라스'],
  ['gls_red_heart', 'glasses', 'heart', '체리 하트 선글라스', '❤️', '#E04868', 'rgba(235,88,118,0.62)', '#FFD6E0', 'jelly', 1680, 14, '톡톡 튀는 레드 하트 선글라스'],
  ['gls_star', 'glasses', 'star', '스타 아이돌 선글라스', '⭐', '#F0AE2E', 'rgba(255,224,102,0.55)', '#FFFFFF', 'stars', 62, 15, '무대 주인공 같은 별 모양 선글라스'],
  ['gls_peach', 'glasses', 'round', '복숭아 틴트 안경', '🍑', '#E8907C', 'rgba(255,180,160,0.42)', '#FFF2EE', 'jelly', 1180, 11, '살구빛 틴트 렌즈가 매력적인 안경'],
  ['gls_mint', 'glasses', 'round', '민트 파스텔 안경', '🌿', '#5EA884', 'rgba(175,235,205,0.38)', '#FFFFFF', 'jelly', 1280, 12, '산뜻한 민트 프레임 동글 안경'],
  ['gls_beach', 'glasses', 'sunglass', '바캉스 선글라스', '🕶️', '#4A4240', 'rgba(65,58,68,0.72)', '#B8E0FF', 'jelly', 1550, 13, '시크한 여름 휴양지 선글라스'],
  ['gls_lavender', 'glasses', 'sunglass', '라벤더 캣아이', '🕶️', '#9272CC', 'rgba(178,148,235,0.5)', '#FFF2FF', 'stars', 56, 14, '세련된 보랏빛 캣아이 선글라스'],
  ['gls_monocle', 'glasses', 'monocle', '귀족 황금 모노클', '🧐', '#D69A32', 'rgba(255,248,225,0.34)', '#FFE699', 'stars', 74, 16, '한쪽 눈에 쓰는 클래식 외알 안경'],
  ['gls_sky', 'glasses', 'sunglass', '하늘 미러 선글라스', '🌊', '#5C98D4', 'rgba(120,200,255,0.58)', '#FFFFFF', 'stars', 84, 17, '바다빛이 반사되는 쿨 선글라스'],

  ['gls_round_rose', 'glasses', 'round', '로즈골드 원형 안경', '🌸', '#E8A0A8', 'rgba(255,240,244,0.25)', '#FFFFFF', 'jelly', 1850, 18, '우아한 장미빛 금테가 반짝이는 동글 안경'],
  ['gls_red_round', 'glasses', 'round', '체리 동글 안경', '🍒', '#E05870', 'rgba(255,225,230,0.28)', '#FFE3E8', 'jelly', 1980, 19, '앙증맞은 빨간 테의 동그란 안경'],
  ['gls_sky_round', 'glasses', 'round', '하늘 동글 안경', '💙', '#6AA8E8', 'rgba(225,242,255,0.28)', '#FFFFFF', 'stars', 96, 20, '맑은 하늘빛 테가 산뜻한 동글 안경'],
  ['gls_square', 'glasses', 'round', '도서관 각진 안경', '📚', '#8C5835', 'rgba(255,244,224,0.26)', '#FFE8C8', 'jelly', 2120, 21, '차분한 갈색 각진 테의 도서관 안경'],
  ['gls_halfmoon', 'glasses', 'round', '반달 할아버지 안경', '🌙', '#D8A83A', 'rgba(255,250,235,0.25)', '#FFFFFF', 'jelly', 2260, 22, '반달 모양 금테의 고전적인 독서 안경'],
  ['gls_flower_round', 'glasses', 'round', '꽃 장식 안경', '🌼', '#F0B83A', 'rgba(255,248,225,0.26)', '#FF9EB5', 'stars', 108, 23, '작은 꽃이 달린 사랑스러운 금테 안경'],
  ['gls_cateye_black', 'glasses', 'sunglass', '블랙 캣아이 안경', '🐱', '#4A4248', 'rgba(240,240,248,0.25)', '#FFC2D1', 'jelly', 2410, 24, '시크한 블랙 캣아이 테의 안경'],
  ['gls_butterfly', 'glasses', 'round', '나비 날개 안경', '🦋', '#B5D8FF', 'rgba(220,240,255,0.30)', '#C8A8F0', 'jelly', 2570, 25, '파스텔 나비 날개가 달린 요정 안경'],
  ['gls_leaf', 'glasses', 'round', '숲속 잎사귀 안경', '🍃', '#7FBF76', 'rgba(230,248,225,0.26)', '#FFF3B0', 'stars', 122, 26, '초록 잎사귀 모양 테의 숲속 안경'],
  ['gls_cat_ear', 'glasses', 'round', '냥이 귀 안경', '🐾', '#FFD8B8', 'rgba(255,245,235,0.26)', '#FF9EB5', 'jelly', 2740, 27, '고양이 귀가 쏙 올라간 앙증 안경'],
  ['gls_oval_gold', 'glasses', 'round', '오벌 골드 안경', '✨', '#F0CE6A', 'rgba(255,250,230,0.25)', '#FFFFFF', 'jelly', 2910, 28, '우아한 타원형 금테의 반짝 안경'],
  ['gls_snow', 'glasses', 'round', '눈꽃 결정 안경', '❄️', '#A8D8F8', 'rgba(230,248,255,0.28)', '#FFFFFF', 'stars', 136, 29, '눈꽃 결정이 맺힌 겨울 요정 안경'],
  ['gls_ribbon', 'glasses', 'round', '리본 장식 안경', '🎀', '#FF9EB5', 'rgba(255,235,242,0.26)', '#FFF0F4', 'jelly', 3100, 30, '핑크 리본이 달린 사랑스러운 안경'],
  ['gls_sun', 'glasses', 'round', '태양 햇살 안경', '☀️', '#FFC84A', 'rgba(255,248,215,0.26)', '#FFE88A', 'jelly', 3290, 31, '햇살처럼 환한 태양 장식 안경'],
  ['gls_bunny', 'glasses', 'round', '토끼 귀 안경', '🐰', '#FFF5F8', 'rgba(255,240,246,0.26)', '#FF9EB5', 'stars', 150, 32, '하얀 토끼 귀가 달린 폭신 안경'],
  ['gls_panda', 'glasses', 'round', '판다 귀 안경', '🐼', '#3E3A3A', 'rgba(245,245,245,0.25)', '#B8E0C8', 'jelly', 3490, 33, '동글 판다 귀가 달린 흑백 안경'],
  ['gls_gem', 'glasses', 'round', '보석 장식 안경', '💎', '#E8C05A', 'rgba(235,245,255,0.26)', '#9AD8FF', 'jelly', 3700, 34, '작은 보석이 박힌 고급스러운 안경'],
  ['gls_sunset', 'glasses', 'sunglass', '노을 틴트 안경', '🌇', '#E8907C', 'rgba(255,180,150,0.35)', '#FFE0C8', 'stars', 165, 35, '노을빛 물든 렌즈가 매력적인 안경'],
  ['gls_crown', 'glasses', 'round', '왕관 장식 안경', '👑', '#F0C85A', 'rgba(255,250,230,0.25)', '#FF8FA8', 'jelly', 4120, 36, '작은 왕관이 올라간 공주님 안경'],
  ['gls_crystal', 'glasses', 'star', '프리즘 수정 안경', '💠', '#D8C0F8', 'rgba(220,235,255,0.30)', '#FFB8DC', 'stars', 210, 37, '무지개빛이 번지는 전설의 수정 안경'],

  // 7. 목도리 · 스카프 · 목걸이 (32종)
  ['nck_scarf_red', 'neck', 'scarf', '빨간 체크 목도리', '🧣', '#E86878', '#B83C4E', '#FFE6A8', 'jelly', 650, 8, '포근하게 감싸주는 겨울 빨간 목도리'],
  ['nck_scarf_cream', 'neck', 'scarf', '크림 니트 머플러', '🧣', '#FFF3E0', '#E6CFAF', '#FFB5C5', 'jelly', 720, 9, '부드러운 양털 크림색 머플러'],
  ['nck_scarf_mint', 'neck', 'scarf', '민트 폼폼 목도리', '🧣', '#A8E5C8', '#68B892', '#FFFFFF', 'jelly', 890, 10, '방울이 달린 산뜻한 민트 목도리'],
  ['nck_scarf_lav', 'neck', 'scarf', '라벤더 체크 머플러', '🧣', '#D8C2F8', '#9A7AD6', '#FFF2B8', 'jelly', 1080, 11, '포근한 연보라 체크 머플러'],
  ['nck_bell_gold', 'neck', 'bell', '황금 방울 초커', '🔔', '#FF8DA5', '#FFE066', '#E09B24', 'jelly', 520, 7, '걸을 때마다 딸랑이는 황금 방울'],
  ['nck_bell_sky', 'neck', 'bell', '하늘 리본 방울', '🔔', '#8BC6FF', '#FFE47A', '#FFFFFF', 'jelly', 680, 8, '시원한 하늘색 리본 방울 목걸이'],
  ['nck_pearl', 'neck', 'pearl', '우아한 진주 목걸이', '🤍', '#FFFDF9', '#EFE6DC', '#FFD6E5', 'stars', 52, 13, '동글동글 진주가 이어진 고급 목걸이'],
  ['nck_bowtie', 'neck', 'bowtie', '신사 나비넥타이', '🎀', '#5E72A8', '#3B4C7D', '#FFE082', 'jelly', 840, 9, '단정한 네이비 파티 나비넥타이'],
  ['nck_bib_berry', 'neck', 'cape', '딸기 레이스 턱받이', '🍓', '#FFE0EA', '#FF8FA8', '#FFFFFF', 'jelly', 1250, 12, '아기냥처럼 귀여운 딸기 레이스 케이프'],
  ['nck_cape_mint', 'neck', 'cape', '세이지 코티지 케이프', '🌿', '#DDF4E6', '#7EC298', '#FFF5D6', 'stars', 64, 14, '동화 속 소녀 같은 레이스 망토'],
  ['nck_pendant', 'neck', 'bell', '별빛 보석 펜던트', '⭐', '#9B82D8', '#FFE878', '#A8E6FF', 'stars', 86, 17, '소원을 담아 빛나는 별 목걸이'],
  ['nck_royal_cape', 'neck', 'cape', '로열 벨벳 망토', '👑', '#D85A78', '#9C2D4A', '#FFE38A', 'stars', 118, 20, '황금 테두리가 빛나는 왕실 망토'],

  ['nck_scarf_pink', 'neck', 'scarf', '딸기우유 니트 목도리', '🧣', '#FFC2D4', '#F78CA8', '#FFFFFF', 'jelly', 1400, 13, '부드러운 딸기우유빛 니트 목도리'],
  ['nck_scarf_sky', 'neck', 'scarf', '하늘 체크 머플러', '🧣', '#BCE0FF', '#6DAEEB', '#FFFFFF', 'stars', 128, 14, '맑은 하늘색 체크무늬 머플러'],
  ['nck_scarf_yellow', 'neck', 'scarf', '노란 병아리 목도리', '🐤', '#FFE58A', '#F0B83A', '#FFFFFF', 'jelly', 1540, 15, '폭신폭신 노란 병아리빛 목도리'],
  ['nck_bell_sakura', 'neck', 'bell', '벚꽃 리본 방울', '🔔', '#FFB8CE', '#FFE066', '#E09B24', 'jelly', 1660, 16, '분홍 벚꽃 리본이 달린 방울 초커'],
  ['nck_bell_heart', 'neck', 'bell', '하트 방울 초커', '💗', '#FF8DA5', '#FFE066', '#E09B24', 'stars', 138, 17, '하트 장식이 달린 사랑스러운 방울 초커'],
  ['nck_scarf_fluff', 'neck', 'scarf', '구름 폼폼 목도리', '☁️', '#F2F8FF', '#C4E0FF', '#FFE699', 'jelly', 1790, 18, '구름처럼 폭신한 폼폼 목도리'],
  ['nck_pearl_rose', 'neck', 'pearl', '로즈 펄 초커', '🌸', '#FFD6E0', '#E8A0A8', '#FFFFFF', 'jelly', 1920, 19, '분홍빛 진주가 이어진 우아한 초커'],
  ['nck_bowtie_red', 'neck', 'bowtie', '빨간 나비넥타이', '🎀', '#E85868', '#B83C4E', '#FFE082', 'stars', 148, 20, '포인트로 좋은 빨간 리본 나비넥타이'],
  ['nck_scarf_plaid', 'neck', 'scarf', '카페 체크 목도리', '☕', '#E8C8A8', '#B88A5A', '#FFF8EC', 'jelly', 2060, 21, '밀크티빛 카페 감성 체크 목도리'],
  ['nck_bell_leaf', 'neck', 'bell', '네잎클로버 방울', '🍀', '#9AE39C', '#FFE066', '#4E9E56', 'jelly', 2210, 22, '행운의 네잎클로버가 달린 방울 초커'],
  ['nck_bib_gingham', 'neck', 'cape', '체크 리본 턱받이', '🎀', '#FFE0EA', '#FF8FA8', '#FFFFFF', 'stars', 158, 23, '체크무늬에 레이스가 달린 앙증 턱받이'],
  ['nck_bowtie_dot', 'neck', 'bowtie', '도트 리본 나비넥타이', '🎩', '#FFF3E0', '#6AC496', '#FF8DA5', 'jelly', 2360, 24, '물방울 무늬가 귀여운 크림색 나비넥타이'],
  ['nck_pearl_black', 'neck', 'pearl', '달빛 진주 초커', '🌙', '#FFFDF9', '#C8B8E8', '#FFE066', 'jelly', 2530, 25, '달빛처럼 은은한 진주 초커'],
  ['nck_bandana', 'neck', 'scarf', '피크닉 반다나', '🧺', '#FFE4D4', '#FF8FA8', '#FFFFFF', 'stars', 170, 26, '딸기 무늬가 귀여운 삼각 반다나'],
  ['nck_cape_lace', 'neck', 'cape', '꿈꾸는 레이스 케이프', '🧚', '#E8D8FF', '#A88CE0', '#FFF5D6', 'jelly', 2710, 27, '연보라 레이스가 물결치는 요정 케이프'],
  ['nck_pendant_moon', 'neck', 'bell', '달빛 초승달 목걸이', '🌙', '#FFF0A6', '#E3AE34', '#FFFDF0', 'stars', 182, 28, '초승달 보석이 반짝이는 목걸이'],
  ['nck_cape_autumn', 'neck', 'cape', '단풍 여우 망토', '🍁', '#FFAE70', '#DE6B3A', '#FFE6B0', 'jelly', 2900, 29, '단풍잎이 수놓인 포근한 가을 망토'],
  ['nck_pendant_heart', 'neck', 'bell', '하트 보석 목걸이', '💗', '#FF9EB5', '#E85D82', '#FFE066', 'stars', 196, 30, '하트 보석이 빛나는 사랑스러운 목걸이'],
  ['nck_cape_star', 'neck', 'cape', '별빛 자수 망토', '🌌', '#7A68C8', '#45368C', '#FFE97D', 'stars', 210, 31, '황금 별이 수놓인 신비로운 밤하늘 망토'],
  ['nck_cape_aurora', 'neck', 'cape', '오로라 로열 망토', '🫧', '#B8E8F8', '#C0A8F8', '#FFD6A8', 'jelly', 3900, 32, '오로라빛이 흐르는 전설의 왕실 망토'],

  // 8. 특수 오라 · 이펙트 (32종)
  ['aura_stars', 'aura', 'aura_stars', '반짝 별빛 오라', '✨', '#FFE46B', '#FFF5B8', '#FF9EB5', 'stars', 65, 14, '주변에 황금 별빛이 반짝반짝 떠다녀요'],
  ['aura_hearts', 'aura', 'aura_hearts', '사랑 뿅뿅 하트 오라', '💕', '#FF8DA8', '#FFC4D4', '#FFF0F5', 'stars', 72, 15, '사랑스러운 핑크 하트가 둥실 떠올라요'],
  ['aura_sakura', 'aura', 'aura_petals', '벚꽃잎 흩날림', '🌸', '#FFB8CE', '#FFE0EB', '#FFFFFF', 'jelly', 1950, 15, '분홍 벚꽃잎이 살랑살랑 흩날려요'],
  ['aura_bubbles', 'aura', 'aura_bubbles', '무지개 비눗방울', '🫧', '#BCE8FF', '#FFD8F0', '#FFFFFF', 'jelly', 1750, 14, '투명한 파스텔 비눗방울이 둥둥!'],
  ['aura_notes', 'aura', 'aura_notes', '힐링 음표 멜로디', '🎵', '#9B82E0', '#FF94B2', '#FFE07A', 'jelly', 2100, 15, '기분 좋은 갸르릉 음표가 흘러나와요'],
  ['aura_snow', 'aura', 'aura_snow', '겨울 눈꽃 결정', '❄️', '#D4F2FF', '#8CCEF8', '#FFFFFF', 'stars', 88, 17, '반짝이는 하얀 눈꽃이 주위를 감싸요'],
  ['aura_butterflies', 'aura', 'aura_butterflies', '나비 친구들 오라', '🦋', '#FFE28A', '#B5D8FF', '#FFB8D2', 'stars', 96, 18, '파스텔 나비들이 냥이 주변을 맴돌아요'],
  ['aura_clover', 'aura', 'aura_petals', '네잎클로버 행운', '🍀', '#88DC96', '#C8F5CE', '#FFF099', 'jelly', 2300, 16, '행운의 초록 잎사귀가 반짝여요'],
  ['aura_sunbeam', 'aura', 'aura_halo', '포근한 햇살 후광', '☀️', '#FFE88A', '#FFF6CC', '#FFB87A', 'stars', 105, 19, '따스한 아침 햇살이 냥이를 감싸요'],
  ['aura_moonlight', 'aura', 'aura_stars', '달빛 반딧불이', '🌙', '#B8C8FF', '#FFF3A8', '#E2D4FF', 'stars', 115, 20, '고요한 밤 반딧불이가 반짝여요'],
  ['aura_rainbow', 'aura', 'aura_halo', '파스텔 무지개 후광', '🌈', '#FFB5C8', '#FFF0A0', '#AEE4FF', 'stars', 142, 22, '일곱 빛깔 파스텔 아우라가 펼쳐져요'],
  ['aura_royal_spark', 'aura', 'aura_stars', '황금 스파클 오라', '💎', '#FFE066', '#FFFFFF', '#FFB8D0', 'stars', 165, 24, '보석처럼 눈부신 황금빛 반짝임'],

  ['aura_blossom', 'aura', 'aura_petals', '꽃잎 살랑 오라', '🌸', '#FFC2D8', '#FFE8F0', '#FFFFFF', 'stars', 175, 25, '봄꽃잎이 살랑살랑 감싸는 화사한 오라'],
  ['aura_dew', 'aura', 'aura_stars', '아침 이슬 반짝 오라', '💧', '#BCE8FF', '#FFFFFF', '#FFF2A8', 'jelly', 2550, 26, '맑은 이슬방울이 반짝이는 오라'],
  ['aura_confetti', 'aura', 'aura_stars', '축제 색종이 오라', '🎉', '#FFB8D0', '#FFE066', '#8CD8FF', 'jelly', 2680, 27, '알록달록 색종이가 흩날리는 축제 오라'],
  ['aura_cloud', 'aura', 'aura_halo', '구름 몽실 오라', '☁️', '#EEF7FF', '#CBE4FF', '#FFE699', 'stars', 190, 28, '몽글몽글 구름이 냥이를 감싸는 오라'],
  ['aura_rain', 'aura', 'aura_bubbles', '봄비 방울 오라', '🌧️', '#A8D8F0', '#D8F0FF', '#FFFFFF', 'jelly', 2820, 29, '맑은 빗방울이 동글동글 떨어지는 오라'],
  ['aura_bells', 'aura', 'aura_notes', '딸랑 종소리 오라', '🔔', '#FFE066', '#FFB8D0', '#E09B24', 'jelly', 2960, 30, '황금 방울과 리본이 둥실 떠있는 오라'],
  ['aura_rosepetals', 'aura', 'aura_petals', '장미 꽃잎 오라', '🌹', '#FF8CA0', '#FFD0DA', '#7FBF76', 'stars', 204, 31, '장미 꽃잎이 우아하게 흩날리는 오라'],
  ['aura_leaves', 'aura', 'aura_petals', '가을 낙엽 오라', '🍁', '#FFAE70', '#DE6B3A', '#FFE58A', 'jelly', 3110, 32, '알록달록 단풍잎이 흩날리는 가을 오라'],
  ['aura_fireflies', 'aura', 'aura_stars', '여름밤 반딧불 오라', '✨', '#FFE88A', '#C8E88A', '#FFF6CC', 'jelly', 3260, 33, '따뜻한 여름밤 반딧불이가 반짝이는 오라'],
  ['aura_heart_bubbles', 'aura', 'aura_bubbles', '하트 비눗방울 오라', '🫧', '#FFD8EC', '#BCE8FF', '#FFFFFF', 'stars', 220, 34, '하트가 들어간 비눗방울이 둥둥 떠가는 오라'],
  ['aura_lanterns', 'aura', 'aura_stars', '등불 축제 오라', '🏮', '#FFE0B8', '#FFB07A', '#FFF2CC', 'jelly', 3420, 35, '따뜻한 파스텔 랜턴이 둥실 떠오르는 오라'],
  ['aura_crystals', 'aura', 'aura_stars', '수정 보석 오라', '💎', '#D5B8FF', '#8F6AD4', '#FFFFFF', 'stars', 236, 36, '영롱한 수정 보석이 반짝이는 오라'],
  ['aura_paws', 'aura', 'aura_stars', '냥이 발바닥 오라', '🐾', '#FFD0DC', '#FF9EB5', '#FFF0F5', 'jelly', 3590, 37, '몽글몽글 발바닥이 떠다니는 앙증 오라'],
  ['aura_aurora', 'aura', 'aura_halo', '오로라 커튼 오라', '🌌', '#B8F0FF', '#C0B0FF', '#FFB8E0', 'stars', 254, 38, '하늘에 오로라 물결이 펼쳐지는 오라'],
  ['aura_galaxy', 'aura', 'aura_stars', '은하수 오라', '🌠', '#8C9CE8', '#3E3E88', '#FFE97F', 'jelly', 3770, 39, '작은 별과 은하수가 소용돌이치는 오라'],
  ['aura_feathers', 'aura', 'aura_petals', '하늘 깃털 오라', '🪶', '#FFFFFF', '#FFE8F2', '#FFD25A', 'stars', 272, 40, '폭신한 깃털이 하늘하늘 떠다니는 오라'],
  ['aura_dandelion', 'aura', 'aura_bubbles', '민들레 홀씨 오라', '🌾', '#FFF6D8', '#E8F2B8', '#FFFFFF', 'jelly', 3960, 41, '민들레 홀씨가 바람에 날리는 오라'],
  ['aura_angel_halo', 'aura', 'aura_halo', '황금 천사 후광 오라', '😇', '#FFF2A1', '#F0B83A', '#FFFFFF', 'stars', 300, 42, '머리 뒤로 둥실 빛나는 황금 후광'],
  ['aura_celestial', 'aura', 'aura_stars', '천상의 별빛 오라', '✨', '#FFF6D8', '#E8C060', '#C0B0FF', 'jelly', 4600, 43, '하늘의 별을 모두 담은 전설의 오라'],
  ['aura_prism', 'aura', 'aura_halo', '프리즘 무지개 오라', '🌈', '#FFB5C8', '#FFF0A0', '#AEE4FF', 'stars', 480, 44, '일곱 빛깔 프리즘이 찬란하게 퍼지는 전설 오라'],
];

// ===== 히든 전용 전설 코스튬 6종 (오늘의 그림찾기 + 일일 미션 모두 클리어 시 해금!) =====
export const HIDDEN_COSTUMES = [
  {
    id: 'hidden_aurora_crown', category: 'hidden', slot: 'hat', shape: 'crown',
    name: '오로라 여왕 왕관', icon: '👑', primary: '#D8F5FF', secondary: '#A98BFF', accent: '#FF9AD5',
    costType: 'hidden', cost: 0, bonusPct: 35, isHidden: true,
    desc: '✨ 히든 전설 · 하루의 모든 도전을 마친 집사에게만 주어지는 오로라 왕관'
  },
  {
    id: 'hidden_crystal_wings', category: 'hidden', slot: 'aura', shape: 'aura_wings',
    name: '수정 요정 날개', icon: '🦋', primary: '#D6F0FF', secondary: '#F8D4FF', accent: '#FFF4A8',
    costType: 'hidden', cost: 0, bonusPct: 36, isHidden: true,
    desc: '✨ 히든 전설 · 냥이 등 뒤로 투명한 수정 요정 날개가 펼쳐져요'
  },
  {
    id: 'hidden_galaxy_hat', category: 'hidden', slot: 'hat', shape: 'wizard',
    name: '은하수 대마법사 모자', icon: '🌌', primary: '#56479C', secondary: '#241D52', accent: '#FFE97F',
    costType: 'hidden', cost: 0, bonusPct: 38, isHidden: true,
    desc: '✨ 히든 전설 · 밤하늘의 은하수를 그대로 담은 대마법사 모자'
  },
  {
    id: 'hidden_sakura_halo', category: 'hidden', slot: 'flower', shape: 'flower',
    name: '만개 벚꽃 황금 화관', icon: '🌸', primary: '#FFE8F2', secondary: '#FF98BE', accent: '#F2BC46',
    costType: 'hidden', cost: 0, bonusPct: 38, isHidden: true,
    desc: '✨ 히든 전설 · 황금 가지에 벚꽃이 만개한 동화 속 화관'
  },
  {
    id: 'hidden_star_cape', category: 'hidden', slot: 'neck', shape: 'cape',
    name: '별빛 왕실 망토', icon: '🧣', primary: '#7A68C8', secondary: '#45368C', accent: '#FFE97D',
    costType: 'hidden', cost: 0, bonusPct: 40, isHidden: true,
    desc: '✨ 히든 전설 · 황금 별이 수놓인 셰어하우스 최고급 왕실 망토'
  },
  {
    id: 'hidden_rainbow_glasses', category: 'hidden', slot: 'glasses', shape: 'star',
    name: '프리즘 스타 안경', icon: '🌟', primary: '#F5B83D', secondary: 'rgba(180,225,255,0.58)', accent: '#FF9AD5',
    costType: 'hidden', cost: 0, bonusPct: 42, isHidden: true,
    desc: '✨ 히든 전설 · 무지개빛이 반사되는 별 모양 프리즘 안경'
  }
];

// ===== v74: 등급(Rarity Tier) · 지수 가격 커브 =====
export const RARITY_INFO = {
  common:    { label: '일반', order: 1 },
  rare:      { label: '레어', order: 2 },
  epic:      { label: '에픽', order: 3 },
  legendary: { label: '전설', order: 4 },
  hidden:    { label: '히든', order: 5 }
};

export function getRarityLabel(rarity) {
  return (RARITY_INFO[rarity] || RARITY_INFO.common).label;
}

// 카테고리 안에서의 순서(1부터)로 등급 결정
export function getFurnitureRarityByRank(rank) {
  if (rank <= 12) return 'common';
  if (rank <= 24) return 'rare';
  if (rank <= 33) return 'epic';
  return 'legendary';
}
export function getCostumeRarityByRank(rank) {
  if (rank <= 8) return 'common';
  if (rank <= 18) return 'rare';
  if (rank <= 26) return 'epic';
  return 'legendary';
}

// 등급 구간 안에서 rank가 올라갈수록 가격이 지수적으로 뛰는 커브: min * (max/min)^t
function rarityCurve(min, max, t) {
  const k = Math.max(0, Math.min(1, t));
  return min * Math.pow(max / min, k);
}

// 한눈에 읽히는 단위로 반올림
function roundJellyPrice(v) {
  if (v >= 100000) return Math.round(v / 10000) * 10000;
  if (v >= 10000) return Math.round(v / 1000) * 1000;
  if (v >= 1000) return Math.round(v / 100) * 100;
  if (v >= 100) return Math.round(v / 10) * 10;
  return Math.round(v);
}
function roundStarPrice(v) {
  if (v >= 1000) return Math.round(v / 10) * 10;
  if (v >= 100) return Math.round(v / 5) * 5;
  return Math.round(v);
}

// 등급별 가격 구간 [min, max]
const FURNITURE_JELLY_RANGE = {
  common: [300, 5000],
  rare: [8000, 45000],
  epic: [70000, 320000],
  legendary: [500000, 1500000]
};
const FURNITURE_STAR_RANGE = { legendary: [80, 500] };
const COSTUME_JELLY_RANGE = {
  common: [300, 3500],
  rare: [6000, 28000],
  epic: [45000, 140000],
  legendary: [200000, 450000]
};
const COSTUME_STAR_RANGE = {
  common: [25, 60],
  rare: [80, 200],
  epic: [260, 650],
  legendary: [400, 1200]
};

// 의상: 기존 costType(jelly/stars) 방향은 유지하되 전설은 젤리 + 별 동시 소모
function priceCostume(costType, rarity, rank) {
  let t = 0;
  if (rarity === 'common') t = (rank - 1) / 7;
  else if (rarity === 'rare') t = (rank - 9) / 9;
  else if (rarity === 'epic') t = (rank - 19) / 7;
  else t = (rank - 27) / 5;
  if (rarity === 'legendary') {
    const jellyCost = roundJellyPrice(rarityCurve(COSTUME_JELLY_RANGE.legendary[0], COSTUME_JELLY_RANGE.legendary[1], t));
    const starCost = roundStarPrice(rarityCurve(COSTUME_STAR_RANGE.legendary[0], COSTUME_STAR_RANGE.legendary[1], t));
    return { jellyCost, starCost };
  }
  if (costType === 'stars') {
    const [mn, mx] = COSTUME_STAR_RANGE[rarity];
    return { jellyCost: 0, starCost: roundStarPrice(rarityCurve(mn, mx, t)) };
  }
  const [mn, mx] = COSTUME_JELLY_RANGE[rarity];
  return { jellyCost: roundJellyPrice(rarityCurve(mn, mx, t)), starCost: 0 };
}

// 방 가구: 무료 기본 아이템(cost === 0)은 0 유지, 전설은 젤리 + 별 동시 소모
function priceFurniture(baseCost, rarity, rank) {
  if (baseCost === 0) return { jellyCost: 0, starCost: 0 };
  let t = 0;
  if (rarity === 'common') t = (rank - 2) / 10;
  else if (rarity === 'rare') t = (rank - 13) / 11;
  else if (rarity === 'epic') t = (rank - 25) / 8;
  else t = (rank - 34) / 6;
  const [jmn, jmx] = FURNITURE_JELLY_RANGE[rarity];
  const jellyCost = roundJellyPrice(rarityCurve(jmn, jmx, t));
  const starCost = rarity === 'legendary'
    ? roundStarPrice(rarityCurve(FURNITURE_STAR_RANGE.legendary[0], FURNITURE_STAR_RANGE.legendary[1], t))
    : 0;
  return { jellyCost, starCost };
}

function categoryToSlot(cat) {
  if (cat === 'ribbon') return 'ribbon';
  if (cat === 'flower') return 'flower';
  if (cat === 'glasses') return 'glasses';
  if (cat === 'neck') return 'neck';
  if (cat === 'aura') return 'aura';
  return 'hat';
}

const costumeRanks = {};
export const COSTUMES = [
  {
    id: 'none', category: 'all', slot: 'none', shape: 'none',
    name: '기본 모습', icon: '🐱', primary: '#FFF', secondary: '#EEE', accent: '#DDD',
    costType: 'jelly', cost: 0, rarity: 'common', jellyCost: 0, starCost: 0, bonusPct: 0, desc: '자연스러운 그대로의 모습'
  },
  ...RAW_COSTUMES.map(([id, category, shape, name, icon, primary, secondary, accent, costType, cost, bonusPct, desc]) => {
    costumeRanks[category] = (costumeRanks[category] || 0) + 1;
    const rank = costumeRanks[category];
    const rarity = getCostumeRarityByRank(rank);
    const { jellyCost, starCost } = priceCostume(costType, rarity, rank);
    return {
      id, category, slot: categoryToSlot(category), shape, name, icon, primary, secondary, accent,
      costType, cost: jellyCost || starCost, rarity, jellyCost, starCost, bonusPct, desc
    };
  }),
  ...HIDDEN_COSTUMES.map(c => ({ ...c, rarity: 'hidden', jellyCost: 0, starCost: 0 }))
];

// ===== 하우스 가구 · 인테리어 246종 (6 카테고리 × 40종 + 히든 전설 6종!) =====
export const FURNITURE_CATEGORIES = [
  { id: 'wallpaper', label: '벽지·테마', icon: '🎨' },
  { id: 'window', label: '창문·커튼', icon: '🪟' },
  { id: 'cattower', label: '캣타워·집', icon: '🏠' },
  { id: 'rug', label: '러그·쿠션', icon: '🧶' },
  { id: 'plant', label: '화분·조명', icon: '🌷' },
  { id: 'prop', label: '작은 소품', icon: '☕' }
];

// [id, category, name, icon, previewColor, cost(원본 기준 · 0이면 무료 유지), jellyPerSec, desc, visual]
//   v74: 실제 가격은 등급·순서 기반 지수 커브로 priceFurniture()에서 jellyCost/starCost를 산출한다.
const RAW_FURNITURE = [
  // 1. 벽지 · 테마 (40종)
  ['wall_cream', 'wallpaper', '크림 버터 다락방', '🧈', '#FFF3E4', 0, 0, '포근하고 아늑한 기본 크림 톤 벽지', ''],
  ['wall_peach', 'wallpaper', '복숭아 꽃무늬 벽지', '🍑', '#FFE4DC', 320, 0.9, '잔잔한 살구빛 도트와 작은 꽃무늬', 'rgba(255,190,175,0.14)'],
  ['wall_mint', 'wallpaper', '세이지 민트 코티지', '🌿', '#E1F2E8', 680, 1.8, '산뜻하고 편안한 파스텔 민트 스트라이프', 'rgba(170,230,198,0.15)'],
  ['wall_lavender', 'wallpaper', '라벤더 별빛 벽지', '💜', '#ECE4F8', 1150, 2.8, '몽글몽글 꿈꾸는 듯한 연보라 별 패턴', 'rgba(195,175,240,0.16)'],
  ['wall_strawberry', 'wallpaper', '딸기우유 체크 벽지', '🍓', '#FFE6EE', 1480, 3.3, '달콤한 딸기크림 파스텔 깅엄 체크', 'rgba(255,175,205,0.16)'],
  ['wall_lemon', 'wallpaper', '레몬 셔벗 벽지', '🍋', '#FFF6CC', 1820, 3.9, '상큼하게 방을 밝혀주는 노란빛 벽지', 'rgba(255,232,140,0.14)'],
  ['wall_sakura', 'wallpaper', '벚꽃 정원 벽지', '🌸', '#FFE8F0', 2200, 4.5, '봄바람에 벚꽃이 흐드러진 수채화 벽지', 'rgba(255,185,212,0.18)'],
  ['wall_forest', 'wallpaper', '초록 숲속 코티지', '🌲', '#D8EFE0', 2600, 5.1, '피톤치드 가득한 숲속 오두막 감성', 'rgba(145,210,168,0.17)'],
  ['wall_sunset', 'wallpaper', '노을 오렌지 벽지', '🌇', '#FFDCC8', 3050, 5.8, '따뜻한 저녁 노을이 스며든 코랄 톤', 'rgba(255,160,120,0.16)'],
  ['wall_midnight', 'wallpaper', '미드나잇 별밤 벽지', '🌌', '#DCE4F8', 3500, 6.4, '잔잔한 밤하늘과 작은 별자리 패턴', 'rgba(110,135,215,0.18)'],
  ['wall_vanilla', 'wallpaper', '바닐라 빈 스트라이프', '🍦', '#FAF0DC', 3950, 7.0, '부드러운 바닐라 크림 세로 줄무늬', 'rgba(245,220,175,0.13)'],
  ['wall_milktea', 'wallpaper', '얼그레이 밀크티 벽지', '🧋', '#EFE0D0', 4400, 7.6, '고급 카페처럼 차분한 밀크티 브라운', 'rgba(205,172,142,0.16)'],
  ['wall_pistachio', 'wallpaper', '피스타치오 크림 벽지', '🍈', '#E6F4D8', 4900, 8.2, '고소하고 싱그러운 연두빛 감성', 'rgba(182,222,142,0.15)'],
  ['wall_coral', 'wallpaper', '코랄 피치 수채화', '🪸', '#FFE0D8', 5400, 8.8, '사랑스러운 복숭아빛 수채화 그라데이션', 'rgba(255,168,150,0.16)'],
  ['wall_snow', 'wallpaper', '겨울 눈꽃 화이트', '❄️', '#EEF6FF', 5950, 9.4, '포근한 겨울 눈송이가 내려앉은 벽지', 'rgba(188,224,255,0.16)'],
  ['wall_rose', 'wallpaper', '장미 아틀리에 벽지', '🌹', '#FADEE6', 6500, 10.1, '빈티지 꽃무늬가 우아한 장미 아틀리에', 'rgba(235,148,175,0.17)'],
  ['wall_wood', 'wallpaper', '편백 원목 통나무벽', '🪵', '#EAD2B6', 7100, 10.8, '따뜻한 나무 향기가 느껴지는 원목 벽', 'rgba(195,148,100,0.16)'],
  ['wall_castle', 'wallpaper', '동화 속 성벽 테마', '🏰', '#F2E8F8', 7800, 11.6, '그림책 속 작은 성의 포근한 다락방', 'rgba(186,162,226,0.17)'],
  ['wall_champagne', 'wallpaper', '샴페인 골드 파스텔', '🥂', '#FFF3D4', 8600, 12.4, '은은한 금빛 펄감이 감도는 파티 벽지', 'rgba(245,210,122,0.16)'],
  ['wall_aurora', 'wallpaper', '파스텔 오로라 드림', '🌈', '#E6EEFF', 9500, 13.4, '하늘빛과 분홍빛이 섞인 꿈의 오로라', 'rgba(162,190,255,0.18)'],

  ['wall_matcha', 'wallpaper', '말차 라떼 벽지', '🍵', '#E8F7C1', 10400, 14.4, '포근한 말차빛 수채화 물결과 크림빛 도트가 어우러진 벽지', 'rgba(232,247,193,0.16)'],
  ['wall_cottoncandy', 'wallpaper', '솜사탕 구름 벽지', '🍬', '#F7DFDE', 11400, 15.4, '분홍과 하늘빛이 몽글몽글 섞인 솜사탕 구름 물결', 'rgba(247,223,222,0.16)'],
  ['wall_bluebell', 'wallpaper', '블루벨 정원 벽지', '🪻', '#F3F7E6', 12400, 16.4, '보랏빛 블루벨이 고개를 숙인 고요한 정원 감성', 'rgba(243,247,230,0.16)'],
  ['wall_apricot', 'wallpaper', '살구 크림 격자 벽지', '🍊', '#F7DCC1', 13500, 17.4, '살구빛과 아이보리 체크가 아기자기한 주방 벽지', 'rgba(247,220,193,0.16)'],
  ['wall_meadow', 'wallpaper', '들꽃 초원 벽지', '🌼', '#F7EDC1', 14700, 18.4, '하얀 들꽃과 연둣빛 풀이 흔들리는 봄 초원 벽지', 'rgba(247,237,193,0.16)'],
  ['wall_cloudnine', 'wallpaper', '구름 위 아침 벽지', '☁️', '#EDF7E6', 15900, 19.5, '파란 하늘과 뭉게구름, 부드러운 아침 햇살이 담긴 벽지', 'rgba(237,247,230,0.16)'],
  ['wall_honey', 'wallpaper', '아카시아 꿀벌 벽지', '🐝', '#F7E6C1', 17200, 20.6, '달콤한 벌집 무늬와 꼬마 꿀벌이 날아다니는 벽지', 'rgba(247,230,193,0.16)'],
  ['wall_blueberry', 'wallpaper', '블루베리 밀크 벽지', '🫐', '#CADBF7', 18600, 21.7, '은은한 블루베리빛 물결과 우유빛 도트가 포근한 벽지', 'rgba(202,219,247,0.16)'],
  ['wall_clover', 'wallpaper', '네잎클로버 벽지', '🍀', '#EEF7CD', 20100, 22.8, '행운을 부르는 민트빛 네잎클로버가 가득한 벽지', 'rgba(238,247,205,0.16)'],
  ['wall_ocean', 'wallpaper', '바다 유리 벽지', '🌊', '#CAF7ED', 21700, 24.0, '유리처럼 맑은 아쿠아빛 물결과 기포가 반짝이는 벽지', 'rgba(202,247,237,0.16)'],
  ['wall_pearl', 'wallpaper', '진주조개 벽지', '🐚', '#F7E6DB', 23400, 25.2, '진주빛 파스텔 그라데이션과 작은 조개껍질 무늬', 'rgba(247,230,219,0.16)'],
  ['wall_autumn', 'wallpaper', '가을 단풍 숲 벽지', '🍁', '#F7DAC1', 25200, 26.4, '주황빛 단풍잎이 살랑살랑 흩날리는 가을 숲 감성', 'rgba(247,218,193,0.16)'],
  ['wall_knit', 'wallpaper', '포근 니트 벽지', '🧶', '#F7DFC1', 27100, 27.6, '크림빛 케이블 니트 조직이 입체적으로 느껴지는 벽지', 'rgba(247,223,193,0.16)'],
  ['wall_sunroom', 'wallpaper', '햇살 온실 벽지', '🌞', '#F7F3C1', 29200, 28.9, '연두빛 식물 잎과 따스한 햇살이 스며드는 온실 감성', 'rgba(247,243,193,0.16)'],
  ['wall_cafe', 'wallpaper', '카페 테라스 벽지', '☕', '#F7E2C9', 31400, 30.2, '크림빛 차양 줄무늬와 커피 향이 어우러진 카페 무드', 'rgba(247,226,201,0.16)'],
  ['wall_marble', 'wallpaper', '크림 대리석 벽지', '🏛️', '#F7EACF', 33800, 31.5, '우아한 크림빛 대리석 결에 금빛 물결이 흐르는 벽지', 'rgba(247,234,207,0.16)'],
  ['wall_starrydance', 'wallpaper', '별똥별 밤하늘 벽지', '🌠', '#C1D7F7', 36300, 32.9, '쏟아지는 별똥별과 은은한 별빛이 흐르는 밤하늘 벽지', 'rgba(193,215,247,0.16)'],
  ['wall_lullaby', 'wallpaper', '자장가 달님 벽지', '🌙', '#F7E0D9', 39000, 34.3, '초승달과 매달린 별 모빌이 속삭이는 자장가 벽지', 'rgba(247,224,217,0.16)'],
  ['wall_cinnamon', 'wallpaper', '시나몬 롤 벽지', '🥮', '#F7DEC1', 41900, 35.8, '달콤한 시나몬 크림 소용돌이 무늬의 베이커리 감성', 'rgba(247,222,193,0.16)'],
  ['wall_hydrangea', 'wallpaper', '수국 화원 벽지', '🪷', '#F7F6E4', 45000, 37.4, '파스텔빛 수국 꽃송이가 풍성하게 피어난 화원 벽지', 'rgba(247,246,228,0.16)'],

  // 2. 창문 · 커튼 (40종)
  ['win_basic', 'window', '원목 격자 창문', '🪟', '#E4C3A2', 0, 0, '햇살이 스며드는 따뜻한 나무 창문', ''],
  ['win_lace', 'window', '레이스 리본 커튼', '🎀', '#FFD6E0', 420, 1.2, '살랑살랑 흔들리는 핑크 리본 레이스', 'ribbon'],
  ['win_arch', 'window', '동화 아치형 창문', '🏛️', '#FCE3B4', 820, 2.0, '그림책 속 다락방 같은 둥근 아치 창', 'sun'],
  ['win_flower', 'window', '꽃덩굴 온실 창문', '🌿', '#CBE8D0', 1280, 2.9, '창틀에 작은 꽃과 잎이 감긴 정원 창', 'vine'],
  ['win_chiffon', 'window', '화이트 쉬폰 커튼', '☁️', '#FAF6F0', 1650, 3.6, '바람에 흩날리는 순백 린넨 쉬폰', 'sun'],
  ['win_gingham', 'window', '피크닉 깅엄 커튼', '🧺', '#FFE2D8', 2050, 4.2, '아기자기한 살구빛 체크 주방 커튼', 'ribbon'],
  ['win_starlight', 'window', '별빛 쉬어 커튼', '⭐', '#ECE2FA', 2500, 4.9, '작은 금별이 박힌 반짝 커튼', 'stars'],
  ['win_stained', 'window', '스테인드글라스 창', '🎨', '#DDF0FF', 2950, 5.6, '무지개빛 햇살이 떨어지는 유리 창문', 'stars'],
  ['win_sakura', 'window', '벚꽃 창틀 커튼', '🌸', '#FFE0EC', 3400, 6.2, '창가 너머 벚꽃이 피어난 봄 창문', 'vine'],
  ['win_french', 'window', '프렌치 발코니 창', '🥐', '#F5E6D4', 3900, 6.9, '유럽 시골 마을 감성 프렌치 도어', 'sun'],
  ['win_velvet', 'window', '로즈 벨벳 드레이프', '🌹', '#F2C4D4', 4400, 7.5, '포근하고 우아한 장미빛 벨벳 커튼', 'ribbon'],
  ['win_blind', 'window', '원목 햇살 블라인드', '☀️', '#F2DCBA', 4900, 8.2, '따뜻한 햇살 줄무늬가 드는 우드 블라인드', 'sun'],
  ['win_ivy', 'window', '아이비 가랜드 창', '🍃', '#D2EDD6', 5450, 8.9, '초록 아이비 덩굴이 드리운 창틀', 'vine'],
  ['win_dreamcatcher', 'window', '달빛 드림캐처 창', '🌙', '#E5DEFA', 6050, 9.6, '좋은 꿈만 모아주는 깃털 드림캐처', 'stars'],
  ['win_pompom', 'window', '파스텔 폼폼 커튼', '🧶', '#FFF0D8', 6650, 10.3, '알록달록 솜방울이 달린 귀여운 커튼', 'ribbon'],
  ['win_macrame', 'window', '마크라메 뜨개 커튼', '🪢', '#F6ECD8', 7250, 11.0, '정성스레 엮은 보헤미안 매듭 커튼', 'sun'],
  ['win_sunflower', 'window', '해바라기 햇살 창가', '🌻', '#FFF0A8', 7900, 11.8, '창틀에 해바라기가 활짝 핀 창문', 'vine'],
  ['win_camellia', 'window', '동백꽃 한옥 창살', '🌺', '#FFD6DC', 8600, 12.6, '아기자기한 꽃살무늬 전통 창문', 'vine'],
  ['win_raindrop', 'window', '빗방울 감성 유리창', '💧', '#D8ECFA', 9300, 13.4, '촉촉한 빗방울과 운치 있는 창문', 'stars'],
  ['win_canopy', 'window', '로열 프린세스 캐노피', '👑', '#FFE8F5', 10200, 14.4, '황금 술 장식이 달린 공주님 커튼', 'stars'],

  ['win_round', 'window', '다락방 원형 창문', '⭕', '#F7D9C1', 11100, 15.4, '동글동글한 원형 틀에 순백 커튼이 걸린 다락방 창', 'sun'],
  ['win_bay', 'window', '꽃쿠션 베이 창가', '🪴', '#F7DCC1', 12100, 16.5, '푹신한 방석과 꽃쿠션이 놓인 아늑한 베이 창가', 'vine'],
  ['win_cross', 'window', '지중해 블루 창살', '💙', '#F5F7E6', 13100, 17.6, '새하얀 창틀과 파스텔 블루 덧문이 산뜻한 창', 'sun'],
  ['win_heart', 'window', '하트 리본 창', '💗', '#F7D7C1', 14200, 18.7, '분홍 하트 발란스 커튼이 사랑스러운 창', 'ribbon'],
  ['win_stripe', 'window', '민트 스트라이프 커튼', '🎐', '#F7DCC1', 15400, 19.8, '민트빛 줄무늬 카페 커튼이 달린 산뜻한 창', 'ribbon'],
  ['win_bamboo', 'window', '대나무 발 블라인드', '🎋', '#F7DBC1', 16600, 20.9, '사각사각 대나무 발이 반쯤 내려진 고즈넉한 창', 'vine'],
  ['win_cloud', 'window', '구름 모양 창', '☁️', '#F7DAC1', 17900, 22.1, '구름 모양 나무 창틀에 순백 커튼이 어우러진 창', 'sun'],
  ['win_rainbow', 'window', '무지개 커튼 창', '🌈', '#F7D9C1', 19300, 23.3, '파스텔 무지개 줄무늬 커튼이 환하게 걸린 창', 'stars'],
  ['win_frost', 'window', '서리 눈꽃 창', '❄️', '#F7D9C1', 20800, 24.5, '유리창에 성에꽃이 피어난 포근한 겨울 창', 'stars'],
  ['win_seaside', 'window', '바다 보이는 창', '🌊', '#F7DAC1', 22400, 25.7, '잔잔한 파스텔 바다가 내다보이는 조개 장식 창가', 'sun'],
  ['win_fairy', 'window', '요정 전구 창', '✨', '#F7DCC1', 24100, 27.0, '따뜻한 꼬마전구가 커튼을 따라 반짝이는 창', 'stars'],
  ['win_scallop', 'window', '스캘럽 물결 커튼', '🫧', '#F7DAC1', 25900, 28.3, '물결 모양 단이 귀여운 크림빛 스캘럽 커튼 창', 'ribbon'],
  ['win_herb', 'window', '허브 창가 정원', '🌿', '#F7E0C1', 27800, 29.6, '바질·민트 허브 화분이 창턱에 나란히 놓인 창', 'vine'],
  ['win_tea', 'window', '찻잔 창가', '☕', '#F7DDC1', 29800, 31.0, '따끈한 찻잔과 쿠키가 창턱에 놓인 오후의 창', 'sun'],
  ['win_butterfly', 'window', '나비 자수 커튼', '🦋', '#F7DDC1', 32000, 32.4, '작은 나비가 수놓아진 크림빛 린넨 커튼 창', 'vine'],
  ['win_cat', 'window', '고양이 모양 창', '🐱', '#F7DAC1', 34300, 33.9, '고양이 귀가 달린 창틀과 푹신한 창턱 방석', 'sun'],
  ['win_prism', 'window', '프리즘 무지개 창', '🔮', '#F7DAC1', 36700, 35.4, '수정 프리즘이 햇살을 무지개빛으로 흩뿌리는 창', 'stars'],
  ['win_bird', 'window', '새집 창가', '🐦', '#F7DDC1', 39300, 37.0, '작은 나무 새집과 아기 새들이 찾아오는 봄 창가', 'vine'],
  ['win_firefly', 'window', '반딧불 여름밤 창', '🌌', '#F7DAC1', 42100, 38.6, '여름밤 창밖으로 금빛 반딧불이가 반짝이는 창', 'stars'],
  ['win_wreath', 'window', '크리스마스 리스 창', '🎄', '#F7D9C1', 45100, 40.3, '초록 리스와 빨간 리본이 걸린 포근한 겨울 창', 'vine'],

  // 3. 캣타워 · 숨숨집 (40종)
  ['tower_box', 'cattower', '포근한 종이상자 집', '📦', '#E6C29F', 0, 0, '고양이들이 제일 사랑하는 택배 상자', ''],
  ['tower_wood', 'cattower', '원목 미니 캣타워', '🪵', '#DFB68C', 560, 1.5, '스크래처와 푹신한 해먹이 달린 캣타워', ''],
  ['tower_berry', 'cattower', '딸기 크림 숨숨집', '🍓', '#FFB7C5', 1050, 2.4, '달콤한 딸기 모양의 폭신한 패브릭 집', ''],
  ['tower_cloud', 'cattower', '구름 2단 캣타워', '☁️', '#D8ECFF', 1580, 3.4, '하늘 구름 발판과 별 장식이 달린 타워', ''],
  ['tower_sakura', 'cattower', '벚꽃 나무 캣트리', '🌸', '#FFD8E6', 2100, 4.3, '분홍 꽃가지가 핀 동화 속 캣트리', ''],
  ['tower_cheese', 'cattower', '치즈 구멍 숨숨집', '🧀', '#FFE994', 2550, 5.0, '모찌가 제일 좋아하는 노란 치즈집', ''],
  ['tower_bread', 'cattower', '식빵 폭신 침대', '🍞', '#F5D6B2', 3000, 5.7, '갓 구운 토스트 모양의 말랑 침대', ''],
  ['tower_donut', 'cattower', '딸기 도넛 터널', '🍩', '#FFD2DE', 3500, 6.4, '글레이즈가 발린 푹신 도넛 터널', ''],
  ['tower_mushroom', 'cattower', '숲속 버섯 오두막', '🍄', '#FFC2B8', 4050, 7.2, '빨간 갓이 귀여운 요정 버섯집', ''],
  ['tower_macaron', 'cattower', '마카롱 3단 타워', '🎂', '#F8DCF4', 4600, 7.9, '파스텔 마카롱이 쌓인 디저트 타워', ''],
  ['tower_honey', 'cattower', '꿀단지 캣하우스', '🍯', '#FFE49E', 5200, 8.6, '달콤한 꿀이 흐르는 항아리 숨숨집', ''],
  ['tower_melon', 'cattower', '여름 수박 숨숨집', '🍉', '#C8F0D2', 5800, 9.3, '시원한 수박 반 통 모양 쿠션집', ''],
  ['tower_pumpkin', 'cattower', '단호박 마차 침대', '🎃', '#FFD4A3', 6400, 10.1, '신데렐라 동화 같은 호박 마차집', ''],
  ['tower_observatory', 'cattower', '별빛 천문대 타워', '🔭', '#DCE4FA', 7050, 10.9, '투명 우주선 캡슐이 달린 캣타워', ''],
  ['tower_teacup', 'cattower', '도자기 티컵 침대', '☕', '#FFF2E0', 7700, 11.7, '꽃무늬 찻잔 속에 쏙 들어가는 침대', ''],
  ['tower_tent', 'cattower', '인디언 미니 텐트', '⛺', '#F5E5CC', 8400, 12.5, '가랜드가 달린 아늑한 실내 텐트', ''],
  ['tower_hammock', 'cattower', '라탄 해먹 캣타워', '🌴', '#EBD3B0', 9100, 13.3, '흔들흔들 낮잠 자기 좋은 라탄 해먹', ''],
  ['tower_castle', 'cattower', '동화 성 캣타워', '🏰', '#EADCF8', 9850, 14.2, '뾰족 지붕이 멋진 공주님 성 타워', ''],
  ['tower_shell', 'cattower', '진주 조개 침대', '🐚', '#FFEAF2', 10700, 15.1, '인어공주처럼 포근한 핑크 조개 침대', ''],
  ['tower_palace', 'cattower', '황금 궁전 3단 타워', '👑', '#FFF0B8', 11800, 16.2, '8마리 모두가 쉬는 최고급 궁전 타워', ''],

  ['tower_icecream', 'cattower', '아이스크림 스쿱 타워', '🍦', '#F7D9C1', 12800, 17.3, '파스텔 아이스크림 스쿱이 층층이 쌓인 와플 콘 캣타워', ''],
  ['tower_pudding', 'cattower', '몽글 푸딩 숨숨집', '🍮', '#F7DBC1', 13900, 18.5, '카라멜 푸딩 모양의 말랑말랑한 숨숨집', ''],
  ['tower_cupcake', 'cattower', '컵케이크 캣타워', '🧁', '#F7D8C1', 15000, 19.7, '파스텔 크림이 소용돌이친 컵케이크 모양 타워', ''],
  ['tower_cookie', 'cattower', '쿠키 하우스', '🍪', '#F7DBC1', 16200, 20.9, '초코칩 쿠키 두 장 사이에 크림이 든 달콤한 집', ''],
  ['tower_teapot', 'cattower', '주전자 티타임 하우스', '🫖', '#F7D8C1', 17500, 22.2, '동그란 파스텔 주전자 속에 쏙 들어가는 숨숨집', ''],
  ['tower_book', 'cattower', '동화책 책더미 타워', '📚', '#F7DBC1', 18900, 23.5, '그림책이 층층이 쌓여 해먹이 달린 아늑한 타워', ''],
  ['tower_train', 'cattower', '꼬마 기차 캣타워', '🚂', '#F7DBC1', 20300, 24.8, '파스텔 장난감 기차 터널이 연결된 캣타워', ''],
  ['tower_carousel', 'cattower', '회전목마 캣타워', '🎠', '#F7DAC1', 21800, 26.2, '파스텔 말들이 도는 회전목마 모양 타워', ''],
  ['tower_apple', 'cattower', '사과나무 캣타워', '🍎', '#F7DEC1', 23400, 27.6, '빨간 사과가 열린 나무 위 작은 트리하우스', ''],
  ['tower_igloo', 'cattower', '이글루 숨숨집', '🧊', '#D4EDF7', 25100, 29.0, '하늘빛 얼음 벽돌로 쌓은 포근한 이글루', ''],
  ['tower_lantern', 'cattower', '꽃등 캣타워', '🏮', '#F7DAC1', 26900, 30.5, '파스텔 종이등이 매달린 나무 스탠드 캣타워', ''],
  ['tower_gazebo', 'cattower', '정원 가제보 타워', '⛲', '#F7DAC1', 28800, 32.0, '커튼이 드리운 작은 정자 모양의 낭만 타워', ''],
  ['tower_rainbow', 'cattower', '무지개 아치 타워', '🌈', '#F7D9C1', 30800, 33.6, '무지개 터널과 구름 발판이 이어진 캣타워', ''],
  ['tower_cherry', 'cattower', '체리 듀오 하우스', '🍒', '#F7D1C1', 32900, 35.2, '두 알 체리가 나란히 달린 쌍둥이 숨숨집', ''],
  ['tower_peach', 'cattower', '복숭아 솜털 숨숨집', '🍑', '#F7D1C1', 35100, 36.9, '복숭아 솜털처럼 폭신한 분홍 숨숨집', ''],
  ['tower_circus', 'cattower', '서커스 천막 타워', '🎪', '#F7D7C1', 37500, 38.6, '줄무늬 천막 지붕과 깃발이 달린 서커스 타워', ''],
  ['tower_pinwheel', 'cattower', '바람개비 캣타워', '🎡', '#F7DBC1', 40000, 40.4, '알록달록 바람개비가 달린 장난감 같은 타워', ''],
  ['tower_letter', 'cattower', '우체통 숨숨집', '📮', '#F7CBC1', 42700, 42.2, '빨간 우체통 속에 쏙 들어가는 귀여운 숨숨집', ''],
  ['tower_boat', 'cattower', '돛단배 침대', '⛵', '#F7DBC1', 45500, 44.1, '하얀 돛과 밧줄 사다리가 달린 항해 침대', ''],
  ['tower_planet', 'cattower', '행성 궤도 타워', '🪐', '#F7D9C1', 48500, 46.1, '분홍 행성 숨숨집과 고리 해먹이 달린 우주 타워', ''],

  // 4. 러그 · 쿠션 (40종)
  ['rug_none', 'rug', '원목 마루 그대로', '🪵', '#E9C9A6', 0, 0, '따뜻한 결이 살아있는 기본 마루 바닥', ''],
  ['rug_knit', 'rug', '손뜨개 동그란 러그', '🧶', '#FFF0D6', 280, 0.8, '한 땀 한 땀 정성스레 뜬 크림 러그', ''],
  ['rug_paw', 'rug', '발바닥 폭신 러그', '🐾', '#FFDCE5', 620, 1.6, '핑크 젤리가 포인트인 극세사 러그', ''],
  ['rug_flower', 'rug', '데이지 꽃밭 러그', '🌼', '#FFF5B8', 1020, 2.4, '방 안에 작은 봄을 데려오는 꽃 러그', ''],
  ['rug_quilt', 'rug', '딸기 패치워크 퀼트', '🍓', '#FFE4EC', 1400, 3.1, '아기자기한 조각천을 이어 만든 퀼트', ''],
  ['rug_cloud', 'rug', '구름 몽실 극세사', '☁️', '#EAF4FF', 1780, 3.8, '발이 푹 빠지는 새하얀 구름 러그', ''],
  ['rug_rainbow', 'rug', '무지개 파스텔 러그', '🌈', '#FFEBF2', 2180, 4.4, '파스텔 무지개가 반원으로 그려진 러그', ''],
  ['rug_picnic', 'rug', '피크닉 체크 매트', '🧺', '#FFE2D4', 2600, 5.1, '언제든 소풍 기분 나는 체크 매트', ''],
  ['rug_bear', 'rug', '곰돌이 얼굴 러그', '🐻', '#F2DAC2', 3050, 5.8, '포근한 갈색 곰돌이 모양 러그', ''],
  ['rug_sunflower', 'rug', '해바라기 원형 러그', '🌻', '#FFF0A0', 3500, 6.5, '활짝 핀 해바라기 꽃잎 러그', ''],
  ['rug_sakura', 'rug', '벚꽃 잎 대형 러그', '🌸', '#FFE0EC', 4000, 7.1, '분홍 꽃잎 모양의 부드러운 러그', ''],
  ['rug_zodiac', 'rug', '별자리 원형 카페트', '✨', '#E4E0FA', 4500, 7.8, '금빛 별자리가 수놓인 밤하늘 러그', ''],
  ['rug_persian', 'rug', '라벤더 빈티지 러그', '💜', '#EBE0F8', 5050, 8.5, '우아한 문양이 돋보이는 보라 카페트', ''],
  ['rug_lemon', 'rug', '상큼 레몬 조각 러그', '🍋', '#FFF7B8', 5600, 9.2, '반달 모양 상큼한 레몬 러그', ''],
  ['rug_croissant', 'rug', '크루아상 대형 쿠션', '🥐', '#F8DFC0', 6200, 9.9, '고소한 빵 모양의 폭신한 낮잠 쿠션', ''],
  ['rug_donut', 'rug', '초코 도넛 방석 세트', '🍩', '#EED4C2', 6800, 10.6, '냥이들이 쏙 앉는 도넛 방석 3종', ''],
  ['rug_macaron', 'rug', '마카롱 쿠션 모음', '🧁', '#FFE8F4', 7450, 11.4, '알록달록 파스텔 마카롱 방석 세트', ''],
  ['rug_velvet', 'rug', '로열 벨벳 왕방석', '👑', '#F8D4E0', 8150, 12.2, '금빛 태슬이 달린 공주님 벨벳 방석', ''],
  ['rug_cotton', 'rug', '솜사탕 파스텔 러그', '🍭', '#F0E8FF', 8900, 13.0, '달콤한 솜사탕 빛깔의 폭신 카페트', ''],
  ['rug_moonlace', 'rug', '달빛 자수 레이스 러그', '🌙', '#FFF8E2', 9700, 13.9, '초승달 자수가 빛나는 고급 레이스 러그', ''],

  ['rug_clover', 'rug', '네잎클로버 행운 러그', '🍀', '#EFF7C1', 10500, 14.7, '행운을 빌어주는 네잎클로버 무늬 러그', ''],
  ['rug_peach', 'rug', '복숭아 몽글 러그', '🍑', '#F7CFC1', 11350, 15.6, '복숭아 빛깔이 몽글몽글한 과일 모양 러그', ''],
  ['rug_heart', 'rug', '하트 털뭉치 러그', '💗', '#F7CBC1', 12250, 16.5, '폭신폭신한 분홍 하트 모양 털 러그', ''],
  ['rug_cookie', 'rug', '초코칩 쿠키 러그', '🍪', '#F7DCC1', 13150, 17.4, '갓 구운 쿠키처럼 고소한 동글 러그', ''],
  ['rug_watermelon', 'rug', '수박 화채 러그', '🍉', '#F7CBC1', 14100, 18.3, '여름 냄새 솔솔 나는 수박 조각 러그', ''],
  ['rug_avocado', 'rug', '아보카도 반달 러그', '🥑', '#F7EDC1', 15100, 19.3, '초록빛 반으로 자른 아보카도 러그', ''],
  ['rug_bunny', 'rug', '토끼 얼굴 몽실 러그', '🐰', '#F7D7C3', 16150, 20.3, '긴 귀가 쫑긋한 하얀 토끼 얼굴 러그', ''],
  ['rug_cherry', 'rug', '앵두 체리 쿠션', '🍒', '#F7C1C1', 17200, 21.3, '빨간 체리 두 알이 나란히 붙은 쿠션', ''],
  ['rug_fish', 'rug', '물고기 잡는 쿠션', '🐟', '#E6F7F1', 18300, 22.4, '냥이들이 제일 좋아하는 생선 모양 쿠션', ''],
  ['rug_fox', 'rug', '여우 꼬리 러그', '🦊', '#F7D5C1', 19450, 23.5, '끝이 하얀 주황빛 여우 꼬리 러그', ''],
  ['rug_maple', 'rug', '단풍잎 가을 러그', '🍁', '#F7D6C1', 20650, 24.6, '가을 정취가 물씬 나는 빨간 단풍잎 러그', ''],
  ['rug_acorn', 'rug', '도토리 포근 쿠션', '🌰', '#F7D9C1', 21900, 25.8, '뜨개 모자가 달린 도토리 모양 쿠션', ''],
  ['rug_pudding', 'rug', '카라멜 푸딩 방석', '🍮', '#F7DBC1', 23200, 27.0, '탱글탱글 카라멜 푸딩 모양 방석', ''],
  ['rug_snowman', 'rug', '눈사람 눈밭 러그', '⛄', '#F7D5C7', 24550, 28.3, '목도리를 두른 하얀 눈사람 러그', ''],
  ['rug_tulip', 'rug', '튤립 화단 러그', '🌷', '#F7E7C1', 25950, 29.6, '알록달록 튤립이 피어난 꽃밭 러그', ''],
  ['rug_sushi', 'rug', '연어 초밥 쿠션', '🍣', '#F7D2C1', 27400, 31.0, '밥알까지 폭신한 연어 초밥 모양 쿠션', ''],
  ['rug_sheep', 'rug', '몽글 양털 쿠션', '🐑', '#F7D9C3', 28900, 32.4, '구름처럼 몽글몽글한 아기 양 쿠션', ''],
  ['rug_penguin', 'rug', '펭귄 배꼽 쿠션', '🐧', '#F7F1E6', 30450, 33.9, '뒹굴뒹굴 놀기 좋은 통통 펭귄 쿠션', ''],
  ['rug_star', 'rug', '별똥별 소원 러그', '🌠', '#F7E2C1', 32100, 35.4, '소원을 담은 노란 별똥별 러그', ''],
  ['rug_swan', 'rug', '백조 깃털 러그', '🦢', '#F7DDCB', 33800, 37.0, '우아한 백조 날개를 닮은 폭신 러그', ''],

  // 5. 화분 · 조명 (40종)
  ['plant_none', 'plant', '깔끔한 코너', '✨', '#F3E5D8', 0, 0, '여백의 미가 있는 심플한 공간', ''],
  ['plant_tulip', 'plant', '노란 튤립 화분', '🌷', '#FFE58A', 480, 1.3, '보기만 해도 기분 좋아지는 봉오리 화분', 'glow'],
  ['plant_lamp', 'plant', '달빛 스탠드 조명', '🌙', '#FFF1B8', 940, 2.2, '밤에도 은은하게 방을 밝혀주는 무드등', 'lights'],
  ['plant_fairy', 'plant', '반짝이 전구 & 화분', '💡', '#C5E6C7', 1420, 3.2, '초록 잎사귀와 따뜻한 꼬마전구 장식', 'lights'],
  ['plant_monstera', 'plant', '몬스테라 큰 화분', '🪴', '#CBE8CE', 1850, 4.0, '싱그러운 넓은 잎의 인테리어 화분', ''],
  ['plant_sakura', 'plant', '미니 벚꽃 분재', '🌸', '#FFE0EC', 2300, 4.7, '실내에서 감상하는 작은 벚꽃 나무', 'lights'],
  ['plant_cactus', 'plant', '꽃핀 미니 선인장', '🌵', '#D2EED6', 2750, 5.4, '분홍 꽃이 톡 핀 동글 선인장 화분', ''],
  ['plant_lavender', 'plant', '향기 라벤더 화분', '💜', '#E6DCF8', 3200, 6.0, '숙면을 도와주는 은은한 라벤더 화분', ''],
  ['plant_sunflower', 'plant', '해바라기 유리 화병', '🌻', '#FFF0A8', 3700, 6.7, '햇살이 가득 담긴 해바라기 꽃병', ''],
  ['plant_rose', 'plant', '미니 장미 덤불 화분', '🌹', '#FAD6E0', 4200, 7.4, '빨간 꽃봉오리가 송글송글 맺힌 화분', ''],
  ['plant_mushroom', 'plant', '요정 버섯 무드등', '🍄', '#FFE2D8', 4750, 8.1, '은은한 주황빛이 도는 버섯 램프', 'lights'],
  ['plant_projector', 'plant', '별빛 은하수 조명', '🌌', '#DDE4FA', 5300, 8.8, '천장에 작은 별들을 띄우는 무드등', 'lights'],
  ['plant_neoncat', 'plant', '냥이 핑크 네온등', '🐱', '#FFE0EC', 5900, 9.5, '귀여운 고양이 얼굴 모양 파스텔 네온', 'lights'],
  ['plant_candle', 'plant', '바닐라 캔들 워머', '🕯️', '#FFF0D6', 6500, 10.3, '따스한 바닐라 향이 퍼지는 워머등', 'lights'],
  ['plant_stained', 'plant', '티파니 꽃 램프', '🌺', '#F8DFEA', 7150, 11.1, '알록달록 유리 조각 꽃 스탠드', 'lights'],
  ['plant_lantern', 'plant', '파스텔 종이 랜턴', '🏮', '#FFEAD4', 7800, 11.9, '둥실 떠있는 따뜻한 축제 랜턴', 'lights'],
  ['plant_chandelier', 'plant', '크리스탈 미니 샹들리에', '💎', '#EAF4FF', 8500, 12.7, '영롱하게 빛나는 유리 구슬 샹들리에', 'lights'],
  ['plant_firefly', 'plant', '반딧불이 유리병', '✨', '#FFF5C4', 9250, 13.5, '황금 반딧불이가 반짝이는 마법 유리병', 'lights'],
  ['plant_snowtree', 'plant', '화이트 눈꽃 트리', '🎄', '#E4F4F0', 10050, 14.4, '사계절 내내 반짝이는 꼬마전구 트리', 'lights'],
  ['plant_sungarland', 'plant', '별·달빛 천장 가랜드', '🌟', '#FFF2C8', 11000, 15.4, '방 전체를 동화처럼 밝히는 황금 전구', 'lights'],

  ['plant_herb', 'plant', '허브 향기 미니 화분', '🌿', '#F3F7C1', 11900, 16.4, '바질과 로즈마리가 소소하게 자라는 주방 허브 화분', ''],
  ['plant_clover', 'plant', '네잎클로버 행운 화분', '🍀', '#E3F7C1', 12850, 17.4, '행운을 부르는 네잎클로버가 무성한 미니 화분', ''],
  ['plant_fern', 'plant', '초록 고사리 화분', '🌿', '#F3F7C1', 13850, 18.4, '줄줄이 늘어진 싱그러운 고사리 잎 화분', ''],
  ['plant_bamboo', 'plant', '대나무 행운 화분', '🎋', '#F0F7C1', 14900, 19.4, '유리병에 담근 싱그러운 행운의 대나무', ''],
  ['plant_lucky', 'plant', '금전수 부자 화분', '💰', '#F1F7C1', 16000, 20.5, '동글동글 잎이 복을 부르는 금전수 화분', ''],
  ['plant_orchid', 'plant', '우아한 난초 화분', '🌸', '#F7ECC1', 17100, 21.6, '고급스러운 흰 꽃잎이 피어난 난초 화분', ''],
  ['plant_peony', 'plant', '봄날 작약 화분', '🌺', '#F7CDC1', 18250, 22.7, '겹겹이 피어난 분홍 작약이 탐스러운 화분', ''],
  ['plant_citrus', 'plant', '미니 귤나무 화분', '🍊', '#F7DDC1', 19450, 23.8, '주렁주렁 귤이 열린 미니 귤나무 화분', ''],
  ['plant_strawberry', 'plant', '딸기 밭 화분', '🍓', '#F7EDC1', 20700, 25.0, '빨간 딸기가 송송 달린 싱그러운 딸기 화분', ''],
  ['plant_lily', 'plant', '백합 유리 화병', '🪷', '#F3F7C2', 22000, 26.2, '맑은 물에 꽂은 향기로운 백합 유리 화병', ''],
  ['plant_olive', 'plant', '미니 올리브 나무', '🫒', '#F7DFC1', 23350, 27.4, '은은한 잎결이 고급스러운 지중해 올리브 나무', ''],
  ['plant_bonsai', 'plant', '단풍 미니 분재', '🍁', '#F7D2C1', 24750, 28.7, '물결치는 가지에 단풍이 물든 미니 분재', ''],
  ['plant_pine', 'plant', '미니 소나무 분재', '🌲', '#F7EFC1', 26200, 30.0, '구불구불한 노송을 닮은 정원 소나무 분재', ''],
  ['plant_palm', 'plant', '싱그러운 야자 화분', '🌴', '#F7F2C1', 27700, 31.4, '잎이 넓게 펼쳐진 리조트 감성 야자 화분', ''],
  ['plant_venus', 'plant', '깜짝 파리지옥 화분', '🪴', '#F7D9C1', 29250, 32.8, '장난감처럼 귀여운 깜짝 파리지옥 화분', ''],
  ['plant_jellylamp', 'plant', '젤리 큐브 무드등', '🍮', '#F7D5C1', 30850, 34.2, '말캉한 파스텔 젤리 모양 무드등', 'lights'],
  ['plant_cloudlamp', 'plant', '몽실 구름 무드등', '☁️', '#F7DCC1', 32550, 35.7, '둥실 떠 있는 구름이 불을 밝히는 무드등', 'lights'],
  ['plant_starlamp', 'plant', '반짝 별빛 무드등', '⭐', '#F7E3C1', 34300, 37.2, '노란 별에서 은은한 빛이 새어나오는 무드등', 'lights'],
  ['plant_camper', 'plant', '캠핑 랜턴 무드등', '🏕️', '#F7DEC1', 36100, 38.8, '아늑한 캠핑 감성이 담긴 빈티지 랜턴', 'lights'],
  ['plant_aurora', 'plant', '오로라 커튼 무드등', '🌌', '#D9F0F7', 38000, 40.4, '오로라 빛이 조용히 흐르는 마법 커튼 조명', 'lights'],

  // 6. 작은 소품 (40종)
  ['prop_yarn', 'prop', '분홍 털실 바구니', '🧶', '#FFC4D6', 0, 0, '고양이들이 굴리고 노는 뜨개 바구니', ''],
  ['prop_tea', 'prop', '엄마의 티타임 트레이', '☕', '#FFE3C2', 680, 1.8, '따뜻한 허브티와 갓 구운 쿠키 한 접시', 'tea'],
  ['prop_books', 'prop', '미니 그림책 책장', '📚', '#D4E4F7', 1200, 2.8, '파스텔 동화책과 곰인형이 놓인 선반', 'books'],
  ['prop_musicbox', 'prop', '회전목마 오르골', '🎠', '#F6D8F4', 1750, 3.8, '잔잔한 자장가가 들릴 듯한 예쁜 오르골', 'potion'],
  ['prop_turntable', 'prop', '빈티지 LP 턴테이블', '🎵', '#EFE0CE', 2250, 4.6, '포근한 재즈가 흐르는 원목 턴테이블', 'tea'],
  ['prop_easel', 'prop', '수채화 미니 이젤', '🎨', '#FFE8D8', 2750, 5.3, '냥이 초상화가 그려진 작은 화가 이젤', 'books'],
  ['prop_coffee', 'prop', '파스텔 에스프레소 머신', '☕', '#E5F2EA', 3250, 6.1, '라떼가 내려주는 홈카페 커피머신', 'tea'],
  ['prop_cookiejar', 'prop', '고양이 쿠키 유리병', '🍪', '#FFF0CC', 3800, 6.8, '바삭한 버터 쿠키가 가득 담긴 유리병', 'books'],
  ['prop_piggybank', 'prop', '복을 부르는 냥이 저금통', '🐱', '#FFE4DC', 4350, 7.6, '손 흔드는 귀여운 마네키네코 저금통', 'tea'],
  ['prop_diffuser', 'prop', '복숭아 아로마 디퓨저', '🍑', '#FFE6EE', 4900, 8.3, '은은한 복숭아 꽃향기가 나는 디퓨저', 'potion'],
  ['prop_knitting', 'prop', '엄마의 뜨개질 바구니', '🪡', '#F5E4D6', 5500, 9.1, '파스텔 실타래와 코바늘이 담긴 바구니', 'tea'],
  ['prop_jewelry', 'prop', '진주 리본 보석함', '💍', '#F8E2F2', 6100, 9.9, '열면 발레리나가 도는 핑크 보석함', 'potion'],
  ['prop_fountain', 'prop', '냥이 세라믹 음수대', '💧', '#DDF0FA', 6750, 10.7, '졸졸 맑은 물이 흐르는 도자기 분수대', 'tea'],
  ['prop_snowglobe', 'prop', '겨울 성 스노우볼', '🔮', '#E4ECFA', 7400, 11.5, '흔들면 하얀 눈이 내리는 유리 스노우볼', 'potion'],
  ['prop_clock', 'prop', '뻐꾸기 원목 벽시계', '🕰️', '#EAD4BA', 8100, 12.3, '정각마다 작은 새가 인사하는 시계', 'books'],
  ['prop_taiyaki', 'prop', '붕어빵 미니 굽기틀', '🐟', '#FFE6C4', 8800, 13.1, '고소한 멸치 붕어빵이 구워지는 틀', 'tea'],
  ['prop_cakestand', 'prop', '3단 애프터눈 티 스탠드', '🍰', '#FFE8F0', 9550, 14.0, '마카롱과 케이크가 가득한 티 스탠드', 'books'],
  ['prop_telescope', 'prop', '황금 별빛 망원경', '🔭', '#FFF0C8', 10350, 14.9, '밤하늘의 별을 관찰하는 클래식 망원경', 'potion'],
  ['prop_crystalball', 'prop', '예언의 마법 수정구', '🔮', '#E8DCFA', 11200, 15.8, '영롱한 별빛이 맴도는 신비한 수정구', 'potion'],
  ['prop_recipebook', 'prop', '전설의 황금 레시피북', '📖', '#FFF2BC', 12200, 16.8, '세상 모든 힐링 요리가 적힌 황금 책', 'books'],

  ['prop_windchime', 'prop', '유리 바람 풍경', '🎐', '#F7E8D5', 13200, 17.9, '바람에 딸랑거리는 투명 유리 풍경', 'tea'],
  ['prop_watering', 'prop', '꽃무늬 물뿌리개', '🪣', '#EAF7D0', 14250, 19.0, '파스텔 꽃이 그려진 작은 물뿌리개', 'tea'],
  ['prop_fishtank', 'prop', '동글 어항 세트', '🐠', '#F7EAC7', 15350, 20.1, '금붕어가 헤엄치는 유리 어항', 'potion'],
  ['prop_globe', 'prop', '빈티지 지구본', '🌍', '#F7DFC1', 16500, 21.2, '고전적인 지도가 새겨진 미니 지구본', 'books'],
  ['prop_radio', 'prop', '레트로 라디오', '📻', '#F7D9C1', 17700, 22.4, '잔잔한 음악이 나올 듯한 원목 라디오', 'tea'],
  ['prop_camera', 'prop', '빈티지 필름 카메라', '📷', '#F7DDC1', 18950, 23.6, '추억을 담는 크림빛 필름 카메라', 'books'],
  ['prop_jam', 'prop', '수제 딸기잼 단지', '🍓', '#F7C6C1', 20250, 24.8, '리본으로 장식한 홈메이드 딸기잼', 'tea'],
  ['prop_milktea', 'prop', '버블 밀크티 세트', '🧋', '#F7DAC1', 21600, 26.1, '타피오카 펄이 퐁퐁 들어간 밀크티', 'tea'],
  ['prop_flowerframe', 'prop', '말린 꽃 액자', '🖼️', '#F7DDC1', 23000, 27.4, '들꽃이 소복이 담긴 원목 액자', 'books'],
  ['prop_bakery', 'prop', '바게트 바구니', '🥖', '#F7DAC1', 24500, 28.7, '갓 구운 바게트가 꽂힌 빵 바구니', 'tea'],
  ['prop_pancake', 'prop', '폭신 팬케이크 접시', '🥞', '#F7DBC1', 26050, 30.1, '메이플시럽이 흐르는 팬케이크 한 접시', 'tea'],
  ['prop_typewriter', 'prop', '빈티지 타자기', '⌨️', '#F7DDC1', 27650, 31.5, '편지가 쓰고 싶어지는 크림빛 타자기', 'books'],
  ['prop_gumball', 'prop', '추억의 뽑기 기계', '🍬', '#F7CCC1', 29350, 32.9, '동글동글 사탕이 든 파스텔 뽑기 기계', 'tea'],
  ['prop_terrarium', 'prop', '유리 테라리움', '🪴', '#F7E0C1', 31100, 34.4, '작은 다육이 정원이 담긴 유리 테라리움', 'potion'],
  ['prop_telephone', 'prop', '빈티지 수화기 전화기', '☎️', '#F2F7D0', 32900, 35.9, '따뜻한 파스텔빛 빈티지 전화기', 'tea'],
  ['prop_tarot', 'prop', '신비 타로 카드', '🃏', '#F7DFC1', 34800, 37.5, '별이 그려진 한 장의 신비 타로 카드', 'potion'],
  ['prop_compass', 'prop', '황금 별빛 나침반', '🧭', '#F7E0C1', 36750, 39.1, '별빛처럼 반짝이는 황금 나침반', 'books'],
  ['prop_catkey', 'prop', '고양이 황금 열쇠', '🗝️', '#F7DDC1', 38800, 40.8, '꼬리 모양 손잡이가 달린 황금 열쇠', 'potion'],
  ['prop_treasure', 'prop', '마법 보물 상자', '🧰', '#F7DAC1', 40950, 42.5, '열면 별빛이 쏟아지는 작은 보물 상자', 'potion'],
  ['prop_potion', 'prop', '무지개 물약 세트', '🧪', '#F7D7C1', 43200, 44.3, '무지개빛이 반짝이는 마법 물약 세 병', 'potion'],
];

// ===== 히든 전용 전설 하우스 가구 6종 =====
export const HIDDEN_FURNITURE = [
  {
    id: 'hidden_furn_aurora_wall', category: 'wallpaper', name: '오로라 별궁 벽지', icon: '🌌',
    previewColor: '#DDF0FF', cost: 0, jellyPerSec: 16.0, isHidden: true,
    desc: '✨ 히든 전설 · 신비로운 오로라가 방 안을 감싸는 전설 벽지',
    visual: 'rgba(142,188,255,0.2)'
  },
  {
    id: 'hidden_furn_moon_window', category: 'window', name: '초승달 마법 창문', icon: '🌙',
    previewColor: '#EAE0FF', cost: 0, jellyPerSec: 17.0, isHidden: true,
    desc: '✨ 히든 전설 · 황금 초승달 빛이 쏟아지는 동화 창문',
    visual: 'stars'
  },
  {
    id: 'hidden_furn_crystal_tower', category: 'cattower', name: '크리스탈 동화 캣타워', icon: '💎',
    previewColor: '#E2F5FF', cost: 0, jellyPerSec: 18.0, isHidden: true,
    desc: '✨ 히든 전설 · 영롱한 크리스탈로 빚은 꿈의 캣타워',
    visual: 'stars'
  },
  {
    id: 'hidden_furn_cloud_rug', category: 'rug', name: '무지개 구름 러그', icon: '🌈',
    previewColor: '#FFF0FA', cost: 0, jellyPerSec: 16.0, isHidden: true,
    desc: '✨ 히든 전설 · 무지개 위를 걷는 듯한 천상의 러그',
    visual: ''
  },
  {
    id: 'hidden_furn_fairy_tree', category: 'plant', name: '요정빛 반딧불 나무', icon: '✨',
    previewColor: '#E8F8DC', cost: 0, jellyPerSec: 18.0, isHidden: true,
    desc: '✨ 히든 전설 · 황금 반딧불이가 춤추는 생명의 나무',
    visual: 'lights'
  },
  {
    id: 'hidden_furn_golden_cauldron', category: 'prop', name: '전설의 황금 가마솥', icon: '🏆',
    previewColor: '#FFF2B2', cost: 0, jellyPerSec: 20.0, isHidden: true,
    desc: '✨ 히든 전설 · 마법의 레시피를 완성한 집사의 황금 가마솥',
    visual: 'potion'
  }
];

const furnitureRanks = {};
export const FURNITURE = [
  ...RAW_FURNITURE.map(([id, category, name, icon, previewColor, cost, jellyPerSec, desc, visual]) => {
    furnitureRanks[category] = (furnitureRanks[category] || 0) + 1;
    const rank = furnitureRanks[category];
    const rarity = getFurnitureRarityByRank(rank);
    const { jellyCost, starCost } = priceFurniture(cost, rarity, rank);
    return { id, category, name, icon, previewColor, cost: jellyCost, jellyCost, starCost, rarity, jellyPerSec, desc, visual };
  }),
  ...HIDDEN_FURNITURE.map(f => ({ ...f, rarity: 'hidden', jellyCost: 0, starCost: 0 }))
];

// ===== 오늘의 완벽한 하루(그림찾기 6/6 + 일일미션 6/6) 히든 보상 풀 (12종 교차 지급!) =====
export const HIDDEN_REWARD_POOL = [
  { kind: 'costume', id: 'hidden_aurora_crown', name: '오로라 여왕 왕관', icon: '👑', sub: '전설 코스튬 · 수익 +35%' },
  { kind: 'furniture', id: 'hidden_furn_aurora_wall', name: '오로라 별궁 벽지', icon: '🌌', sub: '전설 벽지 · 🐾 +16.0/초' },
  { kind: 'costume', id: 'hidden_crystal_wings', name: '수정 요정 날개', icon: '🦋', sub: '전설 오라 · 수익 +36%' },
  { kind: 'furniture', id: 'hidden_furn_fairy_tree', name: '요정빛 반딧불 나무', icon: '✨', sub: '전설 조명 · 🐾 +18.0/초' },
  { kind: 'costume', id: 'hidden_galaxy_hat', name: '은하수 대마법사 모자', icon: '🌌', sub: '전설 모자 · 수익 +38%' },
  { kind: 'furniture', id: 'hidden_furn_moon_window', name: '초승달 마법 창문', icon: '🌙', sub: '전설 창문 · 🐾 +17.0/초' },
  { kind: 'costume', id: 'hidden_sakura_halo', name: '만개 벚꽃 황금 화관', icon: '🌸', sub: '전설 화관 · 수익 +38%' },
  { kind: 'furniture', id: 'hidden_furn_crystal_tower', name: '크리스탈 동화 캣타워', icon: '💎', sub: '전설 캣타워 · 🐾 +18.0/초' },
  { kind: 'costume', id: 'hidden_star_cape', name: '별빛 왕실 망토', icon: '🧣', sub: '전설 망토 · 수익 +40%' },
  { kind: 'furniture', id: 'hidden_furn_cloud_rug', name: '무지개 구름 러그', icon: '🌈', sub: '전설 러그 · 🐾 +16.0/초' },
  { kind: 'costume', id: 'hidden_rainbow_glasses', name: '프리즘 스타 안경', icon: '🌟', sub: '전설 안경 · 수익 +42%' },
  { kind: 'furniture', id: 'hidden_furn_golden_cauldron', name: '전설의 황금 가마솥', icon: '🏆', sub: '전설 소품 · 🐾 +20.0/초' }
];
