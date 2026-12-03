/**
 * styles.ts — 「03 · 성별·스타일」과 「04 · 세부 조정」의 재료.
 * 16개 스타일 카테고리 · 48장 스타일 카드 · 팬톤 기반 팔레트 8종 ·
 * 얼굴 특징 조합 30종 · 말투 4종 · 내장 아바타 7종(대표 캐릭터 1순위).
 */
import type {
  AvatarDef,
  AvatarExpressionKey,
  ExpressionDef,
  ExpressionKey,
  FaceCombo,
  Palette,
  StyleCard,
  StyleCategory,
  TalkStyle,
} from './types';

export const STYLE_CATEGORIES: StyleCategory[] = [
  { id: 'allure', label: '능직·매혹', emoji: '🥀' },
  { id: 'sweet', label: '친근·달콤', emoji: '🍑' },
  { id: 'office', label: '실장·단정', emoji: '🖇️' },
  { id: 'smart', label: '안경·지적', emoji: '👓' },
  { id: 'moonlit', label: '달빛·시크', emoji: '🌘' },
  { id: 'mz', label: 'MZ·개성', emoji: '🧢' },
  { id: 'doryeong', label: '도령·한복', emoji: '🎋' },
  { id: 'fantasy', label: '판타지·제복', emoji: '🗡️' },
  { id: 'sage', label: '사극·선비', emoji: '📜' },
  { id: 'martial', label: '사극·무예', emoji: '🏹' },
  { id: 'modern', label: '현대·도시', emoji: '🏙️' },
  { id: 'hanok', label: '한옥·전통', emoji: '🏮' },
  { id: 'three-d', label: '3D·현대', emoji: '🧊' },
  { id: 'webtoon', label: '웹툰·2D', emoji: '🎨' },
  { id: 'nature', label: '자연·숲', emoji: '🍃' },
  { id: 'future', label: '미래·SF', emoji: '🛰️' },
];

