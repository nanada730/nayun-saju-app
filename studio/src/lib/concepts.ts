/**
 * concepts.ts — AI 컨셉 빌더 「01 · 컨셉」의 10개 카테고리와 40개 컨셉 카드.
 * 카드 하나가 릴스 한 편의 뼈대가 됩니다. (훅 · 고민 · 톤 · 키워드)
 */
import type { ConceptCard, ConceptCategory } from './types';

export const CONCEPT_CATEGORIES: ConceptCategory[] = [
  { id: 'all', label: '전체', emoji: '✦', hint: '40개 컨셉 한 번에 보기' },
  { id: 'love', label: '사랑·연애', emoji: '💌', hint: '끌림 · 연락 · 확신' },
  { id: 'breakup', label: '이별·재회·다시 사랑', emoji: '🌙', hint: '미련 · 재회 · 이별 시기' },
  { id: 'marriage', label: '결혼·부부·비혼', emoji: '💍', hint: '확신 · 부부 · 비혼' },
  { id: 'career', label: '직장·이직·커리어', emoji: '🗂️', hint: '이직 · 적성 · 상사' },
  { id: 'business', label: '창업·1인사업·크리에이터', emoji: '🕯️', hint: '독립 · 콘텐츠 · 동업' },
  { id: 'money', label: '돈·생활경제·선택시기', emoji: '💰', hint: '새는 곳 · 소비 · 때' },
  { id: 'family', label: '부모·자녀·가족', emoji: '🏡', hint: '부모 · 자녀 · 형제' },
  { id: 'global', label: '해외·이주·다문화', emoji: '🧭', hint: '이주 · 유학 · 두 문화' },
  { id: 'self', label: '나다움·마음·관계', emoji: '🪞', hint: '자존감 · 경계 · 정체성' },
  { id: 'turning', label: '인생전환·계절운', emoji: '🌾', hint: '대운 · 세운 · 쉼' },
];

