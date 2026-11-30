/**
 * v2.0 확장 계산 — 100점 오늘 카드·시간대 흐름·30일 캘린더·대운 D-day·올해 세운·궁합.
 * 모든 값은 규칙표 대조로만 만들며 난수를 쓰지 않습니다. 같은 입력·같은 날짜 → 같은 결과.
 */
import { calculateFourPillars, getTenGod } from 'manseryeok';
import {
  BRANCH_ELEMENT,
  BRANCHES_HANJA,
  ELEMENT_CONTROLS,
  ELEMENT_GENERATES,
  SAMHAP_GROUPS,
  STEM_COMBINE,
  STEM_ELEMENT,
  STEMS_HANJA,
  branchRelation,
  type Branch,
  type Element,
  type Stem,
} from './data';
import {
  computeDailyFortune,
  currentAge,
  todayInSeoul,
  type ChartResult,
  type DailyFortune,
} from './engine';
import { DAY_MASTER, GROUP_READING, LUCK_THEME, PLAIN_GROUP, TEN_GOD_READING } from './readings';
import { josa } from './text';

export interface CalendarDay {
  year: number;
  month: number;
  day: number;
  /** 2026년 11월 30일 (월) */
  label: string;
  /** 월 */
  weekday: string;
}

const WEEKDAY = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', weekday: 'short' });