export const STYLE_CARDS: StyleCard[] = [
  /* allure */
  {
    id: 'allure-01',
    categoryId: 'allure',
    name: '한옥 카리스마 상담',
    summary: '낮은 목소리, 먹빛 저고리에 붉은 매듭',
    prompt: 'hanok room, dark navy hanbok jeogori with deep red knot, low warm light, confident calm gaze',
    paletteId: 'hanji-ink',
  },
  {
    id: 'allure-02',
    categoryId: 'allure',
    name: '밤의 매혹 상담',
    summary: '촛불 하나, 검은 비단, 느린 시선',
    prompt: 'candlelit room, black silk hanbok, soft rim light, alluring calm expression',
    paletteId: 'plum-night',
  },
  {
    id: 'allure-03',
    categoryId: 'allure',
    name: '홍매화 여인',
    summary: '붉은 매화 한 가지, 은은한 금빛',
    prompt: 'red plum blossom branch, deep crimson hanbok, gold hairpin, elegant sedate mood',
    paletteId: 'persimmon',
  },
  /* sweet */
  {
    id: 'sweet-01',
    categoryId: 'sweet',
    name: '동네 다정 상담',
    summary: '크림 니트, 창가 햇살, 편한 미소',
    prompt: 'cream knit sweater, window sunlight, friendly warm smile, cozy cafe',
    paletteId: 'spring-mist',
  },
  {
    id: 'sweet-02',
    categoryId: 'sweet',
    name: '복숭아빛 친구',
    summary: '살구빛 니트와 둥근 안경',
    prompt: 'apricot knit, round glasses, soft peach lighting, bright friendly eyes',
    paletteId: 'blush',
  },
  {
    id: 'sweet-03',
    categoryId: 'sweet',
    name: '골목 찻집 사장',
    summary: '앞치마, 찻잔, 온기 있는 목소리',
    prompt: 'small tea house, linen apron, holding tea cup, warm welcoming expression',
    paletteId: 'amber-tea',
  },
  /* office */
  {
    id: 'office-01',
    categoryId: 'office',
    name: '정장 단정 상담',
    summary: '네이비 정장, 낮은 목소리, 정돈된 책상',
    prompt: 'navy tailored suit, neat desk, calm professional posture, soft studio light',
    paletteId: 'hanji-ink',
  },
  {
    id: 'office-02',
    categoryId: 'office',
    name: '부동산 실장',
    summary: '아이보리 셔츠, 서류, 단호한 눈',
    prompt: 'ivory shirt, documents on desk, decisive gaze, office with warm cream walls',
    paletteId: 'amber-tea',
  },
  {
    id: 'office-03',
    categoryId: 'office',
    name: '상담실 셀러',
    summary: '베이지 재킷, 창가, 정리된 어조',
    prompt: 'beige blazer, consultation room, gentle window light, composed expression',
    paletteId: 'spring-mist',
  },
  /* smart */
  {
    id: 'smart-01',
    categoryId: 'smart',
    name: '안경 지적 상담',
    summary: '얇은 금테 안경, 책장 배경',
    prompt: 'thin gold-rim glasses, bookshelf background, intellectual calm, warm lamp light',
    paletteId: 'amber-tea',
  },
  {
    id: 'smart-02',
    categoryId: 'smart',
    name: '서재의 해설자',
    summary: '한지 책, 먹, 또박또박한 설명',
    prompt: 'hanji books and ink brush, desk lamp, explaining gesture, scholar mood',
    paletteId: 'hanji-ink',
  },
  {
    id: 'smart-03',
    categoryId: 'smart',
    name: '데이터 상담가',
    summary: '태블릿과 도표, 차분한 시선',
    prompt: 'tablet with charts, minimal studio, analytic calm gaze, cool neutral light',
    paletteId: 'moon-silver',
  },
  /* moonlit */
  {
    id: 'moonlit-01',
    categoryId: 'moonlit',
    name: '달빛 시크',
    summary: '보랏빛 밤, 은빛 액세서리',
    prompt: 'violet night sky, silver accessories, moody low key light, quiet gaze',
    paletteId: 'plum-night',
  },
  {
    id: 'moonlit-02',
    categoryId: 'moonlit',
    name: '새벽 세 시 상담',
    summary: '창밖 도시 불빛, 낮은 조도',
    prompt: '3am city lights through window, dim blue light, tired but kind expression',
    paletteId: 'indigo-rain',
  },
  {
    id: 'moonlit-03',
    categoryId: 'moonlit',
    name: '먹빛 도포',
    summary: '검은 도포, 달, 정적인 공기',
    prompt: 'black durumagi robe, full moon, still air, serene and slightly severe',
    paletteId: 'hanji-ink',
  },
  /* mz */
  {
    id: 'mz-01',
    categoryId: 'mz',
    name: 'MZ 사주 인플루언서',
    summary: '오버핏 후드, 링 라이트, 빠른 템포',
    prompt: 'oversized hoodie, ring light, trendy styling, energetic expression',
    paletteId: 'neon-dawn',
  },
  {
    id: 'mz-02',
    categoryId: 'mz',
    name: '캠퍼스 개성파',
    summary: '체크 셔츠, 이어폰, 장난스런 눈',
    prompt: 'check shirt, earphones around neck, playful eyes, campus daylight',
    paletteId: 'spring-mist',
  },
  {
    id: 'mz-03',
    categoryId: 'mz',
    name: '포토부스 감성',
    summary: '필름 톤, 스티커, 발랄한 구도',
    prompt: 'photo booth film grain, stickers, playful framing, bright smile',
    paletteId: 'blush',
  },
  /* doryeong */
  {
    id: 'doryeong-01',
    categoryId: 'doryeong',
    name: '도령 카리스마',
    summary: '쪽빛 도포, 갓, 곧은 눈',
    prompt: 'indigo doryeong robe with gat hat, upright posture, confident calm',
    paletteId: 'indigo-rain',
  },
  {
    id: 'doryeong-02',
    categoryId: 'doryeong',
    name: '한복 신랑 상담',
    summary: '옥색 저고리, 금빛 매듭',
    prompt: 'jade hanbok, gold knot, traditional wedding mood, gentle smile',
    paletteId: 'jade-court',
  },
  {
    id: 'doryeong-03',
    categoryId: 'doryeong',
    name: '달빛 도령',
    summary: '흰 도포, 달, 조용한 목소리',
    prompt: 'white robe, moonlit courtyard, soft silence, tender serious expression',
    paletteId: 'moon-silver',
  },
  /* fantasy */
  {
    id: 'fantasy-01',
    categoryId: 'fantasy',
    name: '로판 마법 상담',
    summary: '자수 제복, 촛대, 서늘한 눈빛',
    prompt: 'embroidered uniform, candelabra, fantasy romance mood, cool sharp gaze',
    paletteId: 'plum-night',
  },
  {
    id: 'fantasy-02',
    categoryId: 'fantasy',
    name: '제복 사관',
    summary: '금단추 제복, 정렬된 자세',
    prompt: 'gold button uniform, disciplined posture, dim hall, restrained expression',
    paletteId: 'hanji-ink',
  },
  {
    id: 'fantasy-03',
    categoryId: 'fantasy',
    name: '별을 읽는 자',
    summary: '별자리 천장, 은빛 자수',
    prompt: 'constellation ceiling, silver embroidery, astronomer mood, wonder in eyes',
    paletteId: 'neon-dawn',
  },
  /* sage */
  {
    id: 'sage-01',
    categoryId: 'sage',
    name: '선비 온기 상담',
    summary: '미색 도포, 먹과 붓, 낮은 어조',
    prompt: 'beige scholar robe, ink and brush, warm low tone, gentle scholarly gaze',
    paletteId: 'hanji-ink',
  },
  {
    id: 'sage-02',
    categoryId: 'sage',
    name: '서당 훈장',
    summary: '책가도 배경, 또박또박',
    prompt: 'chaekgado folding screen, silk hat, measured calm, soft daylight',
    paletteId: 'amber-tea',
  },
  {
    id: 'sage-03',
    categoryId: 'sage',
    name: '매화 서재',
    summary: '매화 한 가지, 조용한 웃음',
    prompt: 'plum branch in vase, quiet smile, calligraphy desk, soft warm light',
    paletteId: 'blush',
  },
  /* martial */
  {
    id: 'martial-01',
    categoryId: 'martial',
    name: '무예 단호 상담',
    summary: '짙은 남색 무복, 곧은 시선',
    prompt: 'deep navy martial robe, straight gaze, wooden training yard, decisive mood',
    paletteId: 'hanji-ink',
  },
  {
    id: 'martial-02',
    categoryId: 'martial',
    name: '활을 든 스승',
    summary: '가죽 팔목, 능선 배경',
    prompt: 'archer with leather bracer, mountain ridge background, steady eyes',
    paletteId: 'persimmon',
  },
  {
    id: 'martial-03',
    categoryId: 'martial',
    name: '검객의 밤',
    summary: '검, 달, 짧은 말',
    prompt: 'sword at side, moonlit courtyard, terse expression, cool night air',
    paletteId: 'moon-silver',
  },
  /* modern */
  {
    id: 'modern-01',
    categoryId: 'modern',
    name: '도시 오피스 상담',
    summary: '유리 빌딩, 회색 코트',
    prompt: 'glass office tower, grey coat, city daylight, composed professional look',
    paletteId: 'moon-silver',
  },
  {
    id: 'modern-02',
    categoryId: 'modern',
    name: '카페 창가',
    summary: '라떼, 노트, 편한 대화',
    prompt: 'cafe window seat, latte and notebook, relaxed conversation mood',
    paletteId: 'amber-tea',
  },
  {
    id: 'modern-03',
    categoryId: 'modern',
    name: '야근 책상',
    summary: '모니터 불빛, 지친 눈',
    prompt: 'late night desk, monitor glow, tired kind eyes, muted blue tone',
    paletteId: 'indigo-rain',
  },
  /* hanok */
  {
    id: 'hanok-01',
    categoryId: 'hanok',
    name: '한옥 마루 상담',
    summary: '마루, 창호지, 느린 햇살',
    prompt: 'hanok wooden veranda, paper windows, slow afternoon light, calm posture',
    paletteId: 'hanji-ink',
  },
  {
    id: 'hanok-02',
    categoryId: 'hanok',
    name: '차를 따르는 손',
    summary: '찻잔, 김이 피는 공기',
    prompt: 'pouring tea, steam, minimal hanok interior, attentive expression',
    paletteId: 'jade-court',
  },
  {
    id: 'hanok-03',
    categoryId: 'hanok',
    name: '궁 담장 아래',
    summary: '기와, 담장, 은은한 금빛',
    prompt: 'palace wall with tiled roof, soft gold light, dignified calm',
    paletteId: 'amber-tea',
  },
  /* three-d */
  {
    id: 'three-d-01',
    categoryId: 'three-d',
    name: '3D 옥빛 상담',
    summary: '옥색 3D 인물, 매끈한 조명',
    prompt: 'stylized 3d character, jade tone lighting, clean render, friendly expression',
    paletteId: 'jade-court',
  },
  {
    id: 'three-d-02',
    categoryId: 'three-d',
    name: '3D 달빛 도령',
    summary: '달빛 리깅, 부드러운 셰이딩',
    prompt: '3d stylized character, moonlight rim, soft shading, hanbok silhouette',
    paletteId: 'moon-silver',
  },
  {
    id: 'three-d-03',
    categoryId: 'three-d',
    name: '3D 카툰 상담가',
    summary: '동글동글, 밝은 톤',
    prompt: 'rounded 3d cartoon character, bright tone, cheerful welcoming pose',
    paletteId: 'blush',
  },
  /* webtoon */
  {
    id: 'webtoon-01',
    categoryId: 'webtoon',
    name: '웹툰 매화 상담',
    summary: '2D 선화, 매화 배경',
    prompt: 'webtoon 2d illustration, plum blossom background, clean line art, soft color',
    paletteId: 'blush',
  },
  {
    id: 'webtoon-02',
    categoryId: 'webtoon',
    name: '2D 로맨스 톤',
    summary: '반짝임, 옅은 홍조',
    prompt: '2d romance webtoon, sparkle highlights, soft blush, warm pastel',
    paletteId: 'plum-night',
  },
  {
    id: 'webtoon-03',
    categoryId: 'webtoon',
    name: '2D 먹선 해설',
    summary: '먹선, 한지 질감',
    prompt: 'ink line illustration on hanji texture, minimal color, scholarly calm',
    paletteId: 'hanji-ink',
  },
  /* nature */
  {
    id: 'nature-01',
    categoryId: 'nature',
    name: '숲의 상담가',
    summary: '녹음, 아침 빛',
    prompt: 'forest morning light, linen shirt, calm breathing, green tones',
    paletteId: 'jade-court',
  },
  {
    id: 'nature-02',
    categoryId: 'nature',
    name: '찻밭의 사람',
    summary: '차밭 능선, 바구니',
    prompt: 'tea field ridge, woven basket, sunlit green, gentle expression',
    paletteId: 'jade-court',
  },
  {
    id: 'nature-03',
    categoryId: 'nature',
    name: '비 오는 창',
    summary: '빗소리, 유리, 조용한 눈',
    prompt: 'rainy window, soft grey light, quiet gaze, muted green grey',
    paletteId: 'moon-silver',
  },
  /* future */
  {
    id: 'future-01',
    categoryId: 'future',
    name: '네온 사주',
    summary: '보랏빛 네온, 홀로그램',
    prompt: 'violet neon, holographic accents, futuristic styling, cool confident gaze',
    paletteId: 'neon-dawn',
  },
  {
    id: 'future-02',
    categoryId: 'future',
    name: '우주 관측소',
    summary: '별지도, 은빛 조명',
    prompt: 'space observatory, star map hologram, silver lighting, wonder and calm',
    paletteId: 'neon-dawn',
  },
  {
    id: 'future-03',
    categoryId: 'future',
    name: '미래 한옥',
    summary: '한옥 처마와 유리, 금빛 회로',
    prompt: 'futuristic hanok eaves with glass, gold circuit details, serene mood',
    paletteId: 'indigo-rain',
  },
];

