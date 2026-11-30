/**
 * 해무리 v4.0 — 홈 스토어프론트의 정적 데이터.
 *
 * 홈·검색·퀵메뉴·고민별 추천이 **같은 목록**을 봐야 하므로 여기 한 곳에 둡니다.
 * 문구는 모두 해요체이고, 효과·적중을 단정하지 않습니다.
 */
import type { PremiumId } from './premium';

export type StoreTab = 'home' | 'today' | 'saju' | 'compat' | 'profile';
export type SajuSub = 'chart' | 'reading' | 'element';

export type StoreTarget =
  | { kind: 'tab'; tab: StoreTab; sub?: SajuSub; anchor?: string }
  | { kind: 'premium'; id: PremiumId }
  | { kind: 'wiki'; id: string }
  | { kind: 'waitlist'; product?: PremiumId }
  | { kind: 'external'; href: string };

export interface StoreEntry {
  id: string;
  title: string;
  sub: string;
  /** 검색에 함께 걸리는 말 (동의어·오타 대비) */
  keywords: string[];
  target: StoreTarget;
}

export type QuickIcon =
  | 'sun'
  | 'newyear'
  | 'love'
  | 'money'
  | 'element'
  | 'luck'
  | 'book'
  | 'chart';

export interface QuickItem extends StoreEntry {
  label: string;
  caption: string;
  icon: QuickIcon;
}

/** 아이콘 퀵 메뉴 8종 — 홈의 두 번째 블록 */
export const QUICK_MENU: QuickItem[] = [
  {
    id: 'q-today',
    label: '오늘의 운세',
    caption: '100점 · 시간대',
    title: '오늘의 운세',
    sub: '100점 점수와 시간대 6구간, 30일 달력',
    keywords: ['오늘', '운세', '데일리', '점수', '시간대', '달력'],
    icon: 'sun',
    target: { kind: 'tab', tab: 'today' },
  },
  {
    id: 'q-newyear',
    label: '2027 신년운세',
    caption: '정미년 12달',
    title: '2027 신년 대운 리포트',
    sub: '정미년의 큰 흐름과 열두 달 지도',
    keywords: ['2027', '신년', '정미', '새해', '대운', '열두달', '토끼해'],
    icon: 'newyear',
    target: { kind: 'premium', id: 'newyear' },
  },
  {
    id: 'q-love',
    label: '연애·궁합',
    caption: '두 사람 비교',
    title: '연애·궁합',
    sub: '끌리는 사람, 부딪히는 자리, 함께 좋은 달',
    keywords: ['연애', '사랑', '궁합', '커플', '인연', '결혼', '썸'],
    icon: 'love',
    target: { kind: 'tab', tab: 'compat' },
  },
  {
    id: 'q-money',
    label: '재물·직업',
    caption: '돈의 그릇',
    title: '재물·직업 딥 리포트',
    sub: '버는 힘·모으는 힘·새는 구멍과 3년 로드맵',
    keywords: ['돈', '재물', '직업', '일', '연봉', '이직', '투자', '금전'],
    icon: 'money',
    target: { kind: 'premium', id: 'wealth' },
  },
  {
    id: 'q-element',
    label: '오행·기질',
    caption: '다섯 기운',
    title: '오행·기질',
    sub: '목·화·토·금·수로 보는 나의 결',
    keywords: ['오행', '기질', '성향', '목화토금수', '균형'],
    icon: 'element',
    target: { kind: 'tab', tab: 'saju', sub: 'element' },
  },
  {
    id: 'q-luck',
    label: '대운 흐름',
    caption: '10년 타임라인',
    title: '대운 흐름',
    sub: '지금 10년과 다음 10년, D-day',
    keywords: ['대운', '타임라인', '10년', '전환점', 'D-day'],
    icon: 'luck',
    target: { kind: 'tab', tab: 'saju', sub: 'reading', anchor: 'luck-timeline' },
  },
  {
    id: 'q-wiki',
    label: '운세백과',
    caption: '4편의 짧은 칼럼',
    title: '해무리 운세백과',
    sub: '일주·오행·대운·시각을 처음 읽는 분께',
    keywords: ['백과', '사전', '칼럼', '일주', '오행', '대운', '시각', '공부'],
    icon: 'book',
    target: { kind: 'wiki', id: 'ilju' },
  },
  {
    id: 'q-chart',
    label: '내 사주명식',
    caption: '네 기둥 한눈에',
    title: '내 사주명식',
    sub: '네 기둥과 여덟 글자, 오행 분포',
    keywords: ['명식', '사주', '팔자', '네기둥', '여덟글자', '만세력'],
    icon: 'chart',
    target: { kind: 'tab', tab: 'saju', sub: 'chart' },
  },
];