function clamp(value: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function addDays(base: { year: number; month: number; day: number }, n: number): { year: number; month: number; day: number } {
  const t = Date.UTC(base.year, base.month - 1, base.day) + n * 86_400_000;
  const d = new Date(t);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

export function describeDate(base: { year: number; month: number; day: number }): CalendarDay {
  const weekday = WEEKDAY.format(new Date(Date.UTC(base.year, base.month - 1, base.day, 3)));
  return {
    ...base,
    weekday,
    label: `${base.year}년 ${base.month}월 ${base.day}일 (${weekday})`,
  };
}

/* ------------------------------------------------------------------ */
/* 1. 시간대별 흐름 (새벽·아침·오전·오후·저녁·밤)                       */
/* ------------------------------------------------------------------ */

export interface HourSlot {
  key: string;
  label: string;
  /** 이 구간에 들어가는 두 시진 (예: 인·묘) */
  zhi: string;
  /** 시진 두 개를 합친 시간 범위 (24시간 표기) */
  range: string;
  branches: [Branch, Branch];
  score: number;
  note: string;
  tone: 'up' | 'down' | 'calm';
}

export interface HourlyFlow {
  slots: HourSlot[];
  best: HourSlot;
  worst: HourSlot;
  summary: string;
}

/** 시진별 시간 범위 — 라벨과 지지가 어긋나지 않도록 이 표만 참조합니다. */
export const SIJIN_HOURS: Record<Branch, string> = {
  자: '23–01', 축: '01–03', 인: '03–05', 묘: '05–07', 진: '07–09', 사: '09–11',
  오: '11–13', 미: '13–15', 신: '15–17', 유: '17–19', 술: '19–21', 해: '21–23',
};

/** 하루를 시진 두 개씩 묶어 6구간으로 나눕니다 (03시에 시작해 다음 날 03시까지). */
const HOUR_SLOTS: Array<{ key: string; label: string; branches: [Branch, Branch]; base: number }> = [
  { key: 'morning', label: '아침', branches: ['인', '묘'], base: 3 },
  { key: 'forenoon', label: '오전', branches: ['진', '사'], base: 5 },
  { key: 'afternoon', label: '오후', branches: ['오', '미'], base: 2 },
  { key: 'evening', label: '저녁', branches: ['신', '유'], base: 0 },
  { key: 'night', label: '밤', branches: ['술', '해'], base: -4 },
  { key: 'dawn', label: '새벽', branches: ['자', '축'], base: -3 },
];

const HOUR_REL_WEIGHT: Record<string, number> = { 육합: 7, 충: -9, 형: -5, 파: -4, 해: -3 };

/** 두 지지를 묶은 구간 라벨 (03–07) */
export function slotRange([a, b]: [Branch, Branch]): string {
  return `${SIJIN_HOURS[a].split('–')[0]}–${SIJIN_HOURS[b].split('–')[1]}`;
}

/** 오늘 하루를 6구간으로 나눠 각 시간대 점수를 만든다 (일진 지지와의 합·충 + 내 일간과의 생극). */
export function hourlyFlow(chart: ChartResult, fortune: DailyFortune): HourlyFlow {
  const dmElement = chart.dayMasterElement;
  const dayBranch = chart.pillars.find((p) => p.key === 'day')?.branch ?? chart.pillars[2].branch;

  function adjust(branch: Branch) {
    let adj = 0;
    const relToday = branchRelation(branch, fortune.dayPillar.branch);
    const relSelf = branchRelation(branch, dayBranch);
    if (relToday) adj += HOUR_REL_WEIGHT[relToday.type] ?? 0;

    const el = BRANCH_ELEMENT[branch];
    if (ELEMENT_GENERATES[el] === dmElement) adj += 3;
    else if (el === dmElement) adj += 2;
    else if (ELEMENT_GENERATES[dmElement] === el) adj -= 1;
    else adj -= 3;

    if (relSelf?.type === '육합') adj += 2;
    if (relSelf?.type === '충') adj -= 2;
    return { adj, relToday, el };
  }

  const slots: HourSlot[] = HOUR_SLOTS.map((slot) => {
    const parts = slot.branches.map((b) => ({ branch: b, ...adjust(b) }));
    const adj = Math.round(parts.reduce((sum, p) => sum + p.adj, 0) / parts.length);

    // 구간 안에서 일진과 가장 세게 얽힌 시진의 관계로 한 줄 설명을 만듭니다.
    const lead = [...parts].sort((a, b) => Math.abs(b.relToday ? HOUR_REL_WEIGHT[b.relToday.type] ?? 0 : 0) - Math.abs(a.relToday ? HOUR_REL_WEIGHT[a.relToday.type] ?? 0 : 0))[0];
    const rel = lead.relToday;
    const el = lead.el;
    let note: string;
    if (rel?.type === '육합') note = '일진과 합 — 사람과 일이 부드럽게 이어지는 시간';
    else if (rel?.type === '충') note = '일진과 충 — 일정 변경과 말다툼을 조심할 시간';
    else if (rel?.type === '형') note = '일진과 형 — 예민해지기 쉬우니 서두르지 마세요';
    else if (rel?.type === '파' || rel?.type === '해') note = '일진과 어긋나는 자리 — 약속을 한 번 더 확인하세요';
    else if (ELEMENT_GENERATES[el] === dmElement) note = `내 ${dmElement} 기운을 채워 주는 시간`;
    else if (ELEMENT_GENERATES[dmElement] === el) note = '에너지가 밖으로 나가는 시간 — 무리하지 마세요';
    else note = '내 페이스로 정리하기 좋은 시간';

    const tone: HourSlot['tone'] = adj >= 5 ? 'up' : adj <= -5 ? 'down' : 'calm';
    return {
      key: slot.key,
      label: slot.label,
      zhi: slot.branches.join('·'),
      range: slotRange(slot.branches),
      branches: slot.branches,
      score: clamp(fortune.score + slot.base + adj),
      note,
      tone,
    };
  });

  const sorted = [...slots].sort((a, b) => b.score - a.score);
  const best = sorted[0];
  const worst = sorted[sorted.length - 1];
  const bestName = `${best.label}(${best.zhi} ${best.range})${josa(best.label, '이/가')}`;
  const worstName = `${worst.label}(${worst.zhi} ${worst.range})${josa(worst.label, '은/는')}`;
  const summary =
    best.score - worst.score >= 12
      ? `${bestName} 가장 좋아요. ${worstName} 힘을 빼는 편이 좋아요.`
      : '시간대에 따른 기복이 크지 않아요. 하루 리듬을 고르게 가져가세요.';

  return { slots, best, worst, summary };
}

/* ------------------------------------------------------------------ */
/* 2. 30일 운세 캘린더                                                  */
/* ------------------------------------------------------------------ */

export interface ForecastDay {
  year: number;
  month: number;
  day: number;
  label: string;
  weekday: string;
  score: number;
  band: DailyFortune['band'];
  headline: string;
  dayPillar: DailyFortune['dayPillar'];
  topRelation: string;
}

export function dailyForecast(chart: ChartResult, days = 30, from = todayInSeoul()): ForecastDay[] {
  const out: ForecastDay[] = [];
  for (let i = 0; i < days; i += 1) {
    const base = addDays(from, i);
    const date = describeDate(base);
    const f = computeDailyFortune(chart, date);
    const top = [...f.relations]
      .filter((r) => r.kind !== '천간' || r.weight !== 0)
      .sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight))[0];
    out.push({
      ...base,
      label: date.label,
      weekday: date.weekday,
      score: f.score,
      band: f.band,
      headline: f.headline,
      dayPillar: f.dayPillar,
      topRelation: top ? top.label : '두드러지는 합·충 없음',
    });
  }
  return out;
}

/** 어제 대비 점수 변화 (오늘 - 어제) */
export function scoreDelta(chart: ChartResult, today = todayInSeoul()): number {
  const y = computeDailyFortune(chart, describeDate(addDays(today, -1)));
  const t = computeDailyFortune(chart, describeDate(today));
  return t.score - y.score;
}