/** 팬톤 계열로 잡은 8가지 팔레트 — 의상 메인/보조/배경/포인트/장식 */
export const PALETTES: Palette[] = [
  {
    id: 'hanji-ink',
    name: '한지 먹청',
    pantone: 'Pantone 468C · 539C',
    main: '#141B30',
    sub: '#3C4560',
    bg: '#F3EDE2',
    point: '#E2BE79',
    deco: '#8C6E4A',
  },
  {
    id: 'plum-night',
    name: '매화 밤',
    pantone: 'Pantone 7643C · 2099C',
    main: '#5B2140',
    sub: '#8C4A6B',
    bg: '#F6EAF0',
    point: '#E9C7A8',
    deco: '#3A1226',
  },
  {
    id: 'jade-court',
    name: '옥빛 궁',
    pantone: 'Pantone 561C · 7499C',
    main: '#1F4B45',
    sub: '#3E6F67',
    bg: '#EEF3EA',
    point: '#D6B46A',
    deco: '#0F2B27',
  },
  {
    id: 'moon-silver',
    name: '달빛 은',
    pantone: 'Pantone 7541C · Cool Gray 6C',
    main: '#2A3340',
    sub: '#5A6675',
    bg: '#F2F2EF',
    point: '#C8CFD6',
    deco: '#9AA5B1',
  },
  {
    id: 'amber-tea',
    name: '황금 차',
    pantone: 'Pantone 465C · 728C',
    main: '#6B4A22',
    sub: '#9C7440',
    bg: '#F7EFE1',
    point: '#E2BE79',
    deco: '#B08B4F',
  },
  {
    id: 'persimmon',
    name: '감 붉음',
    pantone: 'Pantone 173C · 7510C',
    main: '#8E2F1E',
    sub: '#B95B3F',
    bg: '#F8EEE7',
    point: '#EBC29B',
    deco: '#5C1B10',
  },
  {
    id: 'spring-mist',
    name: '봄 안개',
    pantone: 'Pantone 5455C · 7527C',
    main: '#4E5A5F',
    sub: '#8EA0A3',
    bg: '#F4F1EA',
    point: '#D9C7B0',
    deco: '#B7C4C0',
  },
  {
    id: 'indigo-rain',
    name: '쪽빛 비',
    pantone: 'Pantone 2766C · 7549C',
    main: '#1B2A4A',
    sub: '#3E5A85',
    bg: '#EDF0F6',
    point: '#B9C6DC',
    deco: '#0E1830',
  },
  {
    id: 'blush',
    name: '살구 홍조',
    pantone: 'Pantone 705C · 706C',
    main: '#7A3B48',
    sub: '#B97885',
    bg: '#FBF0EC',
    point: '#F0C9B4',
    deco: '#D9A79C',
  },
  {
    id: 'neon-dawn',
    name: '네온 새벽',
    pantone: 'Pantone 2736C · 3255C',
    main: '#2B1B57',
    sub: '#5B3FA8',
    bg: '#F1EEF8',
    point: '#7CF0D2',
    deco: '#1A0F3A',
  },
];