export interface ConcernCard extends StoreEntry {
  cta: string;
  meta: string[];
}

export interface Concern {
  id: 'love' | 'breakup' | 'money' | 'life';
  label: string;
  line: string;
  cards: ConcernCard[];
}

/** 고민별 AI 추천 — 네 칩 */
export const CONCERNS: Concern[] = [
  {
    id: 'love',
    label: '사랑·연애',
    line: '지금 마음에 가까운 쪽부터 천천히 읽어 봐요.',
    cards: [
      {
        id: 'c-love-report',
        title: '연애·궁합 심화 리포트',
        sub: '내가 끌리는 사람의 결, 인연이 움직이는 달, 오래 가는 약속 3개',
        keywords: ['연애', '사랑', '인연', '심화', '리포트'],
        meta: ['심화 3파트', '3,900원'],
        cta: '내용 보기',
        target: { kind: 'premium', id: 'love' },
      },
      {
        id: 'c-love-free',
        title: '두 사람 궁합 먼저 보기',
        sub: '상대를 고르면 대화 템포와 부딪히는 자리를 무료로 보여 드려요.',
        keywords: ['궁합', '커플', '비교', '무료'],
        meta: ['무료', '두 사람 비교'],
        cta: '궁합 보기',
        target: { kind: 'tab', tab: 'compat' },
      },
    ],
  },
  {
    id: 'breakup',
    label: '이별·고민',
    line: '마음이 복잡한 날엔, 관계의 구조부터 보면 조금 가벼워져요.',
    cards: [
      {
        id: 'c-breakup-compat',
        title: '그 사람과 나, 어디서 어긋났을까',
        sub: '생활 자리의 충·형·파·해와 결정 방식 차이를 무료 궁합에서 확인해요.',
        keywords: ['이별', '고민', '전연인', '어긋남', '궁합'],
        meta: ['무료', '관계 구조'],
        cta: '궁합 보기',
        target: { kind: 'tab', tab: 'compat' },
      },
      {
        id: 'c-breakup-love',
        title: '반복되는 연애 패턴 읽기',
        sub: '같은 사람에게 마음이 가는 이유와, 서운함이 쌓이는 자리를 짚어요.',
        keywords: ['이별', '패턴', '반복', '서운함', '연애'],
        meta: ['심화 3파트', '3,900원'],
        cta: '리포트 보기',
        target: { kind: 'premium', id: 'love' },
      },
    ],
  },
  {
    id: 'money',
    label: '돈·일',
    line: '돈은 쓰는 방식보다 새는 자리를 아는 게 먼저예요.',
    cards: [
      {
        id: 'c-money-wealth',
        title: '내 재물·직업 딥 리포트',
        sub: '버는 힘과 모으는 힘의 비율, 돈이 새는 달, 3년 로드맵',
        keywords: ['돈', '재물', '직업', '이직', '월급', '지출'],
        meta: ['심화 3파트', '3,900원'],
        cta: '내용 보기',
        target: { kind: 'premium', id: 'wealth' },
      },
      {
        id: 'c-money-newyear',
        title: '2027년 열두 달 지도',
        sub: '힘을 실을 달 셋과 속도를 줄일 달 둘을 미리 봐요.',
        keywords: ['2027', '신년', '돈', '일', '달'],
        meta: ['12개월', '9,900원'],
        cta: '신년 리포트',
        target: { kind: 'premium', id: 'newyear' },
      },
    ],
  },
  {
    id: 'life',
    label: '인생·미래',
    line: '큰 흐름을 알면, 지금 무엇을 심을지가 보여요.',
    cards: [
      {
        id: 'c-life-all',
        title: '인생 총운 올인원 3종',
        sub: '인생의 결, 10년 지도, 사람과 사랑, 전환점 3개, 2027 열두 달',
        keywords: ['인생', '미래', '총운', '올인원', '전환점'],
        meta: ['심화 5파트', '29,900원'],
        cta: '내용 보기',
        target: { kind: 'premium', id: 'allinone' },
      },
      {
        id: 'c-life-luck',
        title: '지금 10년, 다음 10년',
        sub: '대운 타임라인과 다음 흐름까지 남은 날을 무료로 봐요.',
        keywords: ['대운', '미래', '10년', '타임라인', '무료'],
        meta: ['무료', '대운 타임라인'],
        cta: '대운 보기',
        target: { kind: 'tab', tab: 'saju', sub: 'reading', anchor: 'luck-timeline' },
      },
    ],
  },
];