export interface ForecastMonth {
  year: number;
  month: number;
  /** 이 달의 첫 날이 forecast 배열에서 차지하는 위치 */
  startIndex: number;
  days: ForecastDay[];
}

/** 30일 캘린더를 달 단위로 나눕니다 — 11월에서 12월로 넘어가는 지점을 화면에 표시하기 위해서입니다. */
export function groupByMonth(days: ForecastDay[]): ForecastMonth[] {
  const out: ForecastMonth[] = [];
  days.forEach((d, i) => {
    const last = out[out.length - 1];
    if (!last || last.year !== d.year || last.month !== d.month) {
      out.push({ year: d.year, month: d.month, startIndex: i, days: [d] });
    } else {
      last.days.push(d);
    }
  });
  return out;
}

/* ------------------------------------------------------------------ */
/* 3. 대운 타임라인 · D-day · 올해 세운                                 */
/* ------------------------------------------------------------------ */

export interface LuckItem {
  age: number;
  endAge: number;
  korean: string;
  tenGod: string;
  theme: string;
  isCurrent: boolean;
  isPast: boolean;
}

export interface LuckTimeline {
  age: number;
  items: LuckItem[];
  current: LuckItem | null;
  /** 현재 대운 진행률 0~1 */
  progress: number;
}

export function luckTimeline(chart: ChartResult, now = new Date()): LuckTimeline | null {
  if (!chart.luck) return null;
  const age = currentAge(chart.solar, now);
  const items: LuckItem[] = chart.luck.pillars.map((p) => {
    const tenGod = getTenGod(chart.dayMaster, p.stem);
    return {
      age: p.age,
      endAge: p.age + 10,
      korean: p.korean,
      tenGod,
      theme: LUCK_THEME[tenGod] ?? `${tenGod}의 10년`,
      isCurrent: age >= p.age && age < p.age + 10,
      isPast: age >= p.age + 10,
    };
  });
  const current = items.find((i) => i.isCurrent) ?? null;
  const progress = current ? Math.max(0, Math.min(1, (age - current.age) / 10)) : 0;
  return { age, items, current, progress };
}

export interface LuckDday {
  /** 양수면 앞으로 남은 날, 음수면 이미 지난 날 */
  days: number;
  targetLabel: string;
  nextAge: number;
  korean: string;
  theme: string;
  current: LuckItem | null;
  progress: number;
}

export function nextLuckDday(chart: ChartResult, now = new Date()): LuckDday | null {
  const tl = luckTimeline(chart, now);
  if (!tl) return null;
  const idx = tl.items.findIndex((i) => i.isCurrent);
  const next = idx >= 0 ? tl.items[idx + 1] : tl.items.find((i) => i.age > tl.age) ?? null;
  if (!next) return null;

  const target = new Date(Date.UTC(chart.solar.year + next.age, chart.solar.month - 1, chart.solar.day, 3));
  const today = todayInSeoul(now);
  const nowNoon = Date.UTC(today.year, today.month - 1, today.day, 3);
  const days = Math.ceil((target.getTime() - nowNoon) / 86_400_000);
  const targetLabel = `${target.getUTCFullYear()}년 ${target.getUTCMonth() + 1}월 ${target.getUTCDate()}일`;

  return {
    days,
    targetLabel,
    nextAge: next.age,
    korean: next.korean,
    theme: next.theme,
    current: tl.current,
    progress: tl.progress,
  };
}

export interface YearPillar {
  stem: string;
  branch: Branch;
  korean: string;
  hanja: string;
}

/** 세운(歲運)의 연주 — 입춘 경계를 피하려고 그해 7월 1일 정오로 계산합니다. */
export function getYearPillar(year: number): YearPillar {
  const r = calculateFourPillars({ year, month: 7, day: 1, hour: 12, minute: 0 });
  const stem = r.year.heavenlyStem as Stem;
  const branch = r.year.earthlyBranch as Branch;
  return {
    stem,
    branch,
    korean: r.yearString,
    hanja: `${STEMS_HANJA[stem]}${BRANCHES_HANJA[branch]}`,
  };
}

/**
 * 세운(年)의 테마 — 일운 문구('…의 날')를 연간에 그대로 쓰면 연도 문장이 어색해집니다.
 *
 * v3.1.2: `압박을 이겨내는의 해`처럼 '…하는' + '의 해'가 겹치던 9건을 없앱니다.
 * 십성마다 한 해 문장을 **명시적으로** 적어 두고, 표에 없는 값만 규칙으로 만듭니다.
 */
export const YEAR_THEME: Record<string, string> = {
  비견: '내 페이스가 살아나는 해',
  겁재: '나누고 겨루는 해',
  식신: '편안하게 표현하는 해',
  상관: '재치가 살아나는 해',
  편재: '기회가 움직이는 해',
  정재: '차곡차곡 쌓는 해',
  편관: '압박을 버텨내는 해',
  정관: '질서와 책임의 해',
  편인: '혼자 깊어지는 해',
  정인: '배움과 도움을 받는 해',
};

