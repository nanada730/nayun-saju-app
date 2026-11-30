/**
 * v3.1 — 프리미엄 리포트(유료 상품) 정의와 심화 콘텐츠 조립.
 *
 * 원칙 (수익화 리서치 §3-3)
 * - 무료는 **완결된 문장**. 잠금 블록은 **선명한 소제목 + 분량 배지 + 질문형 후킹**만 노출합니다.
 * - 잠금 블록의 블러는 **실제 리포트의 첫 두 줄**입니다. 자리표시 문장을 쓰지 않습니다.
 * - 유료 본문은 무료 풀이 문장을 다시 쓰지 않습니다. 무료에서는 보지 못한 각도(행동 순서·수치·시기)로 씁니다.
 * - 모든 심화 내용은 원국·세운·대운 규칙표에서 결정적으로 나옵니다. 난수 없음.
 * - 효과 보장·단정 표현(적중·100%·보장·무조건 등)은 쓰지 않습니다.
 */
import { calculateFourPillars, getTenGod } from 'manseryeok';
import {
  BRANCH_ELEMENT,
  BRANCHES_HANJA,
  ELEMENT_CONTROLS,
  ELEMENT_GENERATES,
  STEMS_HANJA,
  STEM_ELEMENT,
  branchRelation,
  type Branch,
  type Element,
  type Stem,
} from './data';
import { currentAge, todayInSeoul, type ChartResult } from './engine';
import {
  compatibility,
  luckTimeline,
  nextLuckDday,
  yearFortune,
  type CompatibilityResult,
} from './forecast';
import { DAY_MASTER, PLAIN_GROUP, TEN_GOD_READING } from './readings';
import { ieyo, josa } from './text';
import { loveCard } from './voice';

export type PremiumId = 'newyear' | 'wealth' | 'love' | 'allinone';

/** 분량 단위 — 목차와 본문 배지가 같은 값을 쓰도록 한 곳에서 정합니다. */
export type PartUnit = '문단' | '줄' | '개월';

export interface PremiumPart {
  no: string;
  title: string;
  /** 질문형 후킹 — 블러 위에 선명하게 노출합니다. */
  hook: string;
  /** 실제 본문 분량 — 목차·본문 배지·잠금 카드가 모두 이 값을 씁니다. */
  lines: number;
  unit: PartUnit;
}

export interface PremiumProduct {
  id: PremiumId;
  title: string;
  short: string;
  /** 원 */
  price: number;
  priceLabel: string;
  badge?: string;
  /** 질문형 후킹 카피 */
  hook: string;
  /** 분량 배지 — '심화 3파트' 등 */
  partLabel: string;
  parts: PremiumPart[];
  /** 상품 상세 시트의 '포함 내용' */
  includes: string[];
  /** 풀이 탭 / 궁합 탭 중 어디에 붙는지 */
  where: 'reading' | 'compat' | 'both';
}

/**
 * 궁합 리포트의 파트 제목 — **상품 정의(목차·소개)**와 **본문 제목**이 이 상수를 같이 씁니다.
 * 상대를 고른 모드에서는 목차·소개·잠금 카드·본문이 모두 이 제목을 씁니다. (v3.1.2)
 */
export const LOVE_HEADINGS = {
  solo: ['끌리는 사람과 반복되는 패턴', '인연이 움직이는 때', '오래 가는 3가지 약속'],
  partner: ['두 사람의 기질 지도', '부딪히는 구조와 두 사람이 함께 움직이기 좋은 달', '오래 가는 3가지 약속'],
} as const;

/** 혼자 볼 때(내 연애) 목차 */
export const LOVE_PARTS_SOLO: PremiumPart[] = [
  { no: '01', title: LOVE_HEADINGS.solo[0], hook: '왜 같은 사람에게 자꾸 마음이 갈까요?', lines: 4, unit: '문단' },
  { no: '02', title: LOVE_HEADINGS.solo[1], hook: '다음 흐름은 몇 월부터 움직일까요?', lines: 4, unit: '문단' },
  { no: '03', title: LOVE_HEADINGS.solo[2], hook: '이 관계를 지키는 규칙은 무엇일까요?', lines: 3, unit: '줄' },
];

/** 상대를 고른 모드(궁합) 목차 — 본문 분량과 1:1로 맞춘 값입니다. */
export const LOVE_PARTS_PARTNER: PremiumPart[] = [
  { no: '01', title: LOVE_HEADINGS.partner[0], hook: '두 사람은 어디가 닮고, 어디서 어긋날까요?', lines: 4, unit: '문단' },
  { no: '02', title: LOVE_HEADINGS.partner[1], hook: '두 사람이 부딪히는 자리와, 함께 움직이기 좋은 달은 언제일까요?', lines: 5, unit: '문단' },
  { no: '03', title: LOVE_HEADINGS.partner[2], hook: '이 관계를 지키는 규칙은 무엇일까요?', lines: 3, unit: '줄' },
];

export const LOVE_INCLUDES_SOLO: string[] = [
  '내가 끌리는 사람의 결과 관계에서 반복되는 패턴',
  '인연이 움직이기 쉬운 달 3곳 (내 사주와 세운의 관계)',
  '가까워지는 속도, 서운함이 쌓이는 자리, 곁에 두면 좋은 사람',
  '오래 가는 약속 3개 — 다툰 날의 대화 순서까지',
];

/** 상대를 고른 모드의 '이런 내용이 들어 있어요' — 목차·본문과 같은 내용만 적습니다. */
export const LOVE_INCLUDES_PARTNER: string[] = [
  '두 사람의 기질 지도 — 오행의 결, 돈·시간 감각, 갈등 회복 속도, 사람 사이 경계',
  '부딪히는 구조 — 생활 자리의 충·형·파·해와 결정 방식 차이, 줄이는 순서 3단계',
  '두 사람에게 함께 좋은 달 3곳과 조심할 달 1곳 (두 명식의 월별 점수 평균)',
  '오래 가는 약속 3개 — 다툰 날의 대화 순서까지',
];

export const PREMIUM_PRODUCTS: PremiumProduct[] = [
  {
    id: 'newyear',
    title: '2027 신년 대운 리포트',
    short: '2027 신년',
    price: 9900,
    priceLabel: '9,900원',
    badge: '12~1월 시즌 상품',
    hook: '2027년, 내게 가장 좋은 달은 몇 월일까요?',
    partLabel: '심화 3파트 · 열두 달',
    where: 'both',
    parts: [
      {
        no: '01',
        title: '2027년의 큰 흐름',
        hook: '2027년, 내가 눌리는 곳과 뚫리는 곳은 어디일까요?',
        lines: 4,
        unit: '문단',
      },
      {
        no: '02',
        title: '열두 달 지도',
        hook: '12개월을 50·65·40점 기준으로 나눠 봤어요. 내 좋은 달은 몇 월일까요?',
        lines: 12,
        unit: '개월',
      },
      {
        no: '03',
        title: '좋은 달 3 · 조심할 달 2',
        hook: '힘을 실을 달 셋, 속도를 줄일 달 둘 — 어느 달일까요?',
        lines: 5,
        unit: '줄',
      },
    ],
    includes: [
      '2027년 세운(정미년)과 내 일간의 관계 풀이 4문단',
      '1~12월 월별 흐름 12칸 — 달마다 점수·테마·행동 한 줄',
      '좋은 달 3곳과 조심할 달 2곳, 그리고 그 달에 할 행동 1개',
      '계산 근거: 세운 천간·지지와 내 일지의 합·충 관계',
    ],
  },
  {
    id: 'wealth',
    title: '내 재물·직업 딥 리포트',
    short: '재물·직업',
    price: 3900,
    priceLabel: '3,900원',
    hook: '내 돈이 새는 구멍은 어디일까요?',
    partLabel: '심화 3파트',
    where: 'reading',
    parts: [
      { no: '01', title: '내 돈의 그릇', hook: '버는 힘과 모으는 힘, 어느 쪽이 클까요?', lines: 4, unit: '문단' },
      { no: '02', title: '새는 구멍', hook: '내 돈은 어디서, 어느 달에 새기 쉬울까요?', lines: 4, unit: '문단' },
      { no: '03', title: '일과 3년 로드맵', hook: '3년 뒤에 남는 것은 무엇일까요?', lines: 3, unit: '줄' },
    ],
    includes: [
      '재물의 그릇 판정 — 버는 힘·모으는 힘·나누는 힘의 비율',
      '돈이 새는 방식과 그 구멍이 커지는 달 2곳',
      '새는 금액을 막는 순서 (고정비 → 변동비 → 사람 비용)',
      '3년 로드맵: 세운의 테마, 잘 맞는 일, 지금 할 일 1개',
    ],
  },
  {
    id: 'love',
    title: '연애·궁합 심화 리포트',
    short: '연애·궁합',
    price: 3900,
    priceLabel: '3,900원',
    hook: '우리, 어디서 부딪히고 어디서 오래 갈까요?',
    partLabel: '심화 3파트',
    where: 'both',
    parts: LOVE_PARTS_SOLO,
    includes: LOVE_INCLUDES_SOLO,
  },
  {
    id: 'allinone',
    title: '인생 총운 올인원 3종',
    short: '인생 총운',
    price: 29900,
    priceLabel: '29,900원',
    badge: '5파트 · 29,900원',
    hook: '내 사주 하나로, 인생의 큰 지도까지 볼까요?',
    partLabel: '심화 5파트 · 올인원',
    where: 'reading',
    parts: [
      { no: '01', title: '인생의 결', hook: '타고난 강점은 어떤 장면에서 드러날까요?', lines: 5, unit: '문단' },
      { no: '02', title: '일과 돈 10년 지도', hook: '지금 구간과 다음 구간에 무엇을 심어야 할까요?', lines: 5, unit: '문단' },
      { no: '03', title: '사람과 사랑', hook: '곁에 두면 좋은 사람은 어떤 사람일까요?', lines: 4, unit: '문단' },
      { no: '04', title: '인생 전환점 3개', hook: '방향이 크게 바뀌는 세 구간은 언제일까요?', lines: 3, unit: '줄' },
      { no: '05', title: '2027 열두 달 요약', hook: '2027년, 어느 달에 힘을 싣고 어느 달에 쉬어야 할까요?', lines: 12, unit: '개월' },
    ],
    includes: [
      '인생의 결 — 강점이 드러나는 장면, 그림자가 드러나는 장면, 평생의 과제',
      '대운 10년 지도 — 지금 구간과 다음 구간의 테마, 넘어가기 전에 정리할 것',
      '사람과 사랑 — 사람을 고르는 기준, 가까워지는 속도, 서운함이 쌓이는 자리',
      '인생 전환점 3개 — 방향이 바뀌는 시기와 준비',
      '2027년 열두 달 요약 (신년 리포트 전체 포함)',
    ],
  },
];