export interface RankItem extends StoreEntry {
  tags: string[];
  price: string;
  tone: 'navy' | 'gold' | 'coral' | 'mint';
}

/** BEST — 지금 가장 많이 펼쳐 보는 순서 (유료 상품 + 무료 기능) */
export const BEST_RANKS: RankItem[] = [
  {
    id: 'b-1',
    title: '2027 신년 대운 리포트',
    sub: '정미년의 큰 흐름과 열두 달',
    keywords: ['2027', '신년', '대운', '정미'],
    tags: ['인기 1위', '12월 한정'],
    price: '9,900원',
    tone: 'navy',
    target: { kind: 'premium', id: 'newyear' },
  },
  {
    id: 'b-2',
    title: '오늘의 운세',
    sub: '100점 · 시간대 6구간 · 30일',
    keywords: ['오늘', '운세', '무료'],
    tags: ['매일 찾는', '무료'],
    price: '무료',
    tone: 'gold',
    target: { kind: 'tab', tab: 'today' },
  },
  {
    id: 'b-3',
    title: '연애·궁합 심화',
    sub: '끌리는 사람과 오래 가는 약속',
    keywords: ['연애', '궁합', '사랑'],
    tags: ['이번 주 인기', '3파트'],
    price: '3,900원',
    tone: 'coral',
    target: { kind: 'premium', id: 'love' },
  },
  {
    id: 'b-4',
    title: '내 사주명식',
    sub: '네 기둥과 오행 분포 한눈에',
    keywords: ['명식', '사주', '오행'],
    tags: ['처음 오셨다면', '무료'],
    price: '무료',
    tone: 'mint',
    target: { kind: 'tab', tab: 'saju', sub: 'chart' },
  },
];

/** NEW — 이번 업데이트에서 새로 생긴 것 */
export const NEW_RANKS: RankItem[] = [
  {
    id: 'n-1',
    title: '해무리 운세백과',
    sub: '일주·오행·대운·시각, 4편의 짧은 칼럼',
    keywords: ['백과', '칼럼', '일주', '오행', '대운'],
    tags: ['신규', '4편'],
    price: '무료',
    tone: 'mint',
    target: { kind: 'wiki', id: 'ilju' },
  },
  {
    id: 'n-2',
    title: '고민별 AI 추천',
    sub: '사랑·이별·돈·미래에서 골라 보는 풀이',
    keywords: ['추천', '고민', 'AI'],
    tags: ['신규', '맞춤'],
    price: '무료',
    tone: 'gold',
    target: { kind: 'tab', tab: 'home', anchor: 'concern' },
  },
  {
    id: 'n-3',
    title: '출시 알림 받기 · 오픈 특가',
    sub: '정식 출시 때 가장 먼저 알려 드려요',
    keywords: ['출시', '알림', '오픈특가', '대기'],
    tags: ['신규', '오픈 특가'],
    price: '신청',
    tone: 'navy',
    target: { kind: 'waitlist' },
  },
];

export interface WikiArticle {
  id: string;
  no: string;
  title: string;
  kicker: string;
  minutes: number;
  summary: string;
  paragraphs: string[];
  takeaway: string;
}