export function paletteById(id: string): Palette {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0];
}

/** 얼굴 특징 조합 30종 — 여성 15 · 남성 15 */
export const FACE_COMBOS: FaceCombo[] = [
  { id: 'f01', label: '달빛 · 부드러움', gender: 'female', faceShape: '둥근 달형', eyes: '가늘고 길게', brows: '부드러운 일자', lips: '도톰한 입술', hair: '긴 생머리', point: '볼의 옅은 홍조' },
  { id: 'f02', label: '윤곽 · 글래머', gender: 'female', faceShape: '선명한 계란형', eyes: '짙은 쌍꺼풀', brows: '아치형', lips: '큼직한 입술', hair: '웨이브 긴 머리', point: '광대의 하이라이트' },
  { id: 'f03', label: '초승 · 아련함', gender: 'female', faceShape: '가는 턱선', eyes: '처진 눈매', brows: '얇은 눈썹', lips: '작고 선명', hair: '낮게 묶은 머리', point: '눈 밑의 옅은 그림자' },
  { id: 'f04', label: '수정 · 청량함', gender: 'female', faceShape: '반듯한 이마', eyes: '맑은 눈', brows: '자연스러운 결', lips: '생기 있는 입술', hair: '단발', point: '귀걸이 한 쌍' },
  { id: 'f05', label: '빛살 · 명랑', gender: 'female', faceShape: '동그란 볼', eyes: '웃을 때 접히는 눈', brows: '옅은 갈색', lips: '입꼬리 올라간 입술', hair: '높은 묶음', point: '주근깨' },
  { id: 'f06', label: '매력 · 개성', gender: 'female', faceShape: '각진 턱', eyes: '날카로운 눈매', brows: '짧고 진한', lips: '와인빛 입술', hair: '검은 숏컷', point: '눈썹 위의 작은 점' },
  { id: 'f07', label: '맑음 · 깨끗함', gender: 'female', faceShape: '무쌍의 편안한형', eyes: '맑은 무쌍', brows: '얇고 곧게', lips: '연한 코랄', hair: '옆가르마 긴 머리', point: '흰 셔츠 깃' },
  { id: 'f08', label: '수려 · 도드라짐', gender: 'female', faceShape: '긴 타원형', eyes: '눈꼬리 올라간', brows: '각 잡힌', lips: '붉은 입술', hair: '옆으로 넘긴 머리', point: '금빛 비녀' },
  { id: 'f09', label: '날렵함 · 차분', gender: 'female', faceShape: '샤프한 턱', eyes: '가느다란 눈', brows: '긴 눈썹', lips: '매트한 입술', hair: '낮은 똥머리', point: '검은 리본' },
  { id: 'f10', label: '윤슬 · 고혹', gender: 'female', faceShape: '부드러운 광대', eyes: '반쯤 감긴 눈', brows: '자연스러운 아치', lips: '윤기 있는 입술', hair: '물결 웨이브', point: '진주 귀걸이' },
  { id: 'f11', label: '유리 · 고요', gender: 'female', faceShape: '얇은 얼굴', eyes: '투명한 눈', brows: '옅은 회색', lips: '창백한 장밋빛', hair: '긴 생머리 반묶음', point: '은빛 머리핀' },
  { id: 'f12', label: '보석 · 미소', gender: 'female', faceShape: '작은 얼굴', eyes: '호선 눈매', brows: '도톰한 눈썹', lips: '복숭아빛', hair: '푸른빛 검정', point: '광대의 작은 점' },
  { id: 'f13', label: '세련 · 도회적', gender: 'female', faceShape: '정돈된 계란형', eyes: '또렷한 눈', brows: '일자 눈썹', lips: '브릭 컬러', hair: '단정한 단발', point: '얇은 금테 안경' },
  { id: 'f14', label: '새벽 · 결연함', gender: 'female', faceShape: '각진 이마', eyes: '짙은 눈동자', brows: '진한 눈썹', lips: '무채색 입술', hair: '묶지 않은 머리', point: '목선의 매듭' },
  { id: 'f15', label: '안정 · 온화', gender: 'female', faceShape: '둥근 사각형', eyes: '편안한 눈', brows: '완만한 아치', lips: '따뜻한 베이지', hair: '새치 섞인 머리', point: '한지빛 목도리' },
  { id: 'm01', label: '먹빛 · 카리스마', gender: 'male', faceShape: '단단한 턱', eyes: '짙은 눈매', brows: '두꺼운 직선', lips: '단단한 입술', hair: '짧은 검정', point: '왼쪽 눈썹의 작은 흉터' },
  { id: 'm02', label: '선비 · 온기', gender: 'male', faceShape: '긴 타원형', eyes: '부드러운 눈', brows: '완만한 눈썹', lips: '옅은 미소', hair: '상투', point: '미색 도포 깃' },
  { id: 'm03', label: '무예 · 단호', gender: 'male', faceShape: '각진 광대', eyes: '날카로운 눈', brows: '치켜 올라간', lips: '굳게 다문', hair: '묶은 긴 머리', point: '가죽 팔목' },
  { id: 'm04', label: '도령 · 청랑', gender: 'male', faceShape: '부드러운 계란형', eyes: '맑은 눈', brows: '자연스러운', lips: '옅은 장밋빛', hair: '쪽빛 댕기', point: '갓끈' },
  { id: 'm05', label: '안경 · 총명', gender: 'male', faceShape: '반듯한 얼굴', eyes: '지적인 눈', brows: '정돈된', lips: '차분한 입술', hair: '옆으로 넘긴 머리', point: '얇은 금테 안경' },
  { id: 'm06', label: '정장 · 신뢰', gender: 'male', faceShape: '넓은 이마', eyes: '또렷한 눈', brows: '곧은 눈썹', lips: '단정한 입술', hair: '짧은 정돈', point: '네이비 넥타이' },
  { id: 'm07', label: '달빛 · 서늘함', gender: 'male', faceShape: '얇은 턱', eyes: '반쯤 감긴', brows: '짧은 눈썹', lips: '무채색', hair: '긴 흑발', point: '은빛 노리개' },
  { id: 'm08', label: '도시 · 세련', gender: 'male', faceShape: '균형 잡힌', eyes: '편안한 눈', brows: '자연스러운 아치', lips: '옅은 미소', hair: '가르마', point: '회색 코트' },
  { id: 'm09', label: '동네 · 친근', gender: 'male', faceShape: '둥근 얼굴', eyes: '접히는 눈', brows: '옅은 갈색', lips: '입꼬리 올라간', hair: '짧고 편한', point: '닳은 야구모자' },
  { id: 'm10', label: '제복 · 절제', gender: 'male', faceShape: '각진 턱', eyes: '정면의 눈', brows: '수평', lips: '긴장한 입술', hair: '정돈된 단발', point: '금단추 제복' },
  { id: 'm11', label: '3D · 옥빛', gender: 'male', faceShape: '부드러운 3D 곡선', eyes: '큰 눈', brows: '둥근 눈썹', lips: '부드러운 입술', hair: '옥빛 하이라이트', point: '매끈한 피부 셰이딩' },
  { id: 'm12', label: '판타지 · 냉철', gender: 'male', faceShape: '샤프한 턱', eyes: '서늘한 눈', brows: '높은 아치', lips: '창백한 입술', hair: '은발', point: '자수 망토' },
  { id: 'm13', label: '산사 · 차분', gender: 'male', faceShape: '넉넉한 얼굴', eyes: '감은 듯한 눈', brows: '긴 눈썹', lips: '옅은 미소', hair: '짧은 스님 머리', point: '염주' },
  { id: 'm14', label: '청년 · 발랄', gender: 'male', faceShape: '동그란 볼', eyes: '웃는 눈', brows: '짧고 진한', lips: '밝은 입술', hair: '애쉬 브라운', point: '이어폰' },
  { id: 'm15', label: '중년 · 기품', gender: 'male', faceShape: '안정된 사각', eyes: '깊은 눈', brows: '회색 섞인', lips: '차분한 입술', hair: '새치 섞인 머리', point: '한지빛 목도리' },
];