/**
 * 상품 정의를 가져옵니다.
 * 궁합(love)은 상대를 고른 모드인지에 따라 목차·소개가 달라집니다 — 본문과 항상 같은 값을 쓰기 위해
 * 상품을 부를 때 입력(input)을 같이 넘깁니다. (v3.1.2)
 */
export function premiumById(id: PremiumId, input?: PremiumInput): PremiumProduct {
  const found = PREMIUM_PRODUCTS.find((p) => p.id === id);
  if (!found) throw new Error(`unknown premium product: ${id}`);
  if (id === 'love' && input?.partner) {
    return { ...found, parts: LOVE_PARTS_PARTNER, includes: LOVE_INCLUDES_PARTNER };
  }
  return found;
}

/** 제목만 필요할 때 쓰는 목차 항목 — 파트 번호로 제목을 찾습니다. */
export function loveHeading(no: string, partner: boolean): string {
  const list = partner ? LOVE_HEADINGS.partner : LOVE_HEADINGS.solo;
  const idx = Number(no) - 1;
  return list[idx] ?? '';
}

/** 결제 버튼 위에 반드시 보이는 고지 (전자상거래법 제13·17조 · 참고용) */
export const PREMIUM_NOTICE = [
  '이 리포트는 전통 명리학 규칙표로 계산한 참고·자기성찰용 콘텐츠예요. 의료·재무·법률 결정을 대신하지 않아요.',
  '지금은 스토어 정식 출시 전이라 실제 결제가 이뤄지지 않아요. 정식 출시 시 인앱결제(Apple·Google)로 열리고, 가격은 출시 시점에 다시 안내해요.',
  '디지털 콘텐츠라 제공이 시작되면 청약철회가 제한될 수 있어요. 대신 결제 전에 무료 풀이 전체(4블록)와 목차·분량을 모두 보여 드려요.',
  '한 번 산 리포트는 기기에 보관되고, 같은 리포트를 다시 결제하지 않아요. 구독·코인 없음.',
];

export const PREVIEW_LABEL = '개발자 검수용 미리보기';
export const PREVIEW_ON_LABEL = '미리보기 켜짐 · 실제 내용을 보는 중';
export const PREVIEW_NOTE =
  '모든 사용자에게 같은 조건으로 열려 있는 검수용 화면이에요. 실제 결제 없이 심화 내용 전체를 확인할 수 있고, 이 설정은 이 기기에만 저장돼요.';

/* ------------------------------------------------------------------ */
/* 1. 월별 흐름 (2027 신년 리포트의 뼈대)                               */
/* ------------------------------------------------------------------ */

export interface MonthOutlook {
  month: number;
  label: string;
  pillar: { korean: string; hanja: string; stem: Stem; branch: Branch };
  tenGod: string;
  score: number;
  headline: string;
  /** 02 목록에 쓰는 조언 — 달마다 다르게 */
  advice: string;
  /** 03 목록에 쓰는 그 달의 행동 1개 — 02와 같은 문장을 쓰지 않습니다 */
  plan: string;
}

const MONTH_THEME: Record<string, string> = {
  비견: '내 속도로 밀어붙이기 좋은 달',
  겁재: '나누고 겨루는 일이 생기는 달',
  식신: '편안하게 표현이 나오는 달',
  상관: '재치와 말이 살아나는 달',
  편재: '기회와 활동이 넓어지는 달',
  정재: '차곡차곡 쌓이는 달',
  편관: '무거운 일을 이겨 내는 달',
  정관: '평가와 책임이 분명해지는 달',
  편인: '혼자 깊어지는 달',
  정인: '배움과 도움을 받는 달',
};

/** 그 달에 할 행동 — 02 목록용. 일운 문구('오늘')를 쓰지 않습니다. */
const MONTH_ACTION: Record<string, string> = {
  비견: '내 일정은 내 순서대로 짜 두세요.',
  겁재: '함께 쓰는 돈과 몫을 시작 전에 정해 두세요.',
  식신: '먹고 쉬는 시간을 일정에 먼저 넣어 두세요.',
  상관: '하고 싶은 말은 종이에 적었다가 꺼내세요.',
  편재: '큰 지출은 일주일만 미뤄 보고 결정하세요.',
  정재: '미뤄 둔 정산과 서류를 이 달에 끝내 두세요.',
  편관: '무거운 일은 하나만 골라 순서대로 처리하세요.',
  정관: '제출과 보고는 마감 사흘 전에 끝내세요.',
  편인: '사람 만나는 약속은 조금 줄이고 혼자 정리하는 시간을 두세요.',
  정인: '혼자 풀지 말고 한 번은 도움을 청해 보세요.',
};

/** 그 달의 행동 1개 — 03 목록용. 02의 문장과 겹치지 않게 따로 씁니다. */
const MONTH_PLAN: Record<string, string> = {
  비견: '미뤄 둔 내 일 하나를 이 달 안에 끝내기',
  겁재: '사람과의 돈 문제는 이 달에 문서로 남기기',
  식신: '건강 검진이나 쉬는 날을 미리 예약하기',
  상관: '하고 싶었던 제안 하나를 부드러운 말로 꺼내기',
  편재: '새로 시작할 결제는 다음 달로 넘기기',
  정재: '통장·카드 내역 한 번에 정리하기',
  편관: '가장 무거운 결정은 한 주 미루기',
  정관: '공적인 서류와 면접 일정을 이 달에 몰아 두기',
  편인: '혼자 정리할 시간을 주말에 반나절 비워 두기',
  정인: '배우고 싶었던 것을 한 가지 시작하기',
};

/** 관계가 잡히지 않는 달의 마무리 — 달마다 다른 문장을 씁니다. */
const NO_REL_LINES = [
  '부딪히는 자리가 없어 담담하게 흘러가요.',
  '크게 흔들리는 자리 없이 제 속도로 가요.',
  '눈에 띄는 합·충이 없어 무리 없이 지나가요.',
  '특별히 걸리는 자리가 없어 편하게 써도 좋아요.',
  '막히는 곳이 적어서 미뤄 둔 일을 꺼내기 좋아요.',
  '조용한 달이라 안을 다지기에 알맞아요.',
];

function dayBranchOf(chart: ChartResult): Branch {
  return chart.pillars.find((p) => p.key === 'day')?.branch ?? chart.pillars[2].branch;
}

function clamp(n: number, lo = 0, hi = 100) {
  return Math.max(lo, Math.min(hi, Math.round(n)));
}