/** 해무리 운세백과 — 입문자용 짧은 칼럼 4편 */
export const WIKI: WikiArticle[] = [
  {
    id: 'ilju',
    no: '01',
    title: '일주란? — 태어난 날의 두 글자',
    kicker: '사주를 처음 읽을 때 가장 먼저 보는 자리',
    minutes: 2,
    summary: '사주는 태어난 연·월·일·시를 각각 두 글자로 적어요. 그중 “나”를 가장 잘 보여 주는 자리가 태어난 날의 두 글자, 일주예요.',
    paragraphs: [
      '여덟 글자는 크게 네 기둥으로 나뉘어요. 태어난 해, 달, 날, 시각이 각각 한 기둥이고, 기둥마다 위 글자(천간)와 아래 글자(지지)가 한 자씩 있어요. 그래서 여덟 글자, 사주(四柱)예요.',
      '이 중에서 태어난 날의 위 글자를 ‘일간’이라고 불러요. 내 중심을 보여 주는 글자예요. 아래 글자는 ‘일지’로, 생활 자리·몸·가까운 관계를 읽는 자리로 봐요.',
      '일주는 60가지 조합이에요. 같은 일주라도 나머지 기둥과 오행 분포가 달라서 사람은 다 달라요. 그래서 “일주가 같으면 같은 사람”이라고 단정하지 않아요.',
      '해무리에서는 일간을 열 가지 캐릭터로 풀어 보여 드려요. 큰 나무, 촛불, 강물처럼요. 어려운 한자보다 그 느낌을 먼저 잡으면 사주가 훨씬 가까워져요.',
    ],
    takeaway: '일주는 “나”를 보는 첫 자리예요. 일간의 결을 알고 나머지 기둥을 함께 보면 훨씬 입체적으로 읽혀요.',
  },
  {
    id: 'ohaeng',
    no: '02',
    title: '오행 균형 — 많고 적음보다 편중',
    kicker: '목·화·토·금·수, 다섯 기운을 읽는 법',
    minutes: 3,
    summary: '오행이 골고루 있는 게 무조건 좋은 건 아니에요. 어디에 힘이 몰려 있고, 어디가 비어 있는지가 그 사람의 방식과 과제를 보여 줘요.',
    paragraphs: [
      '오행은 목(나무)·화(불)·토(흙)·금(쇠)·수(물) 다섯 기운이에요. 사주의 여덟 글자를 이 다섯 가지로 나눠 보면, 어떤 기운이 두껍고 어떤 기운이 얇은지 보여요.',
      '많은 기운은 그 사람이 자연스럽게 쓰는 힘이에요. 예를 들어 금이 많으면 정리·원칙·마무리에서 힘을 발휘해요. 대신 그 힘만으로 밀어붙이면 다른 기운이 필요한 순간에 답답해질 수 있어요.',
      '비어 있는 기운은 “없는 것”이 아니라 “의식해서 채워야 하는 것”에 가까워요. 수가 적으면 쉬는 시간·혼자 있는 시간·물가 산책처럼 수의 결을 일부러 넣어 주는 식이에요.',
      '중국·한국 명리에서 오행의 상생과 상극은 관계를 읽는 문법이에요. 목은 화를 살리고, 화는 토를 살려요. 반대로 목은 토를 누르고, 토는 수를 막아요. 이 관계가 사주 안에서 어떻게 얽히는지가 궁합과 운의 흐름으로 이어져요.',
    ],
    takeaway: '오행은 점수가 아니라 지도예요. 두꺼운 기운은 강점으로, 얇은 기운은 생활 속 보완으로 읽어 보세요.',
  },
  {
    id: 'daeun',
    no: '03',
    title: '대운 보는 법 — 10년마다 바뀌는 큰 흐름',
    kicker: '지금이 달릴 때인지, 다질 때인지',
    minutes: 3,
    summary: '대운은 10년 단위로 바뀌는 큰 흐름이에요. 오늘의 운세처럼 하루를 바꾸지는 않지만, 무엇을 심고 무엇을 미룰지 정하는 데 도움이 돼요.',
    paragraphs: [
      '대운은 태어난 달을 기준으로 계산해요. 남녀와 태어난 해의 음양에 따라 앞으로 가거나 뒤로 가며, 첫 대운이 시작되는 나이도 사람마다 달라요. 보통 만 나이로 표시해요.',
      '대운의 첫 글자는 그 10년의 큰 결을 만들고, 두 번째 글자는 그 안에서 구체적으로 드러나는 자리로 봐요. 해무리는 이 결을 “내 힘으로 길을 여는 10년”처럼 한 줄로 풀어 보여 드려요.',
      '시작일은 생일을 기준으로 어림한 날짜예요. 실제 체감은 그 전후 몇 달 사이에서 움직일 수 있어요. 그래서 날짜를 단정하기보다 “이 무렵부터 흐름이 바뀐다”로 읽는 게 좋아요.',
      '대운이 좋다고 아무것도 안 해도 되는 건 아니고, 무겁다고 아무것도 못 하는 것도 아니에요. 큰 흐름은 방향을 알려 주고, 실제 선택은 오늘의 행동에서 나와요.',
    ],
    takeaway: '대운은 10년짜리 날씨예요. 오늘 우산을 챙길지는 오늘의 운세에서 정하고, 대운에서는 계절을 봐요.',
  },
  {
    id: 'birthtime',
    no: '04',
    title: '태어난 시간 모를 때 — 삼주로 보는 법',
    kicker: '시각을 몰라도 사주는 읽을 수 있어요',
    minutes: 2,
    summary: '태어난 시각을 몰라도 괜찮아요. 여섯 글자(삼주)로도 충분히 읽을 수 있고, 해무리는 시각을 비워 둔 채 계산해요.',
    paragraphs: [
      '사주의 네 번째 기둥인 시주는 하루를 열두 시진으로 나눠 정해요. 자시(23~1시)부터 해시(21~23시)까지 두 시간 단위예요.',
      '시각을 모르면 시주를 비우고 세 기둥, 여섯 글자로 봐요. 성격·기질·관계·일의 방향은 세 기둥으로도 충분히 읽혀요. 다만 자녀·노년·아주 세밀한 타이밍은 시주가 있어야 더 또렷해져요.',
      '출생신고 기록, 가족이 기억하는 대략의 때, 병원 기록처럼 단서가 있으면 시진 하나를 골라 볼 수 있어요. 정확한 분까지 몰라도 시진 경계만 피하면 돼요.',
      '해무리는 시각을 모른다고 표시하면 삼주 모드로 계산하고, 그 사실을 화면과 공유 카드에 적어요. 모르는 것을 아는 척하지 않는 게 더 정확한 풀이예요.',
    ],
    takeaway: '시각이 없으면 삼주로 봐요. 없는 글자를 지어내지 않고, 있는 글자로 정직하게 읽는 편이 좋아요.',
  },
];