export const EXPRESSIONS: ExpressionDef[] = [
  { key: 'neutral', label: '정면 기본', hint: '무표정에 가까운 기본 얼굴' },
  { key: 'smile', label: '웃음', hint: '입꼬리와 눈이 함께 풀리는 웃음' },
  { key: 'emphasis', label: '강조·단호', hint: '눈썹이 올라가고 시선이 곧아진 단호한 표정' },
  { key: 'frown', label: '찡그림·경고', hint: '미간이 좁아지고 입이 굳는 경고 표정' },
  { key: 'happy', label: '행복', hint: '눈이 접히고 광대가 올라간 표정' },
];

/**
 * 엔진 표정 키 → 대표 캐릭터 표정 이미지 키.
 * 강조는 단호(sharp), 찡그림은 경고(warning) 이미지가 그대로 맞고,
 * 행복은 전용 이미지가 없어 웃음 이미지에 밝은 색감을 얹어 씁니다.
 */
export const AVATAR_EXPRESSION_KEY: Record<ExpressionKey, AvatarExpressionKey> = {
  neutral: 'neutral',
  smile: 'smile',
  emphasis: 'sharp',
  frown: 'warning',
  happy: 'smile',
};

/** 확정 대표 캐릭터(해무리) 아바타 ID — 새 인물의 1순위 기본값 */
export const HAEMURI_AVATAR_ID = 'haemuri-hero';