/** 그해 1~12월의 월건(月建)을 15일 정오 기준으로 계산합니다. 절입 경계에서 안전한 날짜입니다. */
export function monthlyOutlook(chart: ChartResult, year: number): MonthOutlook[] {
  const dmElement = chart.dayMasterElement;
  const dayBranch = dayBranchOf(chart);
  return Array.from({ length: 12 }, (_, i) => {
    const month = i + 1;
    const r = calculateFourPillars({ year, month, day: 15, hour: 12, minute: 0 });
    const stem = r.month.heavenlyStem as Stem;
    const branch = r.month.earthlyBranch as Branch;
    const tenGod = getTenGod(chart.dayMaster, stem);
    let weight = TEN_GOD_READING[tenGod]?.score ?? 0;

    const monthEl = STEM_ELEMENT[stem];
    if (monthEl === dmElement) weight += 2;
    else if (ELEMENT_GENERATES[monthEl] === dmElement) weight += 4;
    else if (ELEMENT_GENERATES[dmElement] === monthEl) weight += 1;
    else if (ELEMENT_CONTROLS[monthEl] === dmElement) weight -= 3;
    else weight += 1;

    const rel = branchRelation(branch, dayBranch);
    if (rel) {
      weight += rel.type === '육합' ? 5 : rel.type === '충' ? -6 : rel.type === '형' ? -3 : -2;
    }

    const theme = MONTH_THEME[tenGod] ?? '흐름을 살피는 달';
    // 달마다 문장이 달라지도록 그 달의 지지·관계를 문장에 넣습니다.
    const relLine = !rel
      ? NO_REL_LINES[(month - 1) % NO_REL_LINES.length]
      : rel.type === '육합'
        ? `이 달은 지지 ${branch}${josa(branch, '이/가')} 내 일지 ${dayBranch}${josa(dayBranch, '과/와')} 잘 맞아서, 사람과 일이 부드럽게 이어져요.`
        : rel.type === '충'
          ? `지지 ${branch}${josa(branch, '이/가')} 내 일지 ${dayBranch}${josa(dayBranch, '과/와')} 부딪히니, 계획에 여유를 두세요.`
          : rel.type === '형'
            ? `지지 ${branch}${josa(branch, '이/가')} ${dayBranch}${josa(dayBranch, '과/와')} 예민하게 엮이니, 말이 세지지 않게 하세요.`
            : rel.type === '파'
              ? `지지 ${branch}${josa(branch, '이/가')} ${dayBranch}${josa(dayBranch, '과/와')} 살짝 어긋나니, 약속은 한 번 더 확인하세요.`
              : `지지 ${branch}${josa(branch, '이/가')} ${dayBranch}${josa(dayBranch, '과/와')} 미묘하게 어긋나니, 오해는 바로 푸세요.`;

    return {
      month,
      label: `${month}월`,
      pillar: {
        korean: r.monthString,
        hanja: `${STEMS_HANJA[stem]}${BRANCHES_HANJA[branch]}`,
        stem,
        branch,
      },
      tenGod,
      score: clamp(50 + weight * 3, 18, 94),
      headline: theme,
      advice: `${MONTH_ACTION[tenGod] ?? '무리하지 말고 내 속도를 지키세요.'} ${relLine}`,
      plan: MONTH_PLAN[tenGod] ?? '다음 달로 넘길 일과 이번 달에 끝낼 일을 나눠 두기',
    };
  });
}

export function bestMonths(months: MonthOutlook[], n = 3): MonthOutlook[] {
  return [...months].sort((a, b) => b.score - a.score).slice(0, n);
}

export function cautionMonths(months: MonthOutlook[], n = 2): MonthOutlook[] {
  return [...months].sort((a, b) => a.score - b.score).slice(0, n);
}

/* ------------------------------------------------------------------ */
/* 1-b. 두 사람의 열두 달 (궁합 심화 02)                               */
/* ------------------------------------------------------------------ */

export interface CoupleMonth {
  year: number;
  month: number;
  /** '2027년 3월' */
  label: string;
  /** 두 사람 점수의 평균 (0~100) */
  score: number;
  headline: string;
}

function coupleMonthHeadline(score: number): string {
  if (score >= 66) return '두 사람 모두에게 힘이 실리는 달';
  if (score >= 52) return '한 사람은 앞으로, 한 사람은 잠깐 쉬어 가는 달';
  return '두 사람 모두 여유를 두는 게 좋은 달';
}

/**
 * 앞으로 12개월 — 같은 달에 놓인 두 사람의 월별 점수를 평균합니다.
 * '함께 움직이기 좋은 달'은 이 배열 하나에서만 고릅니다(상품 소개와 본문이 같은 값).
 */
export function coupleMonths(a: ChartResult, b: ChartResult, from = todayInSeoul()): CoupleMonth[] {
  const cacheA = new Map<number, MonthOutlook[]>();
  const cacheB = new Map<number, MonthOutlook[]>();
  const monthsOf = (chart: ChartResult, year: number, cache: Map<number, MonthOutlook[]>) => {
    const hit = cache.get(year);
    if (hit) return hit;
    const made = monthlyOutlook(chart, year);
    cache.set(year, made);
    return made;
  };
  const out: CoupleMonth[] = [];
  for (let i = 0; i < 12; i += 1) {
    const d = new Date(Date.UTC(from.year, from.month - 1 + i, 1));
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth() + 1;
    const am = monthsOf(a, year, cacheA)[month - 1];
    const bm = monthsOf(b, year, cacheB)[month - 1];
    const score = clamp((am.score + bm.score) / 2, 0, 100);
    out.push({ year, month, label: `${year}년 ${month}월`, score, headline: coupleMonthHeadline(score) });
  }
  return out;
}

/** 함께 좋은 달 — 점수 높은 순, 동점이면 앞 달부터 */
export function coupleBestMonths(months: CoupleMonth[], n = 3): CoupleMonth[] {
  return [...months]
    .sort((x, y) => y.score - x.score || x.year - y.year || x.month - y.month)
    .slice(0, n);
}

/** 함께 조심할 달 — 점수 낮은 순. 좋은 달과 겹치지 않게 고릅니다. */
export function coupleCautionMonth(months: CoupleMonth[], exclude: CoupleMonth[] = []): CoupleMonth {
  const skip = new Set(exclude.map((m) => `${m.year}-${m.month}`));
  const pool = months.filter((m) => !skip.has(`${m.year}-${m.month}`));
  const list = pool.length > 0 ? pool : months;
  return [...list].sort((x, y) => x.score - y.score || x.year - y.year || x.month - y.month)[0];
}

/* ------------------------------------------------------------------ */
/* 2. 리포트 본문                                                       */
/* ------------------------------------------------------------------ */

export interface ReportSection {
  no: string;
  heading: string;
  badge: string;
  paragraphs: string[];
  bullets: string[];
}

export interface PremiumReport {
  id: PremiumId;
  title: string;
  subtitle: string;
  sections: ReportSection[];
  closing: string;
  evidence: string[];
}

export interface PremiumInput {
  chart: ChartResult;
  /** 궁합 심화 — 두 번째 사람 */
  partner?: { name: string; chart: ChartResult };
  /** 기준 연도 (신년 리포트) */
  year?: number;
}

/** 재물의 그릇 — 가장 큰 십성 계열과 재성·비겁의 비율로 판정합니다. */
export interface WealthVessel {
  name: string;
  earn: number;
  keep: number;
  share: number;
  body: string;
}

export function wealthVessel(chart: ChartResult): WealthVessel {
  const total = Object.values(chart.groupCounts).reduce((a, b) => a + b, 0) || 1;
  const pct = (g: string) => Math.round(((chart.groupCounts[g] ?? 0) / total) * 100);
  const jae = pct('재성');
  const bi = pct('비겁');
  const sik = pct('식상');
  const in_ = pct('인성');
  const earn = clamp(40 + sik * 1.4 + jae * 0.9 + (chart.elementCounts[chart.dayMasterElement] ?? 0) * 3);
  const keep = clamp(35 + jae * 1.5 + in_ * 0.8 - bi * 0.9);
  const share = clamp(20 + bi * 1.6 + pct('관성') * 0.5);

  let name: string;
  let body: string;
  if (jae >= bi && jae >= sik) {
    name = '모으는 그릇';
    body = '들어온 돈을 남기는 힘이 큰 편이에요. 크게 벌기보다 한 번 들어온 것을 오래 굴리는 쪽이 잘 맞아요.';
  } else if (sik >= jae && sik >= bi) {
    name = '만들어 버는 그릇';
    body = '내 손으로 만들어서 값으로 바꾸는 힘이 커요. 아이디어가 결과물이 될 때 돈이 따라오는 구조예요.';
  } else if (bi >= jae) {
    name = '나눠 쓰는 그릇';
    body = '사람과 함께 쓰고 나누는 자리가 많아요. 그 자체가 힘이지만, 몫을 정하지 않으면 새기 쉬워요.';
  } else {
    name = '쌓아 올리는 그릇';
    body = '한 번에 크게 움직이기보다 단계를 밟아 올라가는 쪽이 잘 맞아요. 기록해 두면 그대로 자산이 돼요.';
  }
  return { name, earn, keep, share, body };
}

/** 십성 계열별 '돈이 새는 자리' — 무료 풀이(GROUP_READING.leak)와 다른 문장으로 씁니다. */
const WEALTH_LEAK_SCENE: Record<string, string> = {
  비겁: '여럿이 함께 쓰는 자리에서 금액이 흐려질 때 새요. 회식·모임·공동 구매처럼 “대충 나눠 내자”가 되는 순간이 기준점이에요.',
  식상: '재미있어서 시작한 일에 값을 붙이지 못할 때 새요. 만들어 놓고 “이번엔 그냥 해 주자”가 반복되면 그만큼이 구멍이 돼요.',
  재성: '일이 많아져 몸을 쓰는 시간이 늘어날 때 새요. 벌어들인 돈이 병원비·대체 인력비로 돌아가는 구조를 조심하세요.',
  관성: '“내가 안 하면 안 된다”가 반복될 때 새요. 남의 몫까지 떠안는 시간이 늘면 그 시간이 곧 지출이 돼요.',
  인성: '준비가 길어져 시작이 늦을 때 새요. 완벽해질 때까지 미루는 사이에 들어올 돈과 기회가 지나가요.',
};