export function yearTheme(tenGod: string): string {
  const fixed = YEAR_THEME[tenGod];
  if (fixed) return fixed;
  const title = TEN_GOD_READING[tenGod]?.title ?? '새로운 흐름';
  const base = title.replace(/의 날$/, '').replace(/날$/, '').trim();
  // 관형형(…하는·…받는·…내는)은 '의 해'를 붙이지 않고 바로 '해'로 이어 붙입니다.
  if (/(하는|받는|내는|되는|있는|없는|는)$/.test(base)) return `${base} 해`;
  return `${base}의 해`;
}

/** 세운 근거 문장의 '올해'를 그 해로 바꿉니다 — 리포트는 화면의 올해와 다른 해를 다룹니다. */
export function yearPoints(yf: YearFortune, todayYear = todayInSeoul().year): string[] {
  return yf.year === todayYear ? yf.points : yf.points.map((p) => p.replace(/올해/g, `${yf.year}년`));
}

export interface YearFortune {
  year: number;
  pillar: YearPillar;
  tenGod: string;
  score: number;
  headline: string;
  theme: string;
  points: string[];
  evidence: string[];
}

export function yearFortune(chart: ChartResult, year = todayInSeoul().year): YearFortune {
  const pillar = getYearPillar(year);
  const stem = pillar.stem as Stem;
  const tenGod = getTenGod(chart.dayMaster, stem);
  const yearElement = STEM_ELEMENT[stem];
  const dmElement = chart.dayMasterElement;
  const points: string[] = [];

  let weight = TEN_GOD_READING[tenGod]?.score ?? 0;
  if (yearElement === dmElement) {
    points.push(`올해도 ${yearElement} 기운이라 내 페이스가 그대로 이어져요.`);
    weight += 3;
  } else if (ELEMENT_GENERATES[yearElement] === dmElement) {
    points.push(`올해의 ${yearElement} 기운이 내 ${dmElement}${josa(dmElement, '을/를')} 채워 줘요. 도움과 여유가 따라와요.`);
    weight += 6;
  } else if (ELEMENT_GENERATES[dmElement] === yearElement) {
    points.push(`내 ${dmElement} 기운이 올해의 ${yearElement}${josa(yearElement, '을/를')} 밀어 줘요. 쓰는 만큼 채워야 해요.`);
    weight += 1;
  } else if (ELEMENT_CONTROLS[yearElement] === dmElement) {
    points.push(`올해의 ${yearElement} 기운이 내 ${dmElement}${josa(dmElement, '을/를')} 누르는 해예요. 압박이 오지만 그만큼 단단해져요.`);
    weight -= 4;
  } else {
    points.push(`내 ${dmElement} 기운이 올해의 ${yearElement}${josa(yearElement, '을/를')} 누르는 해예요. 성과를 챙기되 힘이 들어요.`);
    weight += 2;
  }

  const dayBranch = chart.pillars.find((p) => p.key === 'day')?.branch ?? chart.pillars[2].branch;
  const rel = branchRelation(pillar.branch, dayBranch);
  if (rel) {
    const w = rel.type === '육합' ? 6 : rel.type === '충' ? -7 : rel.type === '형' ? -4 : -2;
    weight += w;
    points.push(
      rel.type === '육합'
        ? `올해 지지 ${pillar.branch}${josa(pillar.branch, '이/가')} 내 일지 ${dayBranch}${josa(dayBranch, '과/와')} 잘 맞아서, 사람과 일이 부드럽게 이어져요.`
        : rel.type === '충'
          ? `올해 지지 ${pillar.branch}${josa(pillar.branch, '이/가')} 내 일지 ${dayBranch}${josa(dayBranch, '과/와')} 부딪혀요. 계획이 자주 바뀔 수 있어요.`
          : rel.type === '형'
            ? `올해 지지 ${pillar.branch}${josa(pillar.branch, '이/가')} 내 일지 ${dayBranch}${josa(dayBranch, '과/와')} 예민하게 엮여요. 말이 세지지 않게 조심하세요.`
            : `올해 지지 ${pillar.branch}${josa(pillar.branch, '이/가')} 내 일지 ${dayBranch}${josa(dayBranch, '과/와')} 살짝 어긋나요. 약속을 한 번 더 확인하세요.`,
    );
  } else {
    points.push(`올해 지지 ${pillar.branch}${josa(pillar.branch, '은/는')} 내 일지 ${dayBranch}${josa(dayBranch, '과/와')} 크게 부딪히지 않아요. 담담하게 가는 해예요.`);
  }

  const score = clamp(50 + weight);
  return {
    year,
    pillar,
    tenGod,
    score,
    headline: `${year}년은 ${TEN_GOD_READING[tenGod]?.label ?? '새로운 흐름'}의 해예요`,
    theme: yearTheme(tenGod),
    points,
    evidence: [
      `세운: ${year}년 ${pillar.korean}(${pillar.hanja}) — 7월 1일 정오 기준 연주`,
      `내 일간 ${chart.dayMaster}(${dmElement}) × 세운 천간 ${stem}(${yearElement}) → ${tenGod}`,
      `일지 ${dayBranch} × 세운 지지 ${pillar.branch} → ${rel ? rel.label : '합·충 없음'}`,
      `점수: 기본 50 + 가중치 ${weight >= 0 ? '+' : ''}${weight} → ${score}점 (0~100)`,
    ],
  };
}