export const CROPS = [
  { key: 'face', label: '가까운 얼굴', hint: '9:16에서 얼굴이 크게 잡히는 구도' },
  { key: 'upper', label: '상반신', hint: '어깨와 손까지 보이는 상담 구도' },
] as const;

export const TALK_STYLES: TalkStyle[] = [
  {
    id: 'warm',
    label: '다정한 상담',
    summary: '낮고 부드럽게, 문장 끝을 살짝 늘임',
    rate: 0.92,
    pitch: 1.02,
    ending: '…라고 생각해요.',
    sample: '오늘은 그 마음부터 들여다볼게요.',
  },
  {
    id: 'calm',
    label: '차분한 해설',
    summary: '또박또박, 근거를 먼저 말함',
    rate: 1.0,
    pitch: 0.96,
    ending: '…이 자리에서 나옵니다.',
    sample: '월주라는 자리를 먼저 보면 이해가 쉬워요.',
  },
  {
    id: 'bold',
    label: '한옥 카리스마',
    summary: '낮고 단호하게, 짧은 문장',
    rate: 0.88,
    pitch: 0.88,
    ending: '…지금 정하세요.',
    sample: '미룰수록 값이 올라갑니다.',
  },
  {
    id: 'bright',
    label: '밝은 동네 친구',
    summary: '가볍고 빠르게, 리듬을 살림',
    rate: 1.08,
    pitch: 1.1,
    ending: '…완전 그렇죠?',
    sample: '이거 진짜 많이들 물어보시더라고요.',
  },
];