/** 십성 계열별 '잘 맞는 일' — 유료 전용 각도(조건·역할)로 씁니다. */
const WEALTH_WORK_FIT: Record<string, string> = {
  비겁: '내가 순서와 기준을 정할 수 있는 자리가 잘 맞아요. 여럿이 모여도 결정권이 한 사람에게 있는 팀이 편해요.',
  식상: '결과물이 눈에 보이는 자리가 잘 맞아요. 만들고, 쓰고, 보여 주는 일에서 평가가 빨리 붙어요.',
  재성: '숫자로 성과가 확인되는 자리가 잘 맞아요. 목표와 보상이 분명한 일에서 오래 갈 수 있어요.',
  관성: '절차와 책임이 분명한 자리가 잘 맞아요. 규칙이 있는 조직에서 신뢰를 쌓는 쪽이 빨라요.',
  인성: '배우고 정리해서 남에게 알려 주는 자리가 잘 맞아요. 조사·기획·문서처럼 정리가 값이 되는 일이에요.',
};

/** 십성 계열별 '지금 할 일 1개' — 3년 로드맵의 마지막 줄. */
const WEALTH_ONE_ACTION: Record<string, string> = {
  비겁: '이번 달에 내 이름으로 남는 결과물 하나를 정하고, 그것만 끝내 보세요.',
  식상: '만들어 둔 것 하나에 값을 붙여 보세요. 금액을 정하는 연습이 다음 해를 바꿔요.',
  재성: '고정 지출 세 개를 골라 금액을 적어 두세요. 숫자가 보이면 새는 곳도 보여요.',
  관성: '맡고 있는 일 중 하나를 내려놓을지 정해 보세요. 비우는 결정이 다음 자리를 만들어요.',
  인성: '배우던 것을 하나 끝내서 결과물로 남기세요. 수료·정리 노트도 충분해요.',
};

function monthList(months: MonthOutlook[], n = 3, kind: 'best' | 'caution' = 'best'): string {
  const picked = kind === 'best' ? bestMonths(months, n) : cautionMonths(months, n);
  return picked
    .sort((a, b) => a.month - b.month)
    .map((m) => `${m.label}(${m.score}점)`)
    .join(' · ');
}


/** 일간·오행과 세운 천간의 만남을 한 해 말로 푸는 표 — 일운 문구('…날')를 쓰지 않습니다. */
const YEAR_MEANING: Record<string, string> = {
  비견: '내 일을 내 순서로 밀고 나가는 한 해예요. 남과 비교하기보다 내 속도를 지키는 쪽이 잘 맞아요.',
  겁재: '나누고 겨루는 일이 늘어나는 한 해예요. 함께 쓰는 돈과 몫을 먼저 정해 두면 탈이 없어요.',
  식신: '표현이 편해지고 먹고 쉬는 일이 힘이 되는 한 해예요. 억지로 채우기보다 여유를 두는 쪽이 좋아요.',
  상관: '말과 아이디어가 살아나는 한 해예요. 표현이 세지면 윗사람과 부딪히니 온도를 낮춰 쓰세요.',
  편재: '활동 반경이 넓어지고 기회가 눈에 보이는 한 해예요. 들어오고 나가는 돈도 같이 커져요.',
  정재: '약속과 관리가 잘 맞는 한 해예요. 정산·납부·정리처럼 손에 잡히는 일에서 성과가 나요.',
  편관: '무거운 일을 이겨 내는 한 해예요. 결단이 필요한 순간이 오지만, 혼자 다 떠안지는 마세요.',
  정관: '규칙과 평가가 분명해지는 한 해예요. 공적인 일과 제출·보고에서 힘이 실려요.',
  편인: '혼자 깊어지는 한 해예요. 공부·정리·아이디어 메모처럼 안으로 쌓는 일이 잘 맞아요.',
  정인: '배움과 도움이 오는 한 해예요. 혼자 풀기보다 도움을 청할 때 일이 풀려요.',
};

function newYearReport({ chart, year = 2027 }: PremiumInput): PremiumReport {
  const yf = yearFortune(chart, year);
  const months = monthlyOutlook(chart, year);
  const best = bestMonths(months, 3).sort((a, b) => a.month - b.month);
  const caution = cautionMonths(months, 2).sort((a, b) => a.month - b.month);
  const dm = DAY_MASTER[chart.dayMaster];
  const dayBranch = dayBranchOf(chart);
  const yearRel = branchRelation(yf.pillar.branch, dayBranch);
  const yearEl = STEM_ELEMENT[yf.pillar.stem as Stem];

  return {
    id: 'newyear',
    title: `${year} 신년 대운 리포트`,
    subtitle: `${chart.input.name}님 · ${yf.year}년 ${yf.pillar.korean}(${yf.pillar.hanja})`,
    sections: [
      {
        no: '01',
        heading: `${year}년의 큰 흐름`,
        badge: '',
        paragraphs: [
          `${year}년은 ${yf.pillar.korean}(${yf.pillar.hanja})의 해예요. 내 중심 글자 ${chart.dayMaster}(${chart.dayMasterElement})${josa(`${chart.dayMaster}(${chart.dayMasterElement})`, '과/와')} 이 해의 첫 글자 ${yf.pillar.stem}${josa(yf.pillar.stem, '이/가')} 만나 ${yf.tenGod}의 결을 만들어요.`,
          `${YEAR_MEANING[yf.tenGod] ?? '한 해의 흐름을 천천히 살펴보세요.'}`,
          `점수로 보면 ${yf.score}점이에요. 50점을 기준으로 봤을 때 ${yf.score >= 65 ? '평소보다 힘이 실리는 해라서, 미뤄 둔 일을 꺼내기 좋아요' : yf.score >= 50 ? '무리하지 않으면 담담하게 지나가는 해예요' : '속도를 줄이고 안을 다지는 쪽이 유리한 해예요'}.`,
          `${dm.title}의 결을 가진 사람에게 이 해는 ‘${yf.theme}’${josa(`‘${yf.theme}’`, '으로/로')} 남아요. 크게 바꾸기보다 한 가지를 끝까지 가져가는 쪽을 권해요.`,
        ],
        bullets: [
          `세운 첫 글자 ${yf.pillar.stem}(${yearEl}) — 내 중심 글자 ${chart.dayMaster}(${chart.dayMasterElement})${josa(`${chart.dayMaster}(${chart.dayMasterElement})`, '과/와')} 만나는 자리`,
          `세운 지지 ${yf.pillar.branch} — 내 일지 ${dayBranch}${josa(dayBranch, '과/와')} ${yearRel ? yearRel.type : '두드러지는 합·충 없음'}`,
          `참고 점수 ${yf.score}점 · ${year}년 세운 계산(7월 1일 정오 기준)`,
        ],
      },
      {
        no: '02',
        heading: '열두 달 지도',
        badge: '',
        paragraphs: [
          '달마다 오는 글자가 내 일간·일지와 만나는 방식으로 점수를 매겼어요. 50점이 평소이고, 65점 이상이면 힘을 실어도 좋은 달, 40점 아래는 속도를 줄이는 달이에요. 03에서는 점수 순서로 위 세 달과 아래 두 달을 골랐어요.',
        ],
        bullets: months.map(
          (m) => `${m.label} · ${m.pillar.korean} · ${m.score}점 — ${m.headline}. ${m.advice}`,
        ),
      },
      {
        no: '03',
        heading: '좋은 달 3 · 조심할 달 2',
        badge: '',
        paragraphs: [
          `점수 상위 세 달은 ${best.map((m) => m.label).join(' · ')}이에요. 이 달에는 미뤄 둔 신청·연락·제안을 꺼내 보세요.`,
          `점수 하위 두 달은 ${caution.map((m) => m.label).join(' · ')}이에요. 큰 결정은 한 주 미루고, 돈이 나가는 일은 금액을 먼저 정해 두세요.`,
        ],
        bullets: [
          ...best.map((m) => `${m.label} (${m.score}점) — ${m.headline}. 이 달에 할 일: ${m.plan}`),
          ...caution.map((m) => `${m.label} (${m.score}점) — ${m.headline}. 이 달에 할 일: ${m.plan}`),
        ],
      },
    ],
    closing: `정리하면, ${year}년은 ${monthList(months, 3)}에 움직이고 ${monthList(months, 2, 'caution')}에 쉬어 가는 해예요. 같은 사주면 언제 봐도 같은 답이 나와요.`,
    evidence: yf.evidence,
  };
}