/* ------------------------------------------------------------------ */
/* 4. 궁합 점수                                                        */
/* ------------------------------------------------------------------ */

/**
 * 궁합 구간 이름 (v3.1.1) — 판정이 아니라 안내가 되도록 관계 언어로 씁니다.
 * '추천/보류/비추천'은 공유 카드에 실려 나가면 관계를 단정하는 말이 됩니다.
 */
export type CompatTier = '잘 맞춰 가는 편' | '노력이 필요한 편' | '결이 다른 편';

/** 구간 경계 — 실측 분포(중앙값 68점)에서 중앙값이 '잘 맞춰 가는 편'에 오도록 잡았습니다. */
export const COMPAT_TIER_WELL = 66;
export const COMPAT_TIER_MID = 52;

export interface CompatPoint {
  label: string;
  detail: string;
}

export interface CompatibilityResult {
  score: number;
  tier: CompatTier;
  chemistry: CompatPoint[];
  tension: CompatPoint[];
  summary: string;
  evidence: string[];
}

/**
 * 구간 설명 — 구간은 **점수**로 정해지므로, 설명도 점수 기준으로 씁니다. (v3.1.2)
 * '속도와 표현 방식이 달라서'처럼 두 사람의 성질을 단정하던 문장은, 같은 오행 쌍에서
 * 화면의 다른 문장('생각의 속도가 비슷해요')과 어긋났습니다.
 */
export const COMPAT_TIER_GUIDE: Record<CompatTier, string> = {
  '잘 맞춰 가는 편': '서로를 도와주는 자리가 부딪히는 자리보다 많이 잡힌 구간(66~100점)이에요. 그 자리를 알아 두면 편하게 맞춰 갈 수 있어요.',
  '노력이 필요한 편': '도와주는 자리와 걸리는 자리가 함께 잡힌 구간(52~65점)이에요. 어느 자리가 걸리는지는 아래 목록에서 확인하고, 그 자리만 미리 맞춰 가면 좋아요.',
  '결이 다른 편': '지금 명식에서는 부딪히는 자리가 더 크게 잡힌 구간(51점 이하)이에요. 관계의 시작이나 지속을 단정하지 않고, 설명이 필요한 자리만 짚어 드려요.',
};

/** 점수 → 구간. 화면의 구간 배지와 점수가 언제나 같은 규칙을 쓰도록 한 곳에 둡니다. */
export function compatTierOf(score: number): CompatTier {
  return score >= COMPAT_TIER_WELL ? '잘 맞춰 가는 편' : score >= COMPAT_TIER_MID ? '노력이 필요한 편' : '결이 다른 편';
}

/** 부딪히는 자리가 잡히지 않았을 때의 한 줄 — 이때만 이 문장이 나옵니다. */
export const COMPAT_CARE_NONE =
  '부딪히는 자리가 거의 없어요. 대신 편할 때일수록 고마움을 말로 표현해 두세요. 그게 관계의 안전장치예요.';

/** 부딪히는 종류 → 화면에 쓸 말. 목록(tension)과 요약이 같은 표를 씁니다. */
const TENSION_CARE: Array<{ match: RegExp; text: string }> = [
  { match: /충/, text: '계획을 세울 때 여유 시간을 꼭 넣어 두세요. 촉박하면 두 사람 다 예민해져요.' },
  { match: /형|파/, text: '약속은 그 자리에서 정하고, 문자로 한 번 더 남기세요.' },
  { match: /해/, text: '연락이 뜸해지면 “요즘 어때?”를 먼저 물어보세요. 추측이 오해를 키워요.' },
  { match: /상극/, text: '한쪽이 결정을 서두르면 다른 쪽은 밀린다고 느껴요. “네 생각은 어때?”를 먼저 물어보세요.' },
  { match: /과다/, text: '두 사람이 같은 기운으로 밀어붙이면 답답해질 수 있어요. 한 번씩 다른 방식으로 풀어 보세요.' },
];