export const AVATARS: AvatarDef[] = [
  {
    id: HAEMURI_AVATAR_ID,
    label: '해무리 대표',
    gender: 'female',
    src: '/avatars/haemuri-neutral.webp',
    note: '확정 캐릭터 · 5표정',
    fallback: ['#F1E0C4', '#B92B36'],
    expressions: {
      neutral: '/avatars/haemuri-neutral.webp',
      talking: '/avatars/haemuri-talking.webp',
      smile: '/avatars/haemuri-smile.webp',
      warning: '/avatars/haemuri-warning.webp',
      sharp: '/avatars/haemuri-sharp.webp',
    },
    profileSrc: '/avatars/haemuri-profile.webp',
    featured: true,
  },
  { id: 'female-hanbok-navy', label: '여성 · 한복 남색', gender: 'female', src: '/avatars/female-hanbok-navy.png', note: '한옥 상담 · 단정한 결', fallback: ['#1F2A44', '#E2BE79'] },
  { id: 'female-modern-office', label: '여성 · 현대 오피스', gender: 'female', src: '/avatars/female-modern-office.png', note: '이직 · 커리어 상담', fallback: ['#3C4560', '#CFD6E4'] },
  { id: 'female-webtoon-plum', label: '여성 · 웹툰 매화', gender: 'female', src: '/avatars/female-webtoon-plum.png', note: '연애 · 감정 상담', fallback: ['#7A3B48', '#F0C9B4'] },
  { id: 'male-3d-jade', label: '남성 · 3D 옥빛', gender: 'male', src: '/avatars/male-3d-jade.png', note: '가벼운 톤 · 3D', fallback: ['#1F4B45', '#D6B46A'] },
  { id: 'male-doryeong-moon', label: '남성 · 도령 달빛', gender: 'male', src: '/avatars/male-doryeong-moon.png', note: '사극 · 달빛', fallback: ['#2A3340', '#C8CFD6'] },
  { id: 'male-sansa-tea', label: '남성 · 산사 차', gender: 'male', src: '/avatars/male-sansa-tea.png', note: '차분한 해설 · 전통', fallback: ['#6B4A22', '#E2BE79'] },
];