/** 검색 한 곳에서 찾을 수 있는 모든 항목 — 퀵메뉴·상품·백과·고민 추천 */
export const SEARCH_INDEX: StoreEntry[] = [
  ...QUICK_MENU,
  ...CONCERNS.flatMap((c) => c.cards),
  ...BEST_RANKS,
  ...NEW_RANKS,
  ...WIKI.map((w) => ({
    id: `w-${w.id}`,
    title: w.title,
    sub: w.summary,
    keywords: ['백과', '칼럼', w.kicker, ...w.title.split(/[\s—?,-]+/).filter(Boolean)],
    target: { kind: 'wiki' as const, id: w.id },
  })),
];

/**
 * 띄어쓰기·대소문자를 무시하고 제목 → 키워드 → 설명 순으로 찾습니다.
 * 여러 낱말로 찾으면 모든 낱말이 걸리는 항목만 남깁니다 (“오늘 운세” → “오늘의 운세”).
 */
export function searchStore(query: string, limit = 8): StoreEntry[] {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const scoreOf = (field: string, token: string) => {
    const f = field.replace(/\s+/g, '');
    if (f === token) return 100;
    if (f.startsWith(token)) return 80;
    if (f.includes(token)) return 60;
    return 0;
  };
  const scored = SEARCH_INDEX.map((entry) => {
    const title = entry.title.toLowerCase();
    const sub = entry.sub.toLowerCase();
    const keys = entry.keywords.map((k) => k.toLowerCase());
    let total = 0;
    for (const token of tokens) {
      const t = scoreOf(title, token);
      const k = Math.max(0, ...keys.map((key) => scoreOf(key, token))) * 0.7;
      const s = scoreOf(sub, token) * 0.3;
      const best = Math.max(t, k, s);
      if (best === 0) return { entry, score: 0 };
      total += best;
    }
    return { entry, score: total };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title));
  // 같은 제목이 여러 번 나오면 첫 항목만 남깁니다.
  const seen = new Set<string>();
  const out: StoreEntry[] = [];
  for (const { entry } of scored) {
    const key = `${entry.title}|${entry.target.kind}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(entry);
    if (out.length >= limit) break;
  }
  return out;
}