/**
 * 부딪히는 지점 목록 — 궁합 계산이 낸 tension 배열 **하나**에서만 만듭니다.
 * 화면 목록과 한 줄 정리가 이 함수를 같이 보므로 서로 다른 말을 할 수 없습니다. (v3.1.2)
 */
export function compatCare(tension: CompatPoint[]): string[] {
  const out: string[] = [];
  for (const t of tension) {
    const row = TENSION_CARE.find((r) => r.match.test(t.label));
    if (row && !out.includes(row.text)) out.push(row.text);
  }
  if (out.length === 0) out.push(COMPAT_CARE_NONE);
  return out;
}

/** 두 명식의 궁합 — 오행 보완·천간합·지지 합충·삼합을 점수로 모읍니다. */
export function compatibility(
  a: ChartResult,
  b: ChartResult,
  nameA = a.input.name || 'A',
  nameB = b.input.name || 'B',
): CompatibilityResult {
  const chemistry: CompatPoint[] = [];
  const tension: CompatPoint[] = [];
  let total = 0;
  const aEl = a.dayMasterElement;
  const bEl = b.dayMasterElement;
  const aDay = a.pillars.find((p) => p.key === 'day') ?? a.pillars[2];
  const bDay = b.pillars.find((p) => p.key === 'day') ?? b.pillars[2];

  // 1) 천간: 합·생·극
  const combine = STEM_COMBINE.find(
    (c) => c.pair.includes(a.dayMaster) && c.pair.includes(b.dayMaster) && a.dayMaster !== b.dayMaster,
  );
  if (combine) {
    total += 10;
    chemistry.push({
      label: `천간합 ${a.dayMaster}${b.dayMaster} → ${combine.to}`,
      detail: `두 사람의 일간이 합을 이뤄 ${combine.to} 기운으로 모입니다. 말이 잘 통하고 함께 있을 때 편안합니다.`,
    });
  } else if (aEl === bEl) {
    total += 5;
    chemistry.push({
      label: `같은 ${aEl} 기운`,
      detail: `일간이 같은 ${aEl} 결이라 생각의 속도와 표현 방식이 닮아 있습니다.`,
    });
  } else if (ELEMENT_GENERATES[aEl] === bEl) {
    total += 7;
    chemistry.push({
      label: `${aEl} → ${bEl} 상생`,
      detail: `${nameA}의 ${aEl} 기운이 ${nameB}의 ${bEl}${josa(bEl, '을/를')} 생합니다. 한쪽이 자연스럽게 힘을 보태는 사이입니다.`,
    });
  } else if (ELEMENT_GENERATES[bEl] === aEl) {
    total += 6;
    chemistry.push({
      label: `${bEl} → ${aEl} 상생`,
      detail: `${nameB}의 ${bEl} 기운이 ${nameA}의 ${aEl}${josa(aEl, '을/를')} 생합니다. 기대어 쉬기 좋은 흐름입니다.`,
    });
  } else if (ELEMENT_CONTROLS[aEl] === bEl) {
    total -= 3;
    tension.push({
      label: `${aEl} → ${bEl} 상극`,
      detail: `${nameA}의 ${aEl} 기운이 ${nameB}의 ${bEl}${josa(bEl, '을/를')} 극합니다. 주도권을 두고 부딪힐 수 있습니다.`,
    });
  } else if (ELEMENT_CONTROLS[bEl] === aEl) {
    total -= 3;
    tension.push({
      label: `${bEl} → ${aEl} 상극`,
      detail: `${nameB}의 ${bEl} 기운이 ${nameA}의 ${aEl}${josa(aEl, '을/를')} 극합니다. 서로의 방식을 존중하는 연습이 필요합니다.`,
    });
  }

  // 2) 십성: 상대 일간이 내게 어떤 십성인가
  const godAB = getTenGod(a.dayMaster, b.dayMaster);
  const godBA = getTenGod(b.dayMaster, a.dayMaster);
  for (const [god, who] of [
    [godAB, `${nameB}${josa(nameB, '은/는')} ${nameA}에게`],
    [godBA, `${nameA}${josa(nameA, '은/는')} ${nameB}에게`],
  ] as Array<[string, string]>) {
    if (god === '정재' || god === '정관' || god === '정인') {
      total += 3;
      chemistry.push({
        label: `${who} ${god}`,
        detail: `${god}의 자리 — 책임과 신뢰로 이어지기 좋은 관계입니다.`,
      });
    }
  }

  // 3) 일지 관계
  let branchRel: ReturnType<typeof branchRelation> = null;
  if (aDay.branch === bDay.branch) {
    total += 2;
    chemistry.push({
      label: `같은 일지 ${aDay.branch}`,
      detail: '생활 리듬이 닮아 있어 함께 사는 그림을 그리기 편한 자리입니다.',
    });
  } else {
    branchRel = branchRelation(aDay.branch, bDay.branch);
    if (branchRel) {
      if (branchRel.type === '육합') {
        total += 12;
        chemistry.push({
          label: `일지 ${aDay.branch}·${bDay.branch} 육합`,
          detail: '배우자궁이 합을 이룹니다. 생활 리듬과 정서가 잘 맞는 자리입니다.',
        });
      } else if (branchRel.type === '충') {
        total -= 14;
        tension.push({
          label: `일지 ${aDay.branch}·${bDay.branch} 충`,
          detail: '생활 방식과 속도가 부딪히기 쉬운 자리입니다. 일정과 역할을 미리 나누면 줄어듭니다.',
        });
      } else if (branchRel.type === '형') {
        total -= 8;
        tension.push({
          label: `일지 ${aDay.branch}·${bDay.branch} 형`,
          detail: '예민함이 올라오기 쉬운 자리입니다. 서운함은 그날 안에 말로 풀어 주세요.',
        });
      } else if (branchRel.type === '파') {
        total -= 6;
        tension.push({
          label: `일지 ${aDay.branch}·${bDay.branch} 파`,
          detail: '작은 약속이 어긋나기 쉬운 자리입니다. 시간과 계획을 확인하는 습관이 도움이 됩니다.',
        });
      } else {
        total -= 4;
        tension.push({
          label: `일지 ${aDay.branch}·${bDay.branch} 해`,
          detail: '오해가 쌓이기 쉬운 자리입니다. 짧게라도 자주 확인하는 편이 좋습니다.',
        });
      }
    }
  }

  // 4) 삼합(두 명식이 함께 이룰 때)
  const aSet = new Set(a.pillars.map((p) => p.branch));
  const bSet = new Set(b.pillars.map((p) => p.branch));
  for (const g of SAMHAP_GROUPS) {
    const both = g.branches.every((br) => aSet.has(br) || bSet.has(br));
    const aAll = g.branches.every((br) => aSet.has(br));
    const bAll = g.branches.every((br) => bSet.has(br));
    if (both && !aAll && !bAll) {
      total += 5;
      chemistry.push({
        label: `${g.name} 구성`,
        detail: `두 명식의 지지를 모으면 ${g.name}이 이뤄집니다. ${g.to} 기운이 함께 살아납니다.`,
      });
    }
  }

  // 5) 오행 보완
  for (const [from, to, fromName, toName] of [
    [a, b, nameA, nameB],
    [b, a, nameB, nameA],
  ] as Array<[ChartResult, ChartResult, string, string]>) {
    const lacking = (Object.entries(from.elementCounts) as Array<[Element, number]>)
      .filter(([, c]) => c <= 1)
      .map(([el]) => el);
    const filled = lacking.filter((el) => to.elementCounts[el] >= 2).slice(0, 2);
    for (const el of filled) {
      total += 4;
      chemistry.push({
        label: `${fromName}의 빈 ${el}${josa(el, '을/를')} ${toName}${josa(toName, '이/가')} 채움`,
        detail: `${toName}에게 ${el}${josa(el, '이/가')} ${to.elementCounts[el]}개 있어, ${fromName}의 부족한 기운을 채워 줍니다.`,
      });
    }
  }

  // 6) 같은 오행 과다가 겹치면 답답해질 수 있음
  for (const el of Object.keys(a.elementCounts) as Element[]) {
    if (a.elementCounts[el] >= 3 && b.elementCounts[el] >= 3) {
      total -= 3;
      tension.push({
        label: `${el} 과다 겹침`,
        detail: `두 사람 모두 ${el}${josa(el, '이/가')} 많습니다. 같은 방식으로 밀어붙이면 답답해질 수 있습니다.`,
      });
    }
  }

  const score = clamp(55 + total, 5, 99);
  const tier: CompatTier = compatTierOf(score);

  // 요약과 화면의 '부딪히는 지점' 목록이 **같은 배열**을 봅니다 — 같은 화면이 반대말을 하지 않게. (v3.1.2)
  // 두 관점이 어긋나지 않는 것은 compatCare가 tension 배열만으로 목록을 만드는 것으로 보장합니다(테스트로 고정).
  const hasTension = tension.length > 0;
  const pairName = `${nameA}${josa(nameA, '과/와')} ${nameB}${josa(nameB, '은/는')}`;
  // 요약은 '부딪히는 지점' 목록과 같은 사실에서 만듭니다 — 한 화면이 서로 다른 말을 하지 않게.
  const body =
    tier === '잘 맞춰 가는 편'
      ? hasTension
        ? '좋은 자리가 많은 편이에요. 아래에 적은 한두 자리만 미리 알면 훨씬 편해져요.'
        : '서로의 빈자리를 채워 주는 쪽이라, 부딪히는 자리가 거의 없어요.'
      : tier === '노력이 필요한 편'
        ? hasTension
          ? '좋은 점과 부딪히는 점이 함께 있어요. 대화로 속도를 맞춰 가면 좋아요.'
          : '크게 부딪히는 자리는 적어요. 편안함에 기대지 말고 고마움을 말로 표현해 보세요.'
        : hasTension
          ? '부딪히는 자리가 여럿 있어요. 서로의 속도를 존중하는 시간이 필요해요.'
          : '오행의 결이 달라 설명이 필요한 사이예요. 다름을 규칙으로 풀면 오래 갈 수 있어요.';
  const summary = `${pairName} ${score}점 — ${body}`;

  return {
    score,
    tier,
    chemistry,
    tension,
    summary,
    evidence: [
      `일간 ${a.dayMaster}(${aEl}) × ${b.dayMaster}(${bEl}) — ${combine ? `천간합 → ${combine.to}` : '합 없음'}`,
      `일지 ${aDay.branch} × ${bDay.branch} — ${branchRel ? branchRel.label : '합·충 없음'}`,
      `십성: ${nameB}${josa(nameB, '은/는')} ${nameA}에게 ${godAB}, ${nameA}${josa(nameA, '은/는')} ${nameB}에게 ${godBA}`,
      `점수 산식: 기본 55 + 가중치 합 ${total >= 0 ? '+' : ''}${total} → ${score}점 (5~99)`,
    ],
  };
}

