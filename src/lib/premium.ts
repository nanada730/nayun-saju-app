/**
 * v3.1 — 프리미엄 리포트(유료 상품) 정의와 심화 콘텐츠 조립.
 *
 * 원칙 (수익화 리서치 §3-3)
 * - 무료는 **완결된 3문장**. 잠금 블록은 **선명한 소제목 + 분량 배지 + 질문형 후킹**만 노출합니다.
 * - 잠금 화면에 세일즈 문장을 넣지 않습니다. 본문은 읽을 수 없는 블러(장식)입니다.
 * - 모든 심화 내용은 원국·세운·대운 규칙표에서 결정적으로 나옵니다. 난수 없음.
 * - 효과 보장·단정 표현(적중·100%·보장·무조건 등)은 쓰지 않습니다.
 */
import { calculateFourPillars, getTenGod } from 'manseryeok';
import {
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
  getYearPillar,
  luckTimeline,
  nextLuckDday,
  yearFortune,
  type CompatibilityResult,
} from './forecast';
import { DAY_MASTER, GROUP_READING, PLAIN_GROUP, TEN_GOD_READING } from './readings';
import { josa } from './text';
import { loveCard, moneyCard, personCard } from './voice';

export type PremiumId = 'newyear' | 'wealth' | 'love' | 'allinone';