export const CONCEPT_CARDS: ConceptCard[] = [
  /* ── 사랑·연애 ── */
  {
    id: 'L1',
    category: 'love',
    title: '끌리는 사람마다 같은 자리에서 지쳐요',
    target: '20~30대 · 연애를 반복하는 사람',
    concern: '상대는 매번 다른데 지치는 이유가 같은 사람',
    tone: '다정한 해석 · 자책 덜어내기',
    hook: '상대는 매번 다른데, 지치는 자리는 같아요',
    keywords: ['끌림', '일지', '반복', '연애 패턴'],
  },
  {
    id: 'L2',
    category: 'love',
    title: '연락이 뜸해지면 먼저 무너지는 쪽',
    target: '연애 중 불안이 큰 사람',
    concern: '답장 속도 하나로 하루가 흔들리는 마음',
    tone: '차분한 위로 · 근거 있는 안심',
    hook: '답장이 늦으면 하루가 무너지는 사람이 있어요',
    keywords: ['불안', '연락', '기대', '관성'],
  },
  {
    id: 'L3',
    category: 'love',
    title: '좋아하는데 표현이 안 나가요',
    target: '표현이 서툰 20~40대',
    concern: '마음은 큰데 말이 목에서 멈추는 사람',
    tone: '담백한 설명 · 용기 대신 순서',
    hook: '마음은 큰데, 말은 목에서 멈춰요',
    keywords: ['표현', '식상', '관성', '말의 순서'],
  },
  {
    id: 'L4',
    category: 'love',
    title: '사귀기 전 그 두 달이 제일 길어요',
    target: '썸이 길어지는 사람',
    concern: '확신을 못 얻어 관계가 멈춰 있는 시간',
    tone: '가벼운 통찰 · 타이밍 중심',
    hook: '썸이 길어지는 건 마음이 아니라 타이밍이에요',
    keywords: ['썸', '확신', '타이밍', '궁합'],
  },

  /* ── 이별·재회 ── */
  {
    id: 'B1',
    category: 'breakup',
    title: '헤어진 뒤에도 계산을 다시 해요',
    target: '이별 직후 20~30대',
    concern: '그 사람이 보고 싶은 건지, 못 한 말이 남은 건지',
    tone: '조용한 정리 · 미련의 이름 붙이기',
    hook: '보고 싶은 게 아니라, 못 한 말이 남은 거예요',
    keywords: ['재회', '미련', '합과 충', '미완의 대화'],
  },
  {
    id: 'B2',
    category: 'breakup',
    title: '다시 만나면 달라질까요',
    target: '재회를 고민하는 20~40대',
    concern: '같은 사람과 다시 시작해도 반복될까 봐',
    tone: '균형 잡힌 판단 · 조건 제시',
    hook: '다시 만나도 같은 자리로 돌아오는 이유가 있어요',
    keywords: ['재회', '반복', '궁합', '조심할 달'],
  },
  {
    id: 'B3',
    category: 'breakup',
    title: '이별을 미루는 사람의 달력',
    target: '헤어질 때를 못 정하는 사람',
    concern: '이미 마음은 정했는데 말을 못 꺼내는 상태',
    tone: '단호하지만 따뜻한 정리',
    hook: '이별을 미루는 데도 달력이 있어요',
    keywords: ['이별', '타이밍', '세운', '결단'],
  },
  {
    id: 'B4',
    category: 'breakup',
    title: '차인 사람보다 오래 남는 쪽',
    target: '먼저 정리한 사람',
    concern: '미안함이 오래 남는 사람의 밤',
    tone: '낮은 목소리 · 죄책감 덜기',
    hook: '먼저 정리한 사람이 더 오래 남기도 해요',
    keywords: ['죄책감', '정리', '마음', '관계'],
  },

  /* ── 결혼·부부·비혼 ── */
  {
    id: 'M1',
    category: 'marriage',
    title: '결혼할 사람인지 확신이 안 서요',
    target: '결혼을 앞둔 30대',
    concern: '좋은 사람인데 확신이 없다는 죄책감',
    tone: '확신 대신 기준 · 안심',
    hook: '확신이 안 서는 건 사랑이 부족해서가 아니에요',
    keywords: ['결혼', '확신', '배우자궁', '기준'],
  },
  {
    id: 'M2',
    category: 'marriage',
    title: '결혼은 했는데 둘이 안 맞아요',
    target: '기혼 30~50대',
    concern: '같은 집에 사는데 자꾸 어긋나는 생활',
    tone: '생활 밀착 · 구체적 제안',
    hook: '안 맞는 건 성격이 아니라 생활의 속도예요',
    keywords: ['부부', '생활', '속도', '궁합'],
  },
  {
    id: 'M3',
    category: 'marriage',
    title: '안 하는 게 나을까요',
    target: '비혼을 고민하는 30~40대',
    concern: '주변의 압박과 내 마음 사이',
    tone: '존중 · 선택의 근거',
    hook: '결혼을 안 하는 결심에도 근거가 필요해요',
    keywords: ['비혼', '선택', '자리', '기준'],
  },
  {
    id: 'M4',
    category: 'marriage',
    title: '아이를 가질 때를 못 정하겠어요',
    target: '임신 시기를 고민하는 부부',
    concern: '나이와 마음과 형편이 서로 다른 속도',
    tone: '차분한 시간 안내',
    hook: '아이를 가질 때는 마음보다 달력이 먼저예요',
    keywords: ['자녀', '시기', '세운', '준비'],
  },

  /* ── 직장·이직·커리어 ── */
  {
    id: 'C1',
    category: 'career',
    title: '이직할 때를 못 정하겠어요',
    target: '3~10년차 직장인',
    concern: '옮겨도 같을까 봐 못 움직이는 상태',
    tone: '실무적 · 타이밍 중심',
    hook: '이직하고 싶은 게 아니라, 지금 자리가 안 맞는 걸 수도 있어요',
    keywords: ['이직', '관성', '10년 구간', '타이밍'],
  },
  {
    id: 'C2',
    category: 'career',
    title: '그 상사 앞에서만 말이 꼬여요',
    target: '20~40대 조직 생활자',
    concern: '실력 문제가 아닌데 작아지는 자리',
    tone: '공감 · 자리 설명',
    hook: '그 사람 앞에서만 말이 꼬이는 덴 이유가 있어요',
    keywords: ['상사', '관성', '기준', '비겁'],
  },
  {
    id: 'C3',
    category: 'career',
    title: '잘하는 일과 오래 할 일이 달라요',
    target: '적성을 찾는 20~30대',
    concern: '칭찬받는 일이 지치는 이유',
    tone: '정리형 · 적성 재정의',
    hook: '잘하는 일과 오래 할 수 있는 일은 달라요',
    keywords: ['적성', '식상', '인성', '직업'],
  },
  {
    id: 'C4',
    category: 'career',
    title: '면접만 보면 실력이 사라져요',
    target: '취업 준비생 · 이직 면접자',
    concern: '준비한 말이 사라지는 긴장',
    tone: '짧은 호흡 · 실전 팁',
    hook: '면접에서 실력이 사라지는 건 준비 부족이 아니에요',
    keywords: ['면접', '긴장', '기준', '말'],
  },

  /* ── 창업·1인사업·크리에이터 ── */
  {
    id: 'S1',
    category: 'business',
    title: '회사를 그만두고 시작해도 될까요',
    target: '창업을 앞둔 30~40대',
    concern: '안정과 도전 사이의 계산',
    tone: '현실적 · 조건 정리',
    hook: '그만둘 때와 시작할 때는 달라요',
    keywords: ['창업', '독립', '세운', '준비'],
  },
  {
    id: 'S2',
    category: 'business',
    title: '혼자 하는 일이 안 풀려요',
    target: '1인사업 1~3년차',
    concern: '열심히 하는데 문의가 없다',
    tone: '실행 중심 · 달력 제안',
    hook: '혼자 하는 일이 안 풀리는 건 실력이 아니라 때예요',
    keywords: ['1인사업', '문의', '좋은 달', '재성'],
  },
  {
    id: 'S3',
    category: 'business',
    title: '콘텐츠가 안 늘어요',
    target: '크리에이터 · 마케터',
    concern: '소재는 많은데 꺼내지 못하는 상태',
    tone: '가볍고 리드미컬하게',
    hook: '콘텐츠가 안 늘어나는 건 소재가 없어서가 아니에요',
    keywords: ['콘텐츠', '식상', '소재', '루틴'],
  },
  {
    id: 'S4',
    category: 'business',
    title: '동업이 자꾸 어긋나요',
    target: '동업 중인 30~50대',
    concern: '사람 문제인지 몫의 문제인지',
    tone: '냉정한 정리 · 관계의 경계',
    hook: '동업이 어긋나는 건 사이가 아니고 몫이에요',
    keywords: ['동업', '비겁', '재성', '몫'],
  },

  /* ── 돈·생활경제·선택시기 ── */
  {
    id: 'P1',
    category: 'money',
    title: '버는 만큼 안 남아요',
    target: '30~40대 직장인',
    concern: '통장은 그대로인데 바쁜 하루',
    tone: '숫자 중심 · 부담 없이',
    hook: '버는 방식과 모으는 방식은 따로 움직여요',
    keywords: ['재성', '식상', '새는 곳', '저축'],
  },
  {
    id: 'P2',
    category: 'money',
    title: '사고 나면 편하고 나중에 후회해요',
    target: '20~40대 소비자',
    concern: '결제 직후의 안도와 다음 날의 무거움',
    tone: '해석 · 자책 대신 구조',
    hook: '필요해서 산 게 아닌데 편해지는 순간이 있어요',
    keywords: ['소비', '인성', '겁재', '채우기'],
  },
  {
    id: 'P3',
    category: 'money',
    title: '집을 살 때를 못 정하겠어요',
    target: '내 집 마련을 고민하는 30~40대',
    concern: '지금인지, 한 해 더 기다리는 게 맞는지',
    tone: '차분한 판단 · 시기 중심',
    hook: '집은 마음이 아니라 달력으로 정해요',
    keywords: ['부동산', '시기', '세운', '대운'],
  },
  {
    id: 'P4',
    category: 'money',
    title: '돈이 들어오는 달이 따로 있어요',
    target: '자영업 · 프리랜서',
    concern: '같은 노력인데 어떤 달은 조용한 이유',
    tone: '명랑한 해석 · 계획 제안',
    hook: '같은 노력인데 어떤 달엔 문의가 몰려요',
    keywords: ['매출', '좋은 달', '조심할 달', '2027'],
  },

  /* ── 부모·자녀·가족 ── */
  {
    id: 'F1',
    category: 'family',
    title: '부모 앞에서만 말이 작아져요',
    target: '20~40대 자녀',
    concern: '어른이 되어도 남는 그 자리',
    tone: '낮고 따뜻하게 · 자리 설명',
    hook: '어른이 되어도 부모 앞에서는 말이 작아져요',
    keywords: ['월주', '인성', '부모', '인정'],
  },
  {
    id: 'F2',
    category: 'family',
    title: '아이에게 내 말투가 나와요',
    target: '어린 자녀를 둔 부모',
    concern: '듣기 싫던 말이 내 입에서 나오는 순간',
    tone: '반성 대신 이해 · 구체적 연습',
    hook: '듣기 싫었던 말이 내 입에서 나와요',
    keywords: ['월주', '자녀', '말투', '반복'],
  },
  {
    id: 'F3',
    category: 'family',
    title: '형제 사이에서 내 몫이 늘 부족해요',
    target: '형제자매가 있는 30~50대',
    concern: '오래된 서열과 지금의 몫',
    tone: '담담한 정리 · 새 기준',
    hook: '형제 사이의 서열은 지금도 작동해요',
    keywords: ['비겁', '형제', '몫', '서열'],
  },
  {
    id: 'F4',
    category: 'family',
    title: '집에서만 말이 어긋나요',
    target: '가족과 사는 모든 세대',
    concern: '밖에서는 통하는데 집에서만 어긋나는 대화',
    tone: '생활 밀착 · 안심 먼저',
    hook: '밖에서는 잘 통하는데 집에서만 말이 어긋나요',
    keywords: ['월주', '일주', '가정', '소통'],
  },

  /* ── 해외·이주·다문화 ── */
  {
    id: 'G1',
    category: 'global',
    title: '해외로 나가면 달라질까요',
    target: '이주를 고민하는 20~40대',
    concern: '도망인지 기회인지 헷갈리는 마음',
    tone: '솔직한 질문 · 조건 정리',
    hook: '해외로 나가면 달라질까요, 자리가 달라질까요',
    keywords: ['이주', '역마', '자리', '준비'],
  },
  {
    id: 'G2',
    category: 'global',
    title: '외국에서 일이 더 잘 풀려요',
    target: '해외 커리어를 보는 30대',
    concern: '한국에서는 답답했던 일이 밖에서 풀리는 이유',
    tone: '분석적 · 기회 중심',
    hook: '어떤 사람은 국경을 넘을 때 힘이 붙어요',
    keywords: ['해외', '역마', '커리어', '기회'],
  },
  {
    id: 'G3',
    category: 'global',
    title: '두 문화 사이에서 자란 아이의 자리',
    target: '다문화 가정 부모',
    concern: '아이의 정체성과 언어',
    tone: '조심스럽고 다정하게',
    hook: '두 문화 사이에 있는 건 약점이 아니에요',
    keywords: ['다문화', '정체성', '언어', '자리'],
  },
  {
    id: 'G4',
    category: 'global',
    title: '유학 시기를 못 정하겠어요',
    target: '유학 준비생 · 학부모',
    concern: '빠르게 가야 할지, 한 해 더 두어야 할지',
    tone: '실무적 · 시기 중심',
    hook: '유학은 실력보다 시기에서 갈려요',
    keywords: ['유학', '시기', '세운', '준비'],
  },

  /* ── 나다움·마음·관계 ── */
  {
    id: 'N1',
    category: 'self',
    title: '사람들 사이에서 자꾸 작아져요',
    target: '관계에서 지치는 20~40대',
    concern: '모임이 끝나면 혼자 정리하는 피로',
    tone: '느린 호흡 · 해석',
    hook: '사람들 사이에서 작아지는 건 성격이 아니에요',
    keywords: ['자존감', '비겁', '관성', '경계'],
  },
  {
    id: 'N2',
    category: 'self',
    title: '칭찬을 못 받아요',
    target: '칭찬이 어색한 사람',
    concern: '좋다는 말이 자꾸 부담으로 남는 이유',
    tone: '부드러운 통찰',
    hook: '칭찬이 부담스러운 덴 이유가 있어요',
    keywords: ['칭찬', '인성', '기대', '자리'],
  },
  {
    id: 'N3',
    category: 'self',
    title: '기분이 남의 기분 같아요',
    target: '감정을 잘 모르는 사람',
    concern: '내가 화난 건지 상대가 화난 건지',
    tone: '차분한 구분 · 경계 연습',
    hook: '오늘 기분이 내 기분인지 모르겠어요',
    keywords: ['감정', '경계', '관성', '식상'],
  },
  {
    id: 'N4',
    category: 'self',
    title: '나는 어떤 사람인가요',
    target: '정체성을 찾는 20~30대',
    concern: '설명은 많은데 정작 나를 모르는 상태',
    tone: '탐색 · 여덟 글자로 설명',
    hook: '내 설명은 많은데, 정작 나를 모르겠어요',
    keywords: ['정체성', '여덟 글자', '일간', '자리'],
  },

  /* ── 인생전환·계절운 ── */
  {
    id: 'T1',
    category: 'turning',
    title: '올해가 유난히 무거워요',
    target: '한 해가 버거운 모든 세대',
    concern: '작년엔 되던 일이 올해는 안 되는 이유',
    tone: '낮은 위로 · 세운 설명',
    hook: '작년엔 되던 일이 올해는 안 될 때가 있어요',
    keywords: ['세운', '2027', '조심할 달', '속도'],
  },
  {
    id: 'T2',
    category: 'turning',
    title: '10년이 바뀌는 해',
    target: '40~50대 전환점',
    concern: '오래 하던 일을 접어야 할 것 같은 감각',
    tone: '정돈된 목소리 · 정리 중심',
    hook: '10년의 흐름과 1년의 흐름이 겹칠 때가 있어요',
    keywords: ['대운', '10년 구간', '정리', '전환'],
  },
  {
    id: 'T3',
    category: 'turning',
    title: '쉬어야 할 때인데 불안해요',
    target: '번아웃 직전의 30~40대',
    concern: '멈추면 뒤처질 것 같은 두려움',
    tone: '느린 안심 · 쉼의 근거',
    hook: '쉬는 게 게을러서가 아닌 달이 있어요',
    keywords: ['쉼', '인성', '식상', '회복'],
  },
  {
    id: 'T4',
    category: 'turning',
    title: '모든 걸 끝내고 싶은 밤',
    target: '인생 전환을 고민하는 사람',
    concern: '이직·이별·이사를 한꺼번에 하고 싶은 마음',
    tone: '단호하지만 촘촘하게',
    hook: '끝내고 싶은 밤이 왔다면, 순서부터 정해요',
    keywords: ['전환', '정리', '순서', '세운'],
  },
];

export function conceptsOf(categoryId: ConceptCategory['id']): ConceptCard[] {
  return categoryId === 'all'
    ? CONCEPT_CARDS
    : CONCEPT_CARDS.filter((c) => c.category === categoryId);
}

export function conceptById(id: string | null): ConceptCard | undefined {
  if (!id) return undefined;
  return CONCEPT_CARDS.find((c) => c.id === id);
}

/** 대상·고민 검색 */
export function searchConcepts(keyword: string, categoryId: ConceptCategory['id'] = 'all'): ConceptCard[] {
  const base = conceptsOf(categoryId);
  const q = keyword.trim();
  if (!q) return base;
  const tokens = q.split(/\s+/).filter(Boolean);
  return base.filter((card) => {
    const hay = [card.title, card.target, card.concern, card.hook, ...card.keywords].join(' ');
    return tokens.some((t) => hay.includes(t));
  });
}