function wealthReport({ chart }: PremiumInput): PremiumReport {
  const vessel = wealthVessel(chart);
  const todayYear = todayInSeoul().year;
  const months = monthlyOutlook(chart, todayYear);
  const caution = cautionMonths(months, 2).sort((a, b) => a.month - b.month);
  const tidy = bestMonths(months, 2).sort((a, b) => a.month - b.month);
  const years = [todayYear, todayYear + 1, todayYear + 2].map((y) => yearFortune(chart, y));
  const total = Object.values(chart.groupCounts).reduce((a, b) => a + b, 0) || 1;
  const dominant = (Object.entries(chart.groupCounts) as Array<[string, number]>).sort((a, b) => b[1] - a[1])[0][0];
  const dominantCount = chart.groupCounts[dominant] ?? 0;
  const pct = (g: string) => Math.round(((chart.groupCounts[g] ?? 0) / total) * 100);

  return {
    id: 'wealth',
    title: '내 재물·직업 딥 리포트',
    subtitle: `${chart.input.name}님 · ${vessel.name}`,
    sections: [
      {
        no: '01',
        heading: '내 돈의 그릇',
        badge: '',
        paragraphs: [
          `내 사주에서 가장 두꺼운 힘은 ‘${PLAIN_GROUP[dominant] ?? dominant}’${ieyo(`‘${PLAIN_GROUP[dominant] ?? dominant}’`)}. 여덟 글자 중 ${dominantCount}개, ${pct(dominant)}%를 차지해요.`,
          `그 힘이 돈에서 나타나는 방식이 ‘${vessel.name}’${ieyo(`‘${vessel.name}’`)}. ${vessel.body}`,
          `버는 힘 ${vessel.earn} · 모으는 힘 ${vessel.keep} · 나누는 힘 ${vessel.share}로 계산했어요. ${vessel.keep >= vessel.earn ? '모으는 힘이 버는 힘보다 커서, 들어온 돈을 지키는 쪽에 강점이 있어요. 대신 들어오는 길이 하나면 그 하나가 막힐 때 크게 흔들려요.' : '버는 힘이 모으는 힘보다 커서, 들어오는 길을 넓히는 쪽에 강점이 있어요. 대신 들어온 돈을 붙잡아 두는 규칙이 없으면 손에 남는 것이 적어요.'}`,
          `그래서 이 그릇에는 순서가 필요해요. 들어온 돈은 ① 고정비 ② 변동비 ③ 사람 비용 순서로 먼저 떼어 두세요. ${vessel.name === '나눠 쓰는 그릇' ? '특히 ③에서 “이번엔 내가 낼게”가 반복되지 않게, 달마다 상한을 정해 두는 것이 핵심이에요.' : vessel.name === '만들어 버는 그릇' ? '특히 ②에서 만들기 위해 쓰는 돈과 그냥 쓰는 돈을 구분해 두면, 다음 결과물을 만들 재료가 남아요.' : vessel.name === '모으는 그릇' ? '특히 ①을 자동이체로 고정해 두면, 남은 돈으로 판단하는 일이 줄어들어요.' : '특히 ③에서 사람에게 쓰는 돈을 먼저 떼어 두면, 단계를 밟는 동안 흔들리지 않아요.'}`,
        ],
        bullets: [
          `가장 많은 힘: ${dominant} ${dominantCount}개 (${pct(dominant)}%)`,
          `재성 ${pct('재성')}% · 식상 ${pct('식상')}% · 비겁 ${pct('비겁')}%`,
        ],
      },
      {
        no: '02',
        heading: '새는 구멍',
        badge: '',
        paragraphs: [
          '무료 풀이에서는 돈이 새는 방향까지만 봤어요. 여기서는 그 구멍이 커지는 달과, 새는 금액을 막는 순서를 함께 봐요.',
          `${WEALTH_LEAK_SCENE[dominant] ?? WEALTH_LEAK_SCENE['비겁']} 이 습관은 의지보다 규칙으로 막아야 해요.`,
          `${todayYear}년에 이 구멍이 커지기 쉬운 달은 ${caution.map((m) => m.label).join(' · ')}이에요. 두 달 모두 고정 지출을 먼저 확인하고, 새로 시작하는 결제는 한 주 미뤄 보세요.`,
          `막는 순서는 ① 고정비 ② 변동비 ③ 사람 비용이에요. ${tidy.map((m) => m.label).join(' · ')}에는 들어오는 돈을 정리하기 좋으니, 미뤄 둔 정산·청구·환급을 이 두 달에 끝내면 체감이 커요.`,
        ],
        bullets: [
          `새는 자리: ${dominant} 계열의 습관`,
          `구멍이 커지는 달: ${caution.map((m) => m.label).join(' · ')}`,
          `정리하기 좋은 달: ${tidy.map((m) => m.label).join(' · ')}`,
        ],
      },
      {
        no: '03',
        heading: '일과 3년 로드맵',
        badge: '',
        paragraphs: [
          `${todayYear}년부터 ${todayYear + 2}년까지 세운을 나란히 놓고, 일이 값으로 바뀌는 시기를 정리했어요.`,
        ],
        bullets: [
          `잘 맞는 일 — ${WEALTH_WORK_FIT[dominant] ?? WEALTH_WORK_FIT['비겁']}`,
          `3년 시기 — ${years.map((y) => `${y.year}년 ${y.pillar.korean}(${y.theme})`).join(' → ')}. 값이 붙는 시기는 ${years.map((y) => `${y.year}년 ${y.score}점`).join(' · ')} 순서로 봐요.`,
          `지금 할 일 1개 — ${WEALTH_ONE_ACTION[dominant] ?? WEALTH_ONE_ACTION['비겁']}`,
        ],
      },
    ],
    closing: `돈은 ‘얼마 버느냐’보다 ‘어디로 새느냐’에서 갈려요. ${vessel.name}인 내 사주는 ${vessel.keep >= vessel.earn ? '지키는 규칙 하나만 정해도 1년이 달라져요.' : '들어오는 길을 하나 더 만드는 쪽이 빨라요.'}`,
    evidence: [
      `십성 분포: ${Object.entries(chart.groupCounts).filter(([, c]) => c > 0).map(([g, c]) => `${g} ${c}`).join(' · ')}`,
      `일간 ${chart.dayMaster}(${chart.dayMasterElement}) · 오행 ${(Object.entries(chart.elementCounts) as Array<[Element, number]>).map(([e, c]) => `${e}${c}`).join(' ')}`,
      `세운: ${years.map((y) => `${y.year} ${y.pillar.korean}(${y.tenGod})`).join(' / ')}`,
      '재물의 그릇 = 재성·식상·비겁·인성 비율로 계산한 참고 지수(0~100)',
    ],
  };
}

/** 돈·시간 감각 — 두 사람의 가장 큰 십성 계열로 봅니다. */
const MONEY_SENSE: Record<string, string> = {
  비겁: '돈을 쓸 때 내 판단이 먼저예요. 함께 쓰는 자리에서는 몫을 정해 두는 편이 편해요.',
  식상: '쓰는 이유가 분명할 때 아깝지 않아요. 재미와 취향에 쓰는 돈이 많아요.',
  재성: '숫자를 확인하고 나서 움직여요. 계획에 없는 지출에는 마음이 불편해져요.',
  관성: '책임지는 자리에 쓰는 돈은 아끼지 않아요. 대신 남에게 보이는 지출에 신경을 써요.',
  인성: '배우고 쌓는 데 쓰는 돈을 아끼지 않아요. 대신 결정 전에 비교하는 시간이 길어요.',
};

/** 갈등이 생겼을 때 회복하는 속도 — 일간 오행으로 봅니다. */
const RECOVER_SPEED: Record<Element, string> = {
  목: '빠른 편',
  화: '빠른 편',
  토: '느린 편',
  금: '중간',
  수: '느린 편',
};

/** 주변 사람과의 경계 — 명식에 잡힌 신살로 봅니다. */
function boundaryStyle(chart: ChartResult): string {
  const sals = new Set(chart.pillars.flatMap((p) => p.sals));
  if (sals.has('도화')) return '사람이 자연스럽게 모이는 자리예요. 다만 가까운 사이일수록 선을 말로 그어 두어야 편해요.';
  if (sals.has('역마')) return '관계가 움직임을 따라 넓어지는 자리예요. 멀어도 연락으로 이어 두는 쪽이 오래가요.';
  if (sals.has('화개')) return '혼자만의 시간이 필요한 자리예요. 그 시간을 이해해 주는 사람과 오래가요.';
  return '가까운 사람을 좁고 깊게 두는 자리예요. 새 사람을 들이는 데 시간이 걸리는 편이에요.';
}