export function avatarById(id: string | null): AvatarDef | undefined {
  if (!id) return undefined;
  return AVATARS.find((a) => a.id === id);
}

/** 대표 캐릭터 — 새 인물의 기본값 */
export const HERO_AVATAR: AvatarDef = AVATARS[0];

/** 아바타가 표정별 전용 이미지를 갖고 있으면 그 주소를, 없으면 null을 돌려줍니다. */
export function avatarExpressionSrc(
  avatar: AvatarDef | undefined,
  expression: AvatarExpressionKey,
): string | null {
  if (!avatar?.expressions) return null;
  return avatar.expressions[expression] ?? null;
}

/** 엔진 표정 키로 전용 이미지 주소를 찾습니다 (행복 → 웃음 이미지 등 매핑 포함). */
export function avatarExpressionSrcFor(
  avatar: AvatarDef | undefined,
  expression: ExpressionKey,
): string | null {
  return avatarExpressionSrc(avatar, AVATAR_EXPRESSION_KEY[expression]);
}

export function faceComboById(id: string | null): FaceCombo | undefined {
  if (!id) return undefined;
  return FACE_COMBOS.find((f) => f.id === id);
}

export function talkById(id: string): TalkStyle {
  return TALK_STYLES.find((t) => t.id === id) ?? TALK_STYLES[0];
}

export const AGE_BANDS: { id: '20s' | '30s' | '40s' | '50s' | '60s'; label: string }[] = [
  { id: '20s', label: '20대' },
  { id: '30s', label: '30대' },
  { id: '40s', label: '40대' },
  { id: '50s', label: '50대' },
  { id: '60s', label: '60대 이상' },
];

export const MEDIUMS: { id: 'photo' | 'webtoon' | 'oriental' | '3d'; label: string; summary: string }[] = [
  { id: 'photo', label: '실사 감성', summary: '사진처럼 사실적인 상담 인물' },
  { id: 'webtoon', label: '웹툰·2D', summary: '선이 살아 있는 2D 인물' },
  { id: 'oriental', label: '동양화', summary: '먹과 한지 결의 수묵 인물' },
  { id: '3d', label: '3D', summary: '부드러운 셰이딩의 3D 인물' },
];