/* ------------------------------------------------------------------ */
/* 5. 풀이 상단 한 줄 결론                                             */
/* ------------------------------------------------------------------ */

const GROUP_NOTE: Record<string, string> = {
  비겁: '나·동료의 힘',
  식상: '표현·창작의 힘',
  재성: '현실·재물의 힘',
  관성: '책임·질서의 힘',
  인성: '배움·보호의 힘',
};

export function oneLineConclusion(chart: ChartResult): string {
  const dm = DAY_MASTER[chart.dayMaster];
  const dominant = (Object.entries(chart.groupCounts) as Array<[string, number]>).sort((x, y) => y[1] - x[1])[0][0];
  const plain = PLAIN_GROUP[dominant] ?? dominant;
  return `${dm.title}의 결 — ${plain}${josa(plain, '이/가')} 가장 크게 자리한 사람이에요.`;
}

/* ------------------------------------------------------------------ */
/* 6. 지금이 달릴 때인지 다질 때인지 (대운 한 줄 결론)                  */
/* ------------------------------------------------------------------ */

export interface RunSeason {
  label: '달릴 때' | '다질 때';
  headline: string;
  body: string;
  evidence: string[];
}

const RUN_TEN_GODS = ['식신', '상관', '편재', '정재', '정관'];

export function runSeason(chart: ChartResult, now = new Date()): RunSeason | null {
  const tl = luckTimeline(chart, now);
  if (!tl || !tl.current) return null;
  const cur = tl.current;
  const isRun = RUN_TEN_GODS.includes(cur.tenGod);
  const pct = Math.round(tl.progress * 100);
  const label: RunSeason['label'] = isRun ? '달릴 때' : '다질 때';
  const headline = isRun ? '지금은 달려도 되는 때예요' : '지금은 안을 다지는 때예요';
  const main = isRun
    ? '새로 벌이기보다 벌여 둔 걸 세상에 꺼내 놓을 때예요. 미뤄 둔 신청·연락·제안을 지금 꺼내면 잘 붙어요.'
    : '겉으로 벌이기보다 안을 단단하게 만드는 때예요. 배우고 정리하고, 사람을 곁에 두면 다음 구간이 편해져요.';
  const edge =
    tl.progress >= 0.8
      ? ' 이 구간이 거의 끝나 가요. 다음 10년에 뭘 가져갈지 지금 정해 두면 좋아요.'
      : tl.progress < 0.15
        ? ' 이 구간에 막 들어섰어요. 몸을 풀듯 천천히 시작하세요.'
        : '';
  return {
    label,
    headline,
    body: `${cur.age}–${cur.age + 10}세, ‘${cur.theme}’ 구간이에요. 이 중 ${pct}%쯤 지났어요. ${main}${edge}`,
    evidence: [
      `현재 대운: ${cur.korean}(${cur.tenGod}) · ${cur.age}–${cur.age + 10}세 · ${pct}% 진행`,
      `대운 천간의 십성이 ${isRun ? '식신·상관·편재·정재·정관' : '비견·겁재·편인·정인·편관'} 계열이라 ${label}으로 판단했습니다.`,
    ],
  };
}