function loveReport({ chart, partner }: PremiumInput): PremiumReport {
  const love = loveCard(chart);
  const dayBranch = dayBranchOf(chart);
  const year = todayInSeoul().year;
  const months = monthlyOutlook(chart, year);
  const nextMonths = monthlyOutlook(chart, year + 1);
  const partnerStars = ['정관', '편관', '정재', '편재'];
  const windows = [
    ...months.slice(todayInSeoul().month - 1).map((m) => ({ ...m, year })),
    ...nextMonths.map((m) => ({ ...m, year: year + 1 })),
  ]
    .filter((m) => partnerStars.includes(m.tenGod))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const compat: CompatibilityResult | null = partner ? compatibility(chart, partner.chart, chart.input.name, partner.name) : null;
  const partnerDay = partner ? dayBranchOf(partner.chart) : null;
  const dayRelType = partnerDay ? (dayBranch === partnerDay ? null : branchRelation(dayBranch, partnerDay)?.type ?? null) : null;

  // 두 사람의 열두 달 — 상품 소개의 '달 3곳·1곳'과 본문이 같은 배열을 씁니다.
  const togetherMonths = partner ? coupleMonths(chart, partner.chart) : [];
  const togetherBest = coupleBestMonths(togetherMonths, 3).sort((a, b) => a.year - b.year || a.month - b.month);
  const togetherCaution = togetherMonths.length > 0 ? coupleCautionMonth(togetherMonths, togetherBest) : null;

  const dominantOf = (c: ChartResult) =>
    (Object.entries(c.groupCounts) as Array<[string, number]>).sort((a, b) => b[1] - a[1])[0][0];

  const sections: ReportSection[] = [
    {
      no: '01',
      heading: loveHeading('01', Boolean(partner)),
      badge: '',
      paragraphs: partner
        ? (() => {
            const aEl = chart.dayMasterElement;
            const bEl = partner.chart.dayMasterElement;
            const aSpeed = RECOVER_SPEED[aEl];
            const bSpeed = RECOVER_SPEED[bEl];
            const link = (from: string, to: string, verb: string) =>
              `${from}${josa(from, '이/가')} ${to}${josa(to, '을/를')} ${verb} 결`;
            const aRel =
              aEl === bEl
                ? '같은 결'
                : ELEMENT_GENERATES[aEl] === bEl
                  ? link(aEl, bEl, '채우는')
                  : ELEMENT_GENERATES[bEl] === aEl
                    ? link(bEl, aEl, '채우는')
                    : ELEMENT_CONTROLS[aEl] === bEl
                      ? link(aEl, bEl, '누르는')
                      : link(bEl, aEl, '누르는');
            return [
              `${chart.input.name}님은 ${chart.dayMaster}(${aEl}), ${partner.name}님은 ${partner.chart.dayMaster}(${bEl}) — 오행으로 보면 ${aRel}이에요. 이 결이 대화의 속도와 결정 방식에 먼저 나타나요.`,
              `돈과 시간을 쓰는 감각부터 봐요. ${chart.input.name}님은 ${MONEY_SENSE[dominantOf(chart)] ?? MONEY_SENSE['비겁']} ${partner.name}님은 ${MONEY_SENSE[dominantOf(partner.chart)] ?? MONEY_SENSE['비겁']}`,
              `갈등이 생겼을 때 풀리는 속도는 ${chart.input.name}님이 ${aSpeed}, ${partner.name}님이 ${bSpeed}예요. ${aSpeed === bSpeed ? '두 사람 모두 회복이 비슷해서, 한 번 정리되면 오래 끌지 않아요. 대신 결론을 서두르면 같은 자리로 돌아와요.' : '한 사람은 빨리 정리하고 싶어 하고, 다른 사람은 시간이 필요해요. “지금 결론을 내자”보다 “내일 다시 말하자”가 두 사람 모두에게 편해요.'}`,
              `사람 사이의 경계도 달라요. ${boundaryStyle(chart)} ${boundaryStyle(partner.chart)} 이 차이를 알면, 서운함이 생겼을 때 상대의 방식이 아니라 상황을 이야기할 수 있어요.`,
            ];
          })()
        : [
            `${PERSON_CRITERIA[dominantOf(chart)] ?? PERSON_CRITERIA['비겁']}`,
            `가까워지는 속도는 ${CLOSENESS_SPEED[chart.dayMasterElement]} 함께 있으면 편해지는 데까지 시간이 걸리는 편이에요.`,
            `반복되는 패턴은 ${HURT_SPOT[BRANCH_ELEMENT[dayBranch]]} 일지 ${dayBranch}(${BRANCH_ELEMENT[dayBranch]})의 결이 같을 때 같은 반응이 나와요.`,
            `${GOOD_PEOPLE[dominantOf(chart)] ?? GOOD_PEOPLE['비겁']}`,
          ],
      bullets: partner
        ? [
            `돈·시간: ${MONEY_SENSE[dominantOf(chart)]?.split('.')[0] ?? '각자의 방식이 달라요'} ↔ ${MONEY_SENSE[dominantOf(partner.chart)]?.split('.')[0] ?? '각자의 방식이 달라요'}`,
            `회복 속도: ${RECOVER_SPEED[chart.dayMasterElement]} ↔ ${RECOVER_SPEED[partner.chart.dayMasterElement]}`,
            `경계: ${boundaryStyle(chart).split('.')[0]} ↔ ${boundaryStyle(partner.chart).split('.')[0]}`,
          ]
        : [`끌리는 결 — ${chart.dayMasterElement}의 결`, `반복되는 자리 — 일지 ${dayBranch}`],
    },
    {
      no: '02',
      heading: loveHeading('02', Boolean(partner)),
      badge: '',
      paragraphs: partner
        ? (() => {
            const aEl = chart.dayMasterElement;
            const bEl = partner.chart.dayMasterElement;
            const relWord = dayRelType === '충' ? '정면으로 부딪히는 자리' : dayRelType === '형' ? '예민하게 엮이는 자리' : dayRelType === '파' ? '살짝 어긋나는 자리' : dayRelType === '해' ? '오해가 생기기 쉬운 자리' : '크게 부딪히지 않는 자리';
            // ① 결정 방식 — 같은 결끼리면 '빨리 정해/오래 걸려'가 아니라 같은 결의 장단점을 씁니다.
            const decideLine =
              aEl === bEl
                ? `${chart.input.name}님도 ${partner.name}님도 ${aEl}의 결로 결정을 내려요. 결정하는 속도가 비슷해서 한 사람이 정하면 다른 사람도 금방 받아들이고, 속도로 어긋나는 일은 잘 생기지 않아요. 대신 두 사람이 같은 방식으로 밀어붙이면 사이를 조율할 사람이 없으니, 한 번은 “내가 한 번 기다려 볼게”를 먼저 말해 보세요.`
                : `${chart.input.name}님은 ${aEl}의 결로 결정을 내리고, ${partner.name}님은 ${bEl}의 결로 결정을 내려요. 그래서 “왜 그렇게 빨리 정해?”와 “왜 이렇게 오래 걸려?”가 같은 장면에서 나와요.`;
            // ② 두 사람에게 함께 좋은 달 3곳 · 조심할 달 1곳 — 상품 소개와 같은 계산(coupleMonths)을 씁니다.
            const monthLine =
              togetherCaution && togetherBest.length === 3
                ? `두 사람의 월별 점수를 같은 자리에 놓고 평균을 내면, 함께 움직이기 좋은 달은 ${togetherBest.map((m) => `${m.label}(${m.score}점)`).join(' · ')}이에요. 함께 시작할 일·여행·큰 약속은 이 세 달에 잡아 두세요. 반대로 ${togetherCaution.label}은 두 사람 평균이 ${togetherCaution.score}점으로 가장 낮아요. 큰 결정은 한 주 미루고, 그 달에는 두 사람의 일정을 겹치지 않게 두는 편이 좋아요.`
                : '두 사람의 월별 점수를 겹쳐 보면 함께 움직이기 좋은 달과 조심할 달이 나뉜어요. 아래 목록에서 확인해 보세요.';
            return [
              `두 사람의 생활 자리는 ${dayBranch}${josa(dayBranch, '과/와')} ${partnerDay} — ${relWord}예요. 감정보다 시간표와 기준에서 차이가 먼저 드러나요.`,
              decideLine,
              monthLine,
              `줄이는 순서는 세 단계예요. ① 지금 다투는 것이 사실인지, 해석인지 먼저 나누기 ② 다음에 어떻게 할지만 정하기 ③ 정한 것을 문자로 한 번 남기기. 이 순서를 지키면 같은 주제로 다시 싸우는 횟수가 줄어요.`,
              `두 사람 사이에서 결정을 미루는 쪽이 늘 같다면, 그 역할을 한 번 바꿔 보세요. 미루는 사람이 한 번 정하고, 정하는 사람이 한 번 기다리는 것만으로도 체감이 달라져요.`,
            ];
          })()
        : [
            `인연이 움직이기 쉬운 달은 ${windows.map((m) => `${m.year}년 ${m.month}월`).join(' · ')}이에요.`,
            windows[0]
              ? `${windows[0].year}년 ${windows[0].month}월은 ${windows[0].headline}이라, 먼저 말을 꺼내는 쪽이 유리해요.`
              : '이번 해에는 인연의 자리가 크게 움직이지 않아요. 대신 내 기준을 정리하는 해로 쓰면 좋아요.',
            '만나는 자리를 늘리려면 같은 관심사가 있는 곳으로 나가 보세요. 소개·모임·배움의 자리에서 연락이 이어지는 편이에요.',
            '좋은 사람을 만나는 것보다 내가 편한 속도를 아는 게 오래 가는 비결이에요. 서두르지 않아도 돼요.',
          ],
      bullets: partner
        ? [
            `일지 관계: ${dayBranch} · ${partnerDay} (${dayRelType ?? '같은 자리'})`,
            `결정 방식: ${chart.dayMasterElement} ↔ ${partner.chart.dayMasterElement} (${chart.dayMasterElement === partner.chart.dayMasterElement ? '같은 결' : '다른 결'})`,
            ...(togetherBest.length === 3
              ? [
                  `함께 좋은 달 — ${togetherBest.map((m) => `${m.label}(${m.score}점)`).join(' · ')}`,
                  ...(togetherCaution ? [`함께 조심할 달 — ${togetherCaution.label}(${togetherCaution.score}점)`] : []),
                ]
              : []),
          ]
        : windows.map((m) => `${m.year}년 ${m.month}월 (${m.score}점) — ${m.headline}`),
    },
    {
      no: '03',
      heading: loveHeading('03', Boolean(partner)),
      badge: '',
      paragraphs: [
        partner
          ? `두 사람이 오래 가려면 규칙이 필요해요. 아래 세 가지를 정해 두면, 감정이 올라온 날에도 돌아올 자리가 생겨요.`
          : `관계를 오래 가져가려면 감정이 아니라 약속이 필요해요. 내 사주에 맞는 세 가지를 골랐어요.`,
      ],
      bullets: partner
        ? [
            '약속 1 · 다툰 날은 결론을 내지 않기. 다음 날 “어제 내가 세게 말했어”로 시작하기.',
            '약속 2 · 약속 시간은 10분 여유 두기. 한 사람만 늘 기다리지 않기.',
            '약속 3 · 한 달에 한 번은 서로의 속도를 묻기. “요즘 어때?”를 먼저 꺼내기.',
          ]
        : [
            '약속 1 · 내가 원하는 걸 한 번은 말로 꺼내기. 참는 것과 배려는 달라요.',
            '약속 2 · 연락이 뜸해질 때 추측하지 않고 한 번 물어보기.',
            `약속 3 · ${HURT_SPOT[BRANCH_ELEMENT[dayBranch]]} 서운한 날은 그날 안에 짧게 말하기.`,
          ],
    },
  ];

  return {
    id: 'love',
    title: partner ? '연애·궁합 심화 리포트' : '연애 심화 리포트',
    subtitle: partner
      ? `${chart.input.name} × ${partner.name} · 참고 지수 ${compat?.score ?? 0}점`
      : `${chart.input.name}님 · ${DAY_MASTER[chart.dayMaster].title}의 결`,
    sections,
    closing: partner
      ? '궁합은 정답이 아니라 대화의 시작이에요. 두 사람의 선택이 언제나 결과를 바꿔요.'
      : '좋은 인연은 timing보다 내가 나를 아는 데서 시작해요. 같은 사주면 언제 봐도 같은 답이에요.',
    evidence: partner
      ? [
          `일간: ${chart.dayMaster}(${chart.dayMasterElement}) × ${partner.chart.dayMaster}(${partner.chart.dayMasterElement})`,
          `일지: ${dayBranch} × ${dayBranchOf(partner.chart)}`,
          ...(compat?.evidence ?? []),
        ]
      : [
          `일간 ${chart.dayMaster}(${chart.dayMasterElement}) · 일지 ${dayBranch}`,
          `신살: ${love.sals.map((s) => s.label).join(', ') || '주요 신살 없음'}`,
          `세운 월건: ${[...months, ...nextMonths].filter((m) => partnerStars.includes(m.tenGod)).map((m) => `${m.month}월 ${m.pillar.korean}`).join(' · ')}`,
        ],
  };
}