export interface PremiumPart {
  no: string;
  title: string;
  hook: string;
  /** 잠금 미리보기에 보이는 줄 수 — 실제 본문 분량과 같게 */
  lines: number;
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

export const PREMIUM_PRODUCTS: PremiumProduct[] = [
  {
    id: 'newyear',
    title: '2027 신년 대운 리포트',
    short: '2027 신년',
    price: 9900,
    priceLabel: '9,900원',
    badge: '성수기 · 12~1월에 가장 많이 봐요',
    hook: '2027년, 내게 가장 좋은 달은 몇 월일까요?',
    partLabel: '심화 3파트 · 열두 달',
    where: 'both',
    parts: [
      {
        no: '01',
        title: '2027년의 큰 흐름',
        hook: '정미년의 기운이 내 사주와 어떻게 만나는지',
        lines: 4,
      },
      {
        no: '02',
        title: '열두 달 지도',
        hook: '1월부터 12월까지, 어느 달에 무엇이 움직이는지',
        lines: 12,
      },
      {
        no: '03',
        title: '좋은 달 3 · 조심할 달 2',
        hook: '미리 비워 둘 달과 힘을 실을 달',
        lines: 5,
      },
    ],
    includes: [
      '2027년 세운(정미년)과 내 일간의 관계 풀이 4문단',
      '1~12월 월별 흐름 12칸 — 달마다 점수·테마·한 줄 조언',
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
      { no: '01', title: '내 돈의 그릇', hook: '버는 힘과 모으는 힘, 어느 쪽이 큰지', lines: 4 },
      { no: '02', title: '새는 구멍', hook: '돈이 나가는 방식과 조심할 달', lines: 4 },
      { no: '03', title: '일과 3년 로드맵', hook: '올해·내년·내후년, 어디로 움직일지', lines: 3 },
    ],
    includes: [
      '재물의 그릇 판정 — 버는 힘·모으는 힘·나누는 힘의 비율',
      '돈이 새는 방식과 그 구멍이 커지는 달 2곳',
      '잘 맞는 일 스타일과 미루면 손해인 행동 1개',
      '3년 로드맵: 올해·내년·내후년 세운의 테마와 준비할 것',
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
    parts: [
      { no: '01', title: '끌리는 사람과 반복되는 패턴', hook: '왜 같은 사람에게 자꾸 마음이 갈까요?', lines: 4 },
      { no: '02', title: '인연이 움직이는 때', hook: '다음 흐름은 몇 월부터일까요?', lines: 4 },
      { no: '03', title: '오래 가는 3가지 약속', hook: '이 관계를 지키는 현실적인 규칙', lines: 3 },
    ],
    includes: [
      '내가 끌리는 사람의 결과 관계에서 반복되는 패턴',
      '인연이 움직이기 쉬운 달 3곳 (내 사주와 세운의 관계)',
      '서운해지는 지점과 화해하는 말투 예시',
      '두 사람을 함께 볼 때: 기질 지도·부딪히는 구조·오래 가는 약속 3개',
    ],
  },
  {
    id: 'allinone',
    title: '인생 총운 올인원 3종',
    short: '인생 총운',
    price: 29900,
    priceLabel: '29,900원',
    badge: '가장 많이 담은 묶음',
    hook: '내 사주 하나로, 인생의 큰 지도까지 볼까요?',
    partLabel: '심화 5파트 · 올인원',
    where: 'reading',
    parts: [
      { no: '01', title: '인생의 결', hook: '타고난 성향과 평생 쓰는 강점', lines: 5 },
      { no: '02', title: '일과 돈 10년 지도', hook: '지금 구간과 다음 구간에 무엇을 심을지', lines: 5 },
      { no: '03', title: '사람과 사랑', hook: '곁에 두면 좋은 사람과 조심할 관계', lines: 4 },
      { no: '04', title: '인생 전환점 3개', hook: '크게 방향이 바뀌는 세 구간', lines: 3 },
      { no: '05', title: '2027 열두 달 요약', hook: '가까운 한 해를 한 장에', lines: 6 },
    ],
    includes: [
      '인생의 결 — 성격·강점·그림자·평생의 과제',
      '대운 10년 지도 — 지금 구간과 다음 두 구간의 테마',
      '사람과 사랑 — 관계의 리듬과 반복 패턴',
      '인생 전환점 3개 — 방향이 바뀌는 시기와 준비',
      '2027년 열두 달 요약 (신년 리포트 전체 포함)',
    ],
  },
];

export function premiumById(id: PremiumId): PremiumProduct {
  const found = PREMIUM_PRODUCTS.find((p) => p.id === id);
  if (!found) throw new Error(`unknown premium product: ${id}`);
  return found;
}

/** 결제 버튼 위에 반드시 보이는 고지 (전자상거래법 제13·17조 · 참고용) */
export const PREMIUM_NOTICE = [
  '이 리포트는 전통 명리학 규칙표로 계산한 참고·자기성찰용 콘텐츠예요. 의료·재무·법률 결정을 대신하지 않아요.',
  '지금은 스토어 정식 출시 전이라 실제 결제가 이뤄지지 않아요. 정식 출시 시 인앱결제(Apple·Google)로 열리고, 가격은 출시 시점에 다시 안내해요.',
  '디지털 콘텐츠라 제공이 시작되면 청약철회가 제한될 수 있어요. 대신 결제 전에 무료 3문장과 목차·분량을 모두 보여 드려요.',
  '한 번 산 리포트는 기기에 보관되고, 같은 리포트를 다시 결제하지 않아요. 구독·코인 없음.',
];

export const PREVIEW_LABEL = '기획자 미리보기 잠금 해제';
export const PREVIEW_ON_LABEL = '미리보기 켜짐 · 실제 내용을 보는 중';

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
  advice: string;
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
    const tail = !rel
      ? '크게 부딪히는 자리는 없어요.'
      : rel.type === '육합'
        ? '사람과 일이 부드럽게 이어져요.'
        : rel.type === '충'
          ? '계획이 바뀌기 쉬우니 여유를 두세요.'
          : rel.type === '형'
            ? '말이 세지지 않게 한 박자 쉬어 가세요.'
            : '약속은 한 번 더 확인하는 게 좋아요.';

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
      advice: `${TEN_GOD_READING[tenGod]?.advice ?? '무리하지 말고 내 속도를 지키세요.'} ${tail}`,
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

function monthList(months: MonthOutlook[], n = 3, kind: 'best' | 'caution' = 'best'): string {
  const picked = kind === 'best' ? bestMonths(months, n) : cautionMonths(months, n);
  return picked
    .sort((a, b) => a.month - b.month)
    .map((m) => `${m.label}(${m.score}점)`)
    .join(' · ');
}

function newYearReport({ chart, year = 2027 }: PremiumInput): PremiumReport {
  const yf = yearFortune(chart, year);
  const months = monthlyOutlook(chart, year);
  const best = bestMonths(months, 3).sort((a, b) => a.month - b.month);
  const caution = cautionMonths(months, 2).sort((a, b) => a.month - b.month);
  const dm = DAY_MASTER[chart.dayMaster];

  return {
    id: 'newyear',
    title: `${year} 신년 대운 리포트`,
    subtitle: `${chart.input.name}님 · ${yf.year}년 ${yf.pillar.korean}(${yf.pillar.hanja})`,
    sections: [
      {
        no: '01',
        heading: `${year}년의 큰 흐름`,
        badge: '1파트 · 4문단',
        paragraphs: [
          `${year}년은 ${yf.pillar.korean}(${yf.pillar.hanja})의 해예요. 내 중심 글자 ${chart.dayMaster}(${chart.dayMasterElement})와 이 해의 첫 글자 ${yf.pillar.stem}${josa(yf.pillar.stem, '이/가')} 만나 ${yf.tenGod}의 결을 만들어요.`,
          `${yf.headline}. ${TEN_GOD_READING[yf.tenGod]?.theme ?? '한 해의 흐름을 천천히 살펴보세요.'}`,
          `점수로 보면 ${yf.score}점이에요. 50점을 기준으로 봤을 때 ${yf.score >= 65 ? '평소보다 힘이 실리는 해라서, 미뤄 둔 일을 꺼내기 좋아요' : yf.score >= 50 ? '무리하지 않으면 담담하게 지나가는 해예요' : '속도를 줄이고 안을 다지는 쪽이 유리한 해예요'}.`,
          `${dm.title}의 결을 가진 사람에게 이 해는 ‘${yf.theme}’으로 기억될 가능성이 커요. 크게 바꾸기보다 한 가지를 끝까지 가져가는 쪽을 권해요.`,
        ],
        bullets: yf.points,
      },
      {
        no: '02',
        heading: '열두 달 지도',
        badge: '12개월',
        paragraphs: [
          '달마다 오는 글자가 내 일간·일지와 만나는 방식으로 점수를 매겼어요. 50점이 평소, 65점 이상이면 힘을 실어도 좋은 달, 40점 아래는 속도를 줄이는 달이에요.',
        ],
        bullets: months.map(
          (m) => `${m.label} · ${m.pillar.korean} · ${m.score}점 — ${m.headline}. ${m.advice}`,
        ),
      },
      {
        no: '03',
        heading: '좋은 달 3 · 조심할 달 2',
        badge: '5개',
        paragraphs: [
          `힘을 실을 달은 ${best.map((m) => m.label).join(' · ')}이에요. 이 달에는 미뤄 둔 신청·연락·제안을 꺼내 보세요.`,
          `속도를 줄일 달은 ${caution.map((m) => m.label).join(' · ')}이에요. 큰 결정은 한 주 미루고, 돈이 나가는 일은 금액을 먼저 정해 두세요.`,
        ],
        bullets: [
          ...best.map((m) => `${m.label} (${m.score}점) — ${m.headline}. ${m.advice}`),
          ...caution.map((m) => `${m.label} (${m.score}점) — ${m.headline}. ${m.advice}`),
        ],
      },
    ],
    closing: `정리하면, ${year}년은 ${monthList(months, 3)}에 움직이고 ${monthList(months, 2, 'caution')}에 쉬어 가는 해예요. 같은 사주면 언제 봐도 같은 답이 나와요.`,
    evidence: yf.evidence,
  };
}

function wealthReport({ chart }: PremiumInput): PremiumReport {
  const money = moneyCard(chart);
  const vessel = wealthVessel(chart);
  const year = todayInSeoul().year;
  const months = monthlyOutlook(chart, year);
  const caution = cautionMonths(months, 2).sort((a, b) => a.month - b.month);
  const years = [year, year + 1, year + 2].map((y) => yearFortune(chart, y));
  const dominant = (Object.entries(chart.groupCounts) as Array<[string, number]>).sort((a, b) => b[1] - a[1])[0][0];
  const group = GROUP_READING[dominant] ?? GROUP_READING['비겁'];

  return {
    id: 'wealth',
    title: '내 재물·직업 딥 리포트',
    subtitle: `${chart.input.name}님 · ${vessel.name}`,
    sections: [
      {
        no: '01',
        heading: '내 돈의 그릇',
        badge: '1파트 · 4문단',
        paragraphs: [
          `내 사주에서 가장 크게 자리한 힘은 ‘${PLAIN_GROUP[dominant] ?? dominant}’이에요. 그래서 돈도 ‘${group.title}’의 방식으로 움직여요.`,
          `${vessel.body}`,
          `버는 힘 ${vessel.earn} · 모으는 힘 ${vessel.keep} · 나누는 힘 ${vessel.share}로 봤어요. ${vessel.keep >= vessel.earn ? '버는 힘보다 모으는 힘이 커서, 한 번 들어온 돈을 지키는 쪽에 강점이 있어요.' : '버는 힘이 모으는 힘보다 커서, 들어오는 길을 넓히는 쪽이 성과가 빨라요.'}`,
          `지금의 버는 방식은 이래요. ${money.style}`,
        ],
        bullets: [
          `가장 많은 힘: ${dominant} ${chart.groupCounts[dominant] ?? 0}개`,
          `재성 비중 ${Math.round(((chart.groupCounts['재성'] ?? 0) / (Object.values(chart.groupCounts).reduce((a, b) => a + b, 0) || 1)) * 100)}% · 비겁 비중 ${Math.round(((chart.groupCounts['비겁'] ?? 0) / (Object.values(chart.groupCounts).reduce((a, b) => a + b, 0) || 1)) * 100)}%`,
        ],
      },
      {
        no: '02',
        heading: '새는 구멍',
        badge: '1파트 · 4문단',
        paragraphs: [
          `돈이 새는 방식은 ${money.leak}`,
          `${year}년에 이 구멍이 커지기 쉬운 달은 ${caution.map((m) => m.label).join(' · ')}이에요. 이 두 달은 고정 지출을 먼저 확인하고, 새로 시작하는 결제는 한 주 미뤄 보세요.`,
          `반대로 ${monthList(months, 2)}에는 들어오는 돈을 정리하기 좋아요. 미뤄 둔 정산·청구·환급을 이 달에 끝내면 체감이 커요.`,
          `잘 맞는 일은 이래요. ${money.work}`,
        ],
        bullets: [
          `새는 구멍: ${money.leak}`,
          `조심할 달: ${caution.map((m) => m.label).join(' · ')}`,
          `정리하기 좋은 달: ${monthList(months, 2)}`,
        ],
      },
      {
        no: '03',
        heading: '일과 3년 로드맵',
        badge: '3년',
        paragraphs: [
          `올해(${years[0].year})는 ${years[0].theme}의 해예요. ${years[0].headline}`,
          `내년(${years[1].year})은 ${years[1].theme}, 내후년(${years[2].year})은 ${years[2].theme}의 결이 와요. 지금 하는 일이 이 세 해 중 어디에 값이 붙는지 보고, 올해는 결과물을 남기는 쪽에 시간을 쓰세요.`,
        ],
        bullets: years.map((y) => `${y.year}년 · ${y.pillar.korean} · ${y.score}점 — ${y.headline}. ${y.points[0] ?? ''}`),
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

  const sections: ReportSection[] = [
    {
      no: '01',
      heading: partner ? '두 사람의 기질 지도' : '끌리는 사람과 반복되는 패턴',
      badge: '1파트 · 4문단',
      paragraphs: partner
        ? [
            `${chart.input.name}님은 ${chart.dayMaster}(${chart.dayMasterElement}) — ${DAY_MASTER[chart.dayMaster].title}의 결이에요. ${partner.name}님은 ${partner.chart.dayMaster}(${partner.chart.dayMasterElement}) — ${DAY_MASTER[partner.chart.dayMaster].title}의 결이고요.`,
            `두 사람의 참고 지수는 ${compat?.score ?? 0}점, ${compat?.tier ?? '보류'} 구간이에요. ${compat?.summary ?? ''}`,
            `좋은 자리는 이래요. ${(compat?.chemistry ?? []).map((c) => c.detail).join(' ')}`,
            `다만 이 지수는 두 명식의 오행과 지지 관계만 본 값이에요. 관계의 시작이나 지속을 정하지 않아요.`,
          ]
        : [
            `내가 끌리는 사람은 이래요. ${love.attract}`,
            `관계에서 반복되는 패턴이 있어요. ${love.pattern}`,
            `이 패턴은 일지 ${dayBranch}(${chart.pillars.find((p) => p.key === 'day')?.branchTenGod ?? ''})의 결에서 와요. 같은 자리에서 같은 선택을 반복하기 쉬운 이유예요.`,
            `조심할 점은 이래요. ${love.care}`,
          ],
      bullets: partner
        ? (compat?.tension ?? []).map((t) => `${t.label} — ${t.detail}`)
        : love.sals.map((s) => `${s.label} — ${s.text}`),
    },
    {
      no: '02',
      heading: partner ? '부딪히는 구조' : '인연이 움직이는 때',
      badge: '1파트 · 4문단',
      paragraphs: partner
        ? [
            `부딪히는 지점은 감정이 아니라 속도 차이에서 와요. ${(compat?.tension ?? [])[0]?.detail ?? '서로의 속도를 확인해 보세요.'}`,
            `특히 ${partner.name}님의 일지 ${dayBranchOf(partner.chart)}와 ${chart.input.name}님의 일지 ${dayBranch}의 관계가 결정을 내리는 방식에 영향을 줘요.`,
            `그래도 이 자리는 미리 알면 줄어요. 갈등이 생겼을 때 ‘누가 맞는지’보다 ‘다음에 어떻게 할지’를 먼저 말해 보세요.`,
            `두 사람 사이에 결정을 미루는 쪽이 늘 같다면, 그 역할을 한 번 바꿔 보는 것만으로도 체감이 달라져요.`,
          ]
        : [
            `인연이 움직이기 쉬운 달은 ${windows.map((m) => `${m.year}년 ${m.month}월`).join(' · ')}이에요. 이 달에는 상대를 만나는 자리, 소개, 연락이 자연스럽게 이어져요.`,
            windows[0]
              ? `${windows[0].year}년 ${windows[0].month}월은 ${windows[0].headline}이라, 먼저 말을 꺼내는 쪽이 유리해요.`
              : '올해는 인연의 자리가 크게 움직이지 않아요. 대신 내 기준을 정리하는 해로 쓰면 좋아요.',
            `관계의 리듬은 이래요. ${love.rhythm}`,
            `좋은 사람을 만나는 것보다, 내가 편한 속도를 아는 게 오래 가는 비결이에요.`,
          ],
      bullets: partner
        ? [`대화 템포: ${compat?.evidence[0] ?? '두 명식의 오행 관계로 봤어요.'}`, `서운함: 속도가 다를 때 생겨요.`]
        : windows.map((m) => `${m.year}년 ${m.month}월 (${m.score}점) — ${m.headline}. ${m.advice}`),
    },
    {
      no: '03',
      heading: '오래 가는 3가지 약속',
      badge: '3개',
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
            `약속 3 · ${love.care}`,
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

function allInOneReport(input: PremiumInput): PremiumReport {
  const { chart } = input;
  const person = personCard(chart);
  const money = moneyCard(chart);
  const love = loveCard(chart);
  const dm = DAY_MASTER[chart.dayMaster];
  const timeline = luckTimeline(chart);
  const dday = nextLuckDday(chart);
  const year = todayInSeoul().year;
  const yf = yearFortune(chart, year);
  const months = monthlyOutlook(chart, 2027);
  const best = bestMonths(months, 3).sort((a, b) => a.month - b.month);
  const caution = cautionMonths(months, 2).sort((a, b) => a.month - b.month);
  const upcoming = (timeline?.items ?? []).filter((i) => !i.isPast && !i.isCurrent).slice(0, 3);

  return {
    id: 'allinone',
    title: '인생 총운 올인원',
    subtitle: `${chart.input.name}님 · ${dm.title} · ${currentAge(chart.solar)}세`,
    sections: [
      {
        no: '01',
        heading: '인생의 결',
        badge: '1파트 · 5문단',
        paragraphs: [
          `중심 글자 ${chart.dayMaster}(${chart.dayMasterElement}) — ${dm.title}의 사람이에요. ${dm.summary}`,
          `강점은 이래요. ${person.strength}`,
          `그림자는 이래요. ${person.weakSpot}`,
          `겉으로는 ${person.outside} 속으로는 ${person.inside}`,
          `평생의 과제는 ‘${dm.keywords.join(' · ')}’를 균형 있게 쓰는 일이에요. ${dm.note}`,
        ],
        bullets: person.keywords,
      },
      {
        no: '02',
        heading: '일과 돈 10년 지도',
        badge: '1파트 · 5문단',
        paragraphs: [
          `지금은 ${timeline?.current ? `${timeline.current.age}–${timeline.current.age + 10}세 ‘${timeline.current.theme}’ 구간` : '첫 대운 전'}이에요.`,
          dday
            ? `다음 구간은 ${dday.targetLabel} 무렵, ${dday.nextAge}세 ‘${dday.theme}’로 바뀌어요. ${dday.days >= 0 ? `약 ${dday.days}일 남았어요.` : '이미 그 구간에 들어섰어요.'}`
            : '아직 큰 흐름이 잡히지 않았어요.',
          `돈은 ‘${money.title}’의 방식으로 움직여요. ${money.style}`,
          `새는 구멍은 이래요. ${money.leak}`,
          `올해(${year})는 ${yf.theme}의 해예요. ${yf.headline}`,
        ],
        bullets: (timeline?.items ?? [])
          .filter((i) => i.isCurrent || !i.isPast)
          .slice(0, 5)
          .map((i) => `${i.age}–${i.endAge}세 · ${i.korean} · ${i.theme}${i.isCurrent ? ' (지금)' : ''}`),
      },
      {
        no: '03',
        heading: '사람과 사랑',
        badge: '1파트 · 4문단',
        paragraphs: [
          `끌리는 사람은 이래요. ${love.attract}`,
          `반복되는 패턴은 이래요. ${love.pattern}`,
          `관계의 리듬은 이래요. ${love.rhythm}`,
          `조심할 점은 이래요. ${love.care}`,
        ],
        bullets: love.sals.map((s) => `${s.label} — ${s.text}`),
      },
      {
        no: '04',
        heading: '인생 전환점 3개',
        badge: '3개',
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
        badge: '12개월',
        paragraphs: [
          `2027년은 ${yearFortune(chart, 2027).theme}의 해예요. 힘을 실을 달은 ${best.map((m) => m.label).join(' · ')}, 속도를 줄일 달은 ${caution.map((m) => m.label).join(' · ')}이에요.`,
        ],
        bullets: months.map((m) => `2027년 ${m.label} · ${m.pillar.korean} · ${m.score}점 — ${m.headline}`),
      },
    ],
    closing: '인생 총운은 정답지가 아니라 지도예요. 같은 사주면 언제 봐도 같은 지도가 나오고, 걸어가는 건 내가 정해요.',
    evidence: [
      `일간 ${chart.dayMaster}(${chart.dayMasterElement}) · 일지 ${dayBranchOf(chart)}`,
      `대운 ${chart.luck ? `${chart.luck.pillars.length}구간 · 시작 ${chart.luck.startAge}세` : '없음'}`,
      `세운 ${year} ${yf.pillar.korean}(${yf.tenGod}) · 2027 ${yearFortune(chart, 2027).pillar.korean}(${yearFortune(chart, 2027).tenGod})`,
    ],
  };
}

export function premiumReport(input: PremiumInput, id: PremiumId): PremiumReport {
  switch (id) {
    case 'newyear':
      return newYearReport(input);
    case 'wealth':
      return wealthReport(input);
    case 'love':
      return loveReport(input);
    case 'allinone':
      return allInOneReport(input);
    default:
      throw new Error(`unknown premium product: ${String(id)}`);
  }
}

/** 잠금 블록에 보여 줄 블러 미리보기 줄 — 실제 분량만 알려 주고 내용은 숨깁니다. */
export function blurPreviewLines(part: PremiumPart): string[] {
  const filler = '이 자리에 실제 리포트 문장이 들어갑니다. 같은 사주면 언제 봐도 같은 답이 나옵니다.';
  return Array.from({ length: Math.max(2, part.lines) }, (_, i) => filler.slice(0, 18 + ((i * 7) % 12)));
}

/** 금지어 검사 — 테스트와 카피 검수에 함께 씁니다. */
export const BANNED_COPY = ['적중', '100%', '보장', '무조건', '반드시', '소름', '대박', '용하다', '전국 1위'];
