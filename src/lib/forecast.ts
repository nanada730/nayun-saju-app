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
import { DAY_MASTER, GROUP_READING, LUCK_THEME, TEN_GOD_READING } from './readings';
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
  range: string;
  branch: Branch;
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

const HOUR_SLOTS: Array<{ key: string; label: string; range: string; branch: Branch; base: number }> = [
  { key: 'dawn', label: '새벽', range: '00–06', branch: '축', base: -3 },
  { key: 'morning', label: '아침', range: '06–10', branch: '묘', base: 3 },
  { key: 'forenoon', label: '오전', range: '10–12', branch: '사', base: 5 },
  { key: 'afternoon', label: '오후', range: '12–17', branch: '미', base: 2 },
  { key: 'evening', label: '저녁', range: '17–21', branch: '유', base: 0 },
  { key: 'night', label: '밤', range: '21–24', branch: '해', base: -4 },
];

const HOUR_REL_WEIGHT: Record<string, number> = { 육합: 7, 충: -9, 형: -5, 파: -4, 해: -3 };

/** 오늘 하루를 6구간으로 나눠 각 시간대 점수를 만든다 (일진 지지와의 합·충 + 내 일간과의 생극). */
export function hourlyFlow(chart: ChartResult, fortune: DailyFortune): HourlyFlow {
  const dmElement = chart.dayMasterElement;
  const dayBranch = chart.pillars.find((p) => p.key === 'day')?.branch ?? chart.pillars[2].branch;

  const slots: HourSlot[] = HOUR_SLOTS.map((slot) => {
    let adj = slot.base;
    const relToday = branchRelation(slot.branch, fortune.dayPillar.branch);
    const relSelf = branchRelation(slot.branch, dayBranch);
    if (relToday) adj += HOUR_REL_WEIGHT[relToday.type] ?? 0;

    const el = BRANCH_ELEMENT[slot.branch];
    if (ELEMENT_GENERATES[el] === dmElement) adj += 3;
    else if (el === dmElement) adj += 2;
    else if (ELEMENT_GENERATES[dmElement] === el) adj -= 1;
    else adj -= 3;

    if (relSelf?.type === '육합') adj += 2;
    if (relSelf?.type === '충') adj -= 2;

    const tone: HourSlot['tone'] = adj >= 5 ? 'up' : adj <= -5 ? 'down' : 'calm';
    let note: string;
    if (relToday?.type === '육합') note = '일진과 합 — 사람과 일이 부드럽게 이어지는 시간';
    else if (relToday?.type === '충') note = '일진과 충 — 일정 변경과 말다툼을 조심할 시간';
    else if (relToday?.type === '형') note = '일진과 형 — 예민해지기 쉬우니 서두르지 마세요';
    else if (relToday?.type === '파' || relToday?.type === '해') note = '일진과 어긋나는 자리 — 약속을 한 번 더 확인하세요';
    else if (ELEMENT_GENERATES[el] === dmElement) note = `내 ${dmElement} 기운을 채워 주는 시간`;
    else if (ELEMENT_GENERATES[dmElement] === el) note = '에너지가 밖으로 나가는 시간 — 무리하지 마세요';
    else note = '내 페이스로 정리하기 좋은 시간';

    return {
      ...slot,
      score: clamp(fortune.score + adj),
      note,
      tone,
    };
  });

  const sorted = [...slots].sort((a, b) => b.score - a.score);
  const best = sorted[0];
  const worst = sorted[sorted.length - 1];
  const summary =
    best.score - worst.score >= 12
      ? `${best.label}(${best.range}시)이 가장 좋고, ${worst.label}(${worst.range}시)은 힘을 빼는 편이 좋습니다.`
      : '시간대에 따른 기복이 크지 않습니다. 하루 리듬을 고르게 가져가세요.';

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
    points.push(`세운 천간도 ${yearElement} — 내 기운과 같은 결이라 페이스가 이어집니다.`);
    weight += 3;
  } else if (ELEMENT_GENERATES[yearElement] === dmElement) {
    points.push(`세운의 ${yearElement} 기운이 내 ${dmElement}${josa(dmElement, '을/를')} 생해 줍니다.`);
    weight += 6;
  } else if (ELEMENT_GENERATES[dmElement] === yearElement) {
    points.push(`내 ${dmElement} 기운이 세운의 ${yearElement}${josa(yearElement, '을/를')} 생합니다 — 쓰는 만큼 채워야 합니다.`);
    weight += 1;
  } else if (ELEMENT_CONTROLS[yearElement] === dmElement) {
    points.push(`세운의 ${yearElement} 기운이 내 ${dmElement}${josa(dmElement, '을/를')} 극합니다 — 압박이 오는 해입니다.`);
    weight -= 4;
  } else {
    points.push(`내 ${dmElement} 기운이 세운의 ${yearElement}${josa(yearElement, '을/를')} 극합니다 — 성과를 챙기되 힘이 듭니다.`);
    weight += 2;
  }

  const dayBranch = chart.pillars.find((p) => p.key === 'day')?.branch ?? chart.pillars[2].branch;
  const rel = branchRelation(pillar.branch, dayBranch);
  if (rel) {
    const w = rel.type === '육합' ? 6 : rel.type === '충' ? -7 : rel.type === '형' ? -4 : -2;
    weight += w;
    points.push(`세운 지지 ${pillar.branch}${josa(pillar.branch, '은/는')} 내 일지 ${dayBranch}와 ${rel.type}을 이룹니다.`);
  } else {
    points.push(`세운 지지 ${pillar.branch}${josa(pillar.branch, '은/는')} 내 일지 ${dayBranch}와 두드러진 합·충이 없습니다.`);
  }

  const score = clamp(50 + weight);
  return {
    year,
    pillar,
    tenGod,
    score,
    headline: `${year}년 ${pillar.korean}년 — ${tenGod}의 해`,
    theme: TEN_GOD_READING[tenGod]?.title ?? `${tenGod}의 기운`,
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

export type CompatTier = '추천' | '보류' | '비추천';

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

export const COMPAT_TIER_GUIDE: Record<CompatTier, string> = {
  추천: '오행과 지지가 서로를 도와, 편안하게 맞춰 갈 수 있는 조합입니다.',
  보류: '좋은 점과 부딪히는 점이 함께 있어, 대화로 속도를 맞춰 가는 과정이 필요합니다.',
  비추천: '기운이 부딪히는 자리가 있어, 서로의 속도를 존중하는 시간이 필요합니다. 관계의 시작이나 지속을 단정하지 않습니다.',
};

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
    [godAB, `${nameB}는 ${nameA}에게`],
    [godBA, `${nameA}는 ${nameB}에게`],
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
        label: `${fromName}의 빈 ${el}를 ${toName}가 채움`,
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
  const tier: CompatTier = score >= 78 ? '추천' : score >= 58 ? '보류' : '비추천';

  const strongest = chemistry[0]?.label ?? null;
  const summary =
    tier === '추천'
      ? `${nameA}와 ${nameB}는 ${score}점 — ${strongest ? `‘${strongest}’이 있어` : ''} 서로의 빈자리를 채워 주는 조합입니다.`
      : tier === '보류'
        ? `${nameA}와 ${nameB}는 ${score}점 — 좋은 점과 부딪히는 점이 함께 있어, 대화로 속도를 맞춰 가면 좋습니다.`
        : `${nameA}와 ${nameB}는 ${score}점 — 기운이 부딪히는 자리가 있어, 서로의 속도를 존중하는 시간이 필요합니다.`;

  return {
    score,
    tier,
    chemistry,
    tension,
    summary,
    evidence: [
      `일간 ${a.dayMaster}(${aEl}) × ${b.dayMaster}(${bEl}) — ${combine ? `천간합 → ${combine.to}` : '합 없음'}`,
      `일지 ${aDay.branch} × ${bDay.branch} — ${branchRel ? branchRel.label : '합·충 없음'}`,
      `십성: ${nameB}는 ${nameA}에게 ${godAB}, ${nameA}는 ${nameB}에게 ${godBA}`,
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
  const work = GROUP_READING[dominant]?.title ?? dominant;
  return `${dm.title}의 결 — ${dominant}(${GROUP_NOTE[dominant] ?? work})이 가장 크게 자리한 명식입니다.`;
}