/** 강점이 드러나는 장면 — 유료 01 전용. */
const STRENGTH_SCENE: Record<string, string> = {
  비겁: '여럿이 흩어질 때 먼저 기준을 세우는 자리에서 강점이 드러나요. 누가 시키지 않아도 방향을 정하는 쪽이에요.',
  식상: '아무것도 없는 상태에서 형태를 만드는 자리에서 강점이 드러나요. 말로 설명하면 사람들이 그림을 그려요.',
  재성: '숫자가 엉켜 있을 때 순서를 잡는 자리에서 강점이 드러나요. 감으로 하던 일을 계산으로 바꿔 놓아요.',
  관성: '규칙이 흐려질 때 기준을 다시 세우는 자리에서 강점이 드러나요. 책임을 피하지 않아서 신뢰가 붙어요.',
  인성: '모두가 급할 때 한 번 더 확인하는 자리에서 강점이 드러나요. 놓친 것을 찾아내는 눈이 있어요.',
};

/** 그림자가 드러나는 장면 — 유료 01 전용. */
const SHADOW_SCENE: Record<string, string> = {
  비겁: '내 방식이 옳다고 확신할 때 사람을 밀어내요. “내가 하면 되지”가 반복되면 혼자 남아 있어요.',
  식상: '말이 먼저 나가서 관계가 상할 때가 있어요. 정확한데 세게 들리는 말이 문제예요.',
  재성: '성과가 안 보이면 조급해져요. 쉬는 시간을 낭비로 느끼는 순간이 가장 위험해요.',
  관성: '맡은 일을 놓지 못해서 몸이 먼저 지쳐요. 도움을 청하는 것을 실패로 느끼는 습관이에요.',
  인성: '완벽해질 때까지 미루다가 때를 놓쳐요. 시작하지 않은 일이 가장 큰 부담으로 남아요.',
};

/** 겉과 속의 간극 — 일간 오행별. */
const ELEMENT_GAP: Record<Element, string> = {
  목: '겉으로는 계획이 뚜렷해 보이는데, 속에서는 방향을 계속 다시 계산해요. 그래서 말한 것과 실제로 움직이는 시점이 조금 달라요.',
  화: '겉으로는 밝고 빠르게 보이는데, 속에서는 지친 기색을 숨기고 있어요. 웃는 얼굴과 실제 체력의 차이가 큰 편이에요.',
  토: '겉으로는 든든해 보이는데, 속에서는 내 몫이 어디까지인지 자주 확인해요. 겉보다 안쪽이 더 예민해요.',
  금: '겉으로는 단단해 보이는데, 속에서는 말의 온도를 계속 점검해요. 세게 들렸는지 혼자 되짚는 시간이 길어요.',
  수: '겉으로는 담담해 보이는데, 속에서는 생각이 오래 이어져요. 결론이 늦은 게 아니라 정리 중인 거예요.',
};

/** 사람을 고르는 기준 — 십성 계열별. */
const PERSON_CRITERIA: Record<string, string> = {
  비겁: '나를 간섭하지 않으면서 내 편에 서 주는 사람에게 마음이 가요. 내 결정을 존중해 주는지가 첫 번째 기준이에요.',
  식상: '함께 있으면 말이 잘 통하고 웃음이 나는 사람에게 끌려요. 취향이 맞는지가 생각보다 큰 기준이에요.',
  재성: '말보다 약속을 지키는 사람에게 마음이 가요. 생활이 안정되어 있는지 먼저 보는 편이에요.',
  관성: '책임을 피하지 않는 사람에게 끌려요. 예의와 태도가 첫인상의 대부분을 차지해요.',
  인성: '나를 설명해 주고 가르쳐 주는 사람에게 끌려요. 대화가 깊어지는지가 오래 가는 기준이에요.',
};

/** 가까워지는 속도 — 일간 오행별. */
const CLOSENESS_SPEED: Record<Element, string> = {
  목: '한 번 마음이 가면 시간을 두고 가까워져요. 중간에 멈추면 다시 이어가기 어려워해요.',
  화: '첫 만남에서 빠르게 가까워져요. 다만 속도만큼 서운함도 빨리 드러나요.',
  토: '천천히 확인하면서 가까워져요. 한 번 신뢰가 쌓이면 잘 흔들리지 않아요.',
  금: '선을 분명히 두고 가까워져요. 예의를 지키는 사람에게 마음이 열려요.',
  수: '겉으로는 천천히, 속으로는 오래 살펴요. 말보다 관찰로 사람을 알아가요.',
};

/** 서운함이 쌓이는 자리 — 일지 오행별. */
const HURT_SPOT: Record<Element, string> = {
  목: '약속이 갑자기 바뀌거나 계획이 무시될 때 서운해져요.',
  화: '연락이 뜸해지거나 반응이 미지근할 때 서운해져요.',
  토: '내가 챙긴 것을 당연하게 여길 때 서운함이 쌓여요.',
  금: '말투가 거칠어지거나 예의가 없어질 때 오래 기억해요.',
  수: '생각을 충분히 말하지 않고 결론이 나버릴 때 답답해져요.',
};

/** 곁에 두면 좋은 사람 — 십성 계열별. */
const GOOD_PEOPLE: Record<string, string> = {
  비겁: '내 결정을 존중하고, 필요할 때만 손을 내미는 사람이 곁에 있으면 편해요.',
  식상: '내 표현을 재미있게 받아 주고, 같이 만들어 볼 수 있는 사람이 잘 맞아요.',
  재성: '생활을 함께 정리하고, 숫자를 함께 보는 사람이 곁에 있으면 안정돼요.',
  관성: '책임을 나눠 질 수 있는 사람이 곁에 있어야 오래 갈 수 있어요.',
  인성: '내가 모르는 것을 알려 주고, 배운 것을 정리하게 도와주는 사람이 잘 맞아요.',
};

