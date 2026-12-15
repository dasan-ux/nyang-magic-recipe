// 냥이네 마법의 레시피 - 220+ 고양이 코스튬 & 하우스 가구 대규모 카탈로그 + 전설 히든 아이템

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

// [id, category, shape, name, icon, primary, secondary, accent, costType, cost, bonusPct, desc]
const RAW_COSTUMES = [
  // 1. 리본 · 머리핀 (12종)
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

  // 2. 모자 · 베레모 (12종)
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

  // 3. 마법 · 판타지 (12종)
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

  // 4. 왕관 · 티아라 (12종)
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

  // 5. 화관 · 자연 (12종)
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

  // 6. 안경 · 선글라스 (12종)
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

  // 7. 목도리 · 스카프 · 목걸이 (12종)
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

  // 8. 특수 오라 · 이펙트 (12종)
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
  ['aura_royal_spark', 'aura', 'aura_stars', '황금 스파클 오라', '💎', '#FFE066', '#FFFFFF', '#FFB8D0', 'stars', 165, 24, '보석처럼 눈부신 황금빛 반짝임']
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

function categoryToSlot(cat) {
  if (cat === 'ribbon') return 'ribbon';
  if (cat === 'flower') return 'flower';
  if (cat === 'glasses') return 'glasses';
  if (cat === 'neck') return 'neck';
  if (cat === 'aura') return 'aura';
  return 'hat';
}

export const COSTUMES = [
  {
    id: 'none', category: 'all', slot: 'none', shape: 'none',
    name: '기본 모습', icon: '🐱', primary: '#FFF', secondary: '#EEE', accent: '#DDD',
    costType: 'jelly', cost: 0, bonusPct: 0, desc: '자연스러운 그대로의 모습'
  },
  ...RAW_COSTUMES.map(([id, category, shape, name, icon, primary, secondary, accent, costType, cost, bonusPct, desc]) => ({
    id, category, slot: categoryToSlot(category), shape, name, icon, primary, secondary, accent, costType, cost, bonusPct, desc
  })),
  ...HIDDEN_COSTUMES
];

// ===== 하우스 가구 · 인테리어 126종 (6 카테고리 × 20종 + 히든 전설 6종!) =====
export const FURNITURE_CATEGORIES = [
  { id: 'wallpaper', label: '벽지·테마', icon: '🎨' },
  { id: 'window', label: '창문·커튼', icon: '🪟' },
  { id: 'cattower', label: '캣타워·집', icon: '🏠' },
  { id: 'rug', label: '러그·쿠션', icon: '🧶' },
  { id: 'plant', label: '화분·조명', icon: '🌷' },
  { id: 'prop', label: '작은 소품', icon: '☕' }
];

// [id, category, name, icon, previewColor, cost, jellyPerSec, desc, visual]
const RAW_FURNITURE = [
  // 1. 벽지 · 테마 (20종)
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

  // 2. 창문 · 커튼 (20종)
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

  // 3. 캣타워 · 숨숨집 (20종)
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

  // 4. 러그 · 쿠션 (20종)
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

  // 5. 화분 · 조명 (20종)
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

  // 6. 작은 소품 (20종)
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
  ['prop_recipebook', 'prop', '전설의 황금 레시피북', '📖', '#FFF2BC', 12200, 16.8, '세상 모든 힐링 요리가 적힌 황금 책', 'books']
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

export const FURNITURE = [
  ...RAW_FURNITURE.map(([id, category, name, icon, previewColor, cost, jellyPerSec, desc, visual]) => ({
    id, category, name, icon, previewColor, cost, jellyPerSec, desc, visual
  })),
  ...HIDDEN_FURNITURE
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