function allInOneReport(input: PremiumInput): PremiumReport {
  const { chart } = input;
  const vessel = wealthVessel(chart);
  const dm = DAY_MASTER[chart.dayMaster];
  const timeline = luckTimeline(chart);
  const dday = nextLuckDday(chart);
  const todayYear = todayInSeoul().year;
  const yf = yearFortune(chart, todayYear);
  const months = monthlyOutlook(chart, 2027);
  const best = bestMonths(months, 3).sort((a, b) => a.month - b.month);
  const caution = cautionMonths(months, 2).sort((a, b) => a.month - b.month);
  const upcoming = (timeline?.items ?? []).filter((i) => !i.isPast && !i.isCurrent).slice(0, 3);
  const total = Object.values(chart.groupCounts).reduce((a, b) => a + b, 0) || 1;
  const sortedGroups = (Object.entries(chart.groupCounts) as Array<[string, number]>).sort((a, b) => b[1] - a[1]);
  const dominant = sortedGroups[0]?.[0] ?? '비겁';
  const dominantCount = chart.groupCounts[dominant] ?? 0;
  const weakElement = (Object.entries(chart.elementCounts) as Array<[Element, number]>).sort((a, b) => a[1] - b[1])[0];
  const dayBranch = dayBranchOf(chart);

  return {
    id: 'allinone',
    title: '인생 총운 올인원',
    subtitle: `${chart.input.name}님 · ${dm.title} · ${currentAge(chart.solar)}세`,
    sections: [
      {
        no: '01',
        heading: '인생의 결',
        badge: '',
        paragraphs: [
          `중심 글자 ${chart.dayMaster}(${chart.dayMasterElement})에 ‘${PLAIN_GROUP[dominant] ?? dominant}’${josa(`‘${PLAIN_GROUP[dominant] ?? dominant}’`, '이/가')} ${dominantCount}개로 가장 두껍게 붙은 명식이에요. 이 조합이 인생의 결을 정해요.`,
          STRENGTH_SCENE[dominant] ?? STRENGTH_SCENE['비겁'],
          SHADOW_SCENE[dominant] ?? SHADOW_SCENE['비겁'],
          ELEMENT_GAP[chart.dayMasterElement],
          `평생의 과제는 ‘${dm.keywords.join(' · ')}’${josa(`‘${dm.keywords.join(' · ')}’`, '을/를')} 함께 쓰는 일이에요. 가장 얇은 ${weakElement[0]} 기운이 ${weakElement[1]}개뿐이라, ${weakElement[0]}에 해당하는 습관을 하나씩 더하면 균형이 잡혀요.`,
        ],
        bullets: [
          `가장 두꺼운 힘: ${dominant} ${dominantCount}개 (${Math.round((dominantCount / total) * 100)}%)`,
          `가장 얇은 기운: ${weakElement[0]} ${weakElement[1]}개`,
          `일지 ${dayBranch}(${BRANCH_ELEMENT[dayBranch]})`,
        ],
      },
      {
        no: '02',
        heading: '일과 돈 10년 지도',
        badge: '',
        paragraphs: [
          `지금은 ${timeline?.current ? `${timeline.current.age}–${timeline.current.age + 10}세 ‘${timeline.current.theme}’ 구간` : '첫 대운 전'}이에요.`,
          dday
            ? `다음 구간은 ${dday.targetLabel} 무렵, ${dday.nextAge}세 ‘${dday.theme}’${josa(`‘${dday.theme}’`, '으로/로')} 바뀌어요. ${dday.days >= 0 ? `약 ${dday.days}일 남았어요.` : '이미 그 구간에 들어섰어요.'}`
            : '아직 큰 흐름이 잡히지 않았어요.',
          `이 구간에서 돈은 ‘${vessel.name}’${josa(`‘${vessel.name}’`, '으로/로')} 움직여요. ${vessel.body}`,
          `다음 구간으로 넘어가기 전에 정리할 것은 세 가지예요. ① 결과물로 남길 일 하나 ② 곁에 둘 사람 하나 ③ 매달 반복할 습관 하나. 셋 다 지금 구간 안에서 시작해 두면 다음 구간이 가벼워져요.`,
          `${todayYear}년은 ${yf.theme}예요. ${YEAR_MEANING[yf.tenGod] ?? ''}`,
        ],
        bullets: (timeline?.items ?? [])
          .filter((i) => i.isCurrent || !i.isPast)
          .slice(0, 5)
          .map((i) => `${i.age}–${i.endAge}세 · ${i.korean} · ${i.theme}${i.isCurrent ? ' (지금)' : ''}`),
      },
      {
        no: '03',
        heading: '사람과 사랑',
        badge: '',
        paragraphs: [
          PERSON_CRITERIA[dominant] ?? PERSON_CRITERIA['비겁'],
          CLOSENESS_SPEED[chart.dayMasterElement],
          HURT_SPOT[BRANCH_ELEMENT[dayBranch]],
          GOOD_PEOPLE[dominant] ?? GOOD_PEOPLE['비겁'],
        ],
        bullets: [`관계의 리듬 — 일지 ${dayBranch}(${BRANCH_ELEMENT[dayBranch]})`, ...(chart.pillars.flatMap((p) => p.sals).filter((s, i, arr) => arr.indexOf(s) === i).slice(0, 2).map((s) => `잡힌 자리: ${s}`))],
      },
      {
        no: '04',
        heading: '인생 전환점 3개',
        badge: '',
        paragraphs: [
          '대운이 바뀌는 자리가 인생의 방향이 바뀌는 자리예요. 아래 세 구간은 미리 준비할수록 편해져요.',
        ],
        bullets: upcoming.length
          ? upcoming.map((i) => `${i.age}세 무렵 (${i.korean}) — ${i.theme}. 이 구간 전에 결과물·사람·습관 중 하나를 정리해 두세요.`)
          : ['지금 구간이 인생의 큰 전환점이에요. 다음 10년에 무엇을 가져갈지 지금 정해 두면 좋아요.'],
      },
      {
        no: '05',
        heading: '2027 열두 달 요약',
        badge: '',
        paragraphs: [
          `2027년은 ${yearFortune(chart, 2027).theme}예요. 점수 상위 세 달은 ${best.map((m) => m.label).join(' · ')}, 하위 두 달은 ${caution.map((m) => m.label).join(' · ')}이에요.`,
        ],
        bullets: months.map((m) => `2027년 ${m.label} · ${m.pillar.korean} · ${m.score}점 — ${m.headline}`),
      },
    ],
    closing: '인생 총운은 정답지가 아니라 지도예요. 같은 사주면 언제 봐도 같은 지도가 나오고, 걸어가는 건 내가 정해요.',
    evidence: [
      `일간 ${chart.dayMaster}(${chart.dayMasterElement}) · 일지 ${dayBranch}`,
      `대운 ${chart.luck ? `${chart.luck.pillars.length}구간 · 시작 ${chart.luck.startAge}세` : '없음'}`,
      `세운 ${todayYear} ${yf.pillar.korean}(${yf.tenGod}) · 2027 ${yearFortune(chart, 2027).pillar.korean}(${yearFortune(chart, 2027).tenGod})`,
    ],
  };
}

/** 목차·본문 배지를 상품 정의의 분량 값 하나로 맞춥니다. */
function withBadges(report: PremiumReport, input: PremiumInput): PremiumReport {
  const product = premiumById(report.id, input);
  return {
    ...report,
    sections: report.sections.map((s) => {
      const part = product.parts.find((p) => p.no === s.no);
      return { ...s, badge: part ? `${part.no}파트 · ${part.lines}${part.unit}` : s.badge };
    }),
  };
}

export function premiumReport(input: PremiumInput, id: PremiumId): PremiumReport {
  switch (id) {
    case 'newyear':
      return withBadges(newYearReport(input), input);
    case 'wealth':
      return withBadges(wealthReport(input), input);
    case 'love':
      return withBadges(loveReport(input), input);
    case 'allinone':
      return withBadges(allInOneReport(input), input);
    default:
      throw new Error(`unknown premium product: ${String(id)}`);
  }
}

/** 문장을 마침표 단위로 나눕니다 — 블러에 쓸 첫 두 줄을 만들 때 씁니다. */
function sentencesOf(text: string): string[] {
  return (text.match(/[^.!?]+[.!?]/g) ?? [text]).map((s) => s.trim()).filter(Boolean);
}

/**
 * 잠금 블록의 블러 줄 — **실제 리포트의 첫 두 줄**입니다.
 * 자리표시 문장을 쓰지 않으므로 파트마다 모양이 다르고, 결제 후 받을 내용의 앞부분과 같습니다.
 */
export function gateBlurLines(input: PremiumInput, id: PremiumId): Record<string, string[]> {
  const report = premiumReport(input, id);
  const out: Record<string, string[]> = {};
  for (const section of report.sections) {
    const lines: string[] = [];
    for (const p of section.paragraphs) {
      for (const s of sentencesOf(p)) {
        if (lines.length < 2) lines.push(s);
      }
      if (lines.length >= 2) break;
    }
    if (lines.length < 2) {
      for (const b of section.bullets) {
        const head = b.split(' — ')[0];
        if (!lines.includes(head)) lines.push(head);
        if (lines.length >= 2) break;
      }
    }
    out[section.no] = lines.slice(0, 2);
  }
  return out;
}

/** 금지어 검사 — 테스트와 카피 검수에 함께 씁니다. */
export const BANNED_COPY = ['적중', '100%', '보장', '무조건', '반드시', '소름', '대박', '용하다', '전국 1위'];
