import {
  calculateFourPillars,
  getTenGod,
  lunarToSolar,
  solarToLunar,
  type DayBoundary,
  type FourPillarsDetail,
} from 'manseryeok';
import {
  BRANCH_ELEMENT,
  BRANCHES_HANJA,
  ELEMENTS,
  ELEMENT_META,
  JIJANGGAN,
  SAMHAP_GROUPS,
  STEMS_HANJA,
  STEM_COMBINE,
  STEM_ELEMENT,
  branchRelation,
  salOfBranch,
  twelveStage,
  type Branch,
  type Element,
  type Stem,
  type TwelveStage,
} from './data';
import { withJosa, josa } from './text';
import {
  DAY_BRANCH_READING,
  DAY_MASTER,
  ELEMENT_BALANCE,
  GROUP_READING,
  PLAIN_TEN_GOD,
  PLAIN_SAL,
  TEN_GOD_READING,
} from './readings';

/** 십성 이름을 화면용 일상 말로 바꿉니다. 용어 자체는 근거(evidence)에만 남깁니다. */
const plainTenGod = (term: string) => PLAIN_TEN_GOD[term] ?? term;
const plainSal = (term: string) => PLAIN_SAL[term] ?? term;

export type Gender = 'female' | 'male';
export type CalendarType = 'solar' | 'lunar';

export interface Place {
  id: string;
  name: string;
  lon: number;
  note?: string;
}

export const PLACES: Place[] = [
  { id: 'seoul', name: '서울', lon: 126.978 },
  { id: 'gyeonggi', name: '경기 (수원)', lon: 127.019 },
  { id: 'incheon', name: '인천', lon: 126.705 },
  { id: 'busan', name: '부산', lon: 129.075 },
  { id: 'daegu', name: '대구', lon: 128.601 },
  { id: 'gwangju', name: '광주', lon: 126.852 },
  { id: 'daejeon', name: '대전', lon: 127.385 },
  { id: 'ulsan', name: '울산', lon: 129.311 },
  { id: 'sejong', name: '세종', lon: 127.29 },
  { id: 'gangwon', name: '강원 (춘천)', lon: 127.735 },
  { id: 'chungbuk', name: '충북 (청주)', lon: 127.489 },
  { id: 'chungnam', name: '충남 (홍성)', lon: 126.662 },
  { id: 'jeonbuk', name: '전북 (전주)', lon: 127.148 },
  { id: 'jeonnam', name: '전남 (무안)', lon: 126.482 },
  { id: 'gyeongbuk', name: '경북 (안동)', lon: 128.729 },
  { id: 'gyeongnam', name: '경남 (창원)', lon: 128.681 },
  { id: 'jeju', name: '제주', lon: 126.531 },
  { id: 'unknown', name: '출생지 모름 (서울 기준)', lon: 126.978, note: '서울 경도로 계산' },
];

export const DAY_BOUNDARY_LABEL: Record<DayBoundary, string> = {
  midnight: '자정 경계 (일주·시주 모두 당일)',
  jasi: '야자시 — 23시에 날짜 넘김',
  splitJasi: '야자시 — 일주는 당일, 시주 천간만 다음날',
};

export interface BirthInput {
  name: string;
  gender: Gender;
  calendar: CalendarType;
  isLeapMonth: boolean;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  /** 태어난 시각 모름 → 삼주(연·월·일) 모드 */
  unknownTime: boolean;
  placeId: string;
  /** 진태양시 보정 사용 여부 */
  trueSolarTime: boolean;
  dayBoundary: DayBoundary;
}

export interface PillarView {
  key: 'year' | 'month' | 'day' | 'hour';
  label: string;
  stem: Stem;
  branch: Branch;
  stemHanja: string;
  branchHanja: string;
  stemElement: Element;
  branchElement: Element;
  /** 천간 십성 (일간은 '일간') */
  stemTenGod: string;
  branchTenGod: string;
  hidden: Array<{ stem: Stem; role: string; tenGod: string; element: Element }>;
  stage: TwelveStage;
  sals: string[];
  animal: string;
}

export interface ChartResult {
  input: BirthInput;
  solar: { year: number; month: number; day: number };
  lunar: { year: number; month: number; day: number; isLeapMonth: boolean };
  pillars: PillarView[];
  /** 삼주 모드에서는 null */
  hourPillar: PillarView | null;
  dayMaster: Stem;
  dayMasterElement: Element;
  elementCounts: Record<Element, number>;
  totalChars: number;
  tenGodCounts: Record<string, number>;
  groupCounts: Record<string, number>;
  voidBranches: Branch[];
  luck: {
    forward: boolean;
    startAge: number;
    startYears: number;
    startMonths: number;
    startDays: number;
    pillars: Array<{ age: number; korean: string; stem: Stem; branch: Branch }>;
  } | null;
  badges: string[];
  warnings: string[];
  /** 적용된 규칙 요약 (투명성 섹션) */
  ruleNotes: string[];
}

const PILLAR_LABEL: Record<string, string> = { year: '연주', month: '월주', day: '일주', hour: '시주' };
const ANIMAL: Record<Branch, string> = {
  자: '쥐', 축: '소', 인: '호랑이', 묘: '토끼', 진: '용', 사: '뱀',
  오: '말', 미: '양', 신: '원숭이', 유: '닭', 술: '개', 해: '돼지',
};

function pad(n: number) {
  return String(n).padStart(2, '0');
}

export function todayInSeoul(now = new Date()): { year: number; month: number; day: number; label: string } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(now);
  const [y, m, d] = parts.split('-').map(Number);
  const weekday = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', weekday: 'long' }).format(now);
  return { year: y, month: m, day: d, label: `${y}년 ${m}월 ${d}일 ${weekday}` };
}

export function formatBirth(input: BirthInput): string {
  const cal = input.calendar === 'solar' ? '양력' : `음력${input.isLeapMonth ? '(윤달)' : ''}`;
  const time = input.unknownTime ? '시각 모름' : `${pad(input.hour)}:${pad(input.minute)}`;
  return `${cal} ${input.year}.${pad(input.month)}.${pad(input.day)} ${time}`;
}

function placeOf(id: string): Place {
  return PLACES.find((p) => p.id === id) ?? PLACES[0];
}

function buildPillar(
  key: PillarView['key'],
  pillar: { heavenlyStem: string; earthlyBranch: string },
  dayStem: Stem,
  refBranches: Branch[],
  voidBranches: Branch[],
): PillarView {
  const stem = pillar.heavenlyStem as Stem;
  const branch = pillar.earthlyBranch as Branch;
  const sals = salOfBranch(branch, refBranches, dayStem);
  if (voidBranches.includes(branch)) sals.push('공망');
  return {
    key,
    label: PILLAR_LABEL[key],
    stem,
    branch,
    stemHanja: STEMS_HANJA[stem],
    branchHanja: BRANCHES_HANJA[branch],
    stemElement: STEM_ELEMENT[stem],
    branchElement: BRANCH_ELEMENT[branch],
    stemTenGod: key === 'day' ? '일간' : getTenGod(dayStem, stem),
    branchTenGod: '',
    hidden: JIJANGGAN[branch].map((h) => ({
      stem: h.stem,
      role: h.role,
      tenGod: getTenGod(dayStem, h.stem),
      element: STEM_ELEMENT[h.stem],
    })),
    stage: twelveStage(dayStem, branch),
    sals,
    animal: ANIMAL[branch],
  };
}

/** 사주 계산 */
export function computeChart(input: BirthInput): ChartResult {
  const place = placeOf(input.placeId);
  const solarInput = { year: input.year, month: input.month, day: input.day };
  let solar = solarInput;
  let lunar: ChartResult['lunar'];

  if (input.calendar === 'lunar') {
    solar = lunarToSolar(input.year, input.month, input.day, input.isLeapMonth);
    lunar = { year: input.year, month: input.month, day: input.day, isLeapMonth: input.isLeapMonth };
  } else {
    lunar = solarToLunar(input.year, input.month, input.day);
  }

  // 삼주 모드: 시각을 모르므로 정오(12:00)로 계산한 뒤 시주를 버립니다.
  // 연·월 경계는 '정오 기준' 판정이 관행입니다.
  const calcHour = input.unknownTime ? 12 : input.hour;
  const calcMinute = input.unknownTime ? 0 : input.minute;

  const birthInfo = {
    year: solar.year,
    month: solar.month,
    day: solar.day,
    hour: calcHour,
    minute: calcMinute,
    isLunar: false,
    trueSolarTime: input.trueSolarTime
      ? { longitude: place.lon, applyEquationOfTime: true, applyHistoricalDst: true }
      : undefined,
    dayBoundary: input.dayBoundary,
    gender: input.gender,
  };

  const detail: FourPillarsDetail = calculateFourPillars(birthInfo);

  const dayStem = detail.day.heavenlyStem as Stem;
  const voidBranches = detail.voidBranches as Branch[];

  // 신살 기준 지지: 년지 → 일지 순 (없으면 생략)
  const refBranches: Branch[] = [detail.year.earthlyBranch as Branch, detail.day.earthlyBranch as Branch];

  const pillars: PillarView[] = [
    buildPillar('year', detail.year, dayStem, refBranches, voidBranches),
    buildPillar('month', detail.month, dayStem, refBranches, voidBranches),
    buildPillar('day', detail.day, dayStem, refBranches, voidBranches),
  ];
  const hourPillar = input.unknownTime ? null : buildPillar('hour', detail.hour, dayStem, refBranches, voidBranches);
  if (hourPillar) pillars.push(hourPillar);
  // 지지 십성(본기 기준) 채우기
  for (const p of pillars) {
    const main = p.hidden[p.hidden.length - 1];
    p.branchTenGod = main ? main.tenGod : '';
  }

  // 오행 분포: 천간·지지 8글자(삼주면 6글자) 기준
  const elementCounts: Record<Element, number> = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
  for (const p of pillars) {
    elementCounts[p.stemElement] += 1;
    elementCounts[p.branchElement] += 1;
  }
  const totalChars = pillars.length * 2;

  // 십성 분포 (천간 + 지지 본기)
  const tenGodCounts: Record<string, number> = {};
  for (const p of pillars) {
    if (p.key !== 'day') tenGodCounts[p.stemTenGod] = (tenGodCounts[p.stemTenGod] ?? 0) + 1;
    tenGodCounts[p.branchTenGod] = (tenGodCounts[p.branchTenGod] ?? 0) + 1;
  }
  const groupCounts: Record<string, number> = { 비겁: 0, 식상: 0, 재성: 0, 관성: 0, 인성: 0 };
  const GROUP_OF: Record<string, string> = {
    비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상', 편재: '재성', 정재: '재성',
    편관: '관성', 정관: '관성', 편인: '인성', 정인: '인성', 일간: '비겁',
  };
  for (const [god, count] of Object.entries(tenGodCounts)) {
    groupCounts[GROUP_OF[god] ?? '비겁'] += count;
  }

  // 대운
  let luck: ChartResult['luck'] = null;
  if (detail.luckPillars) {
    const lp = detail.luckPillars;
    luck = {
      forward: lp.forward,
      startAge: lp.startAge,
      startYears: lp.startYears,
      startMonths: lp.startMonths,
      startDays: lp.startDays,
      pillars: lp.pillars.map((p) => ({
        age: p.age,
        korean: p.korean,
        stem: p.pillar.heavenlyStem as Stem,
        branch: p.pillar.earthlyBranch as Branch,
      })),
    };
  }

  // 배지
  const badges: string[] = [];
  badges.push(input.calendar === 'lunar' ? `음력${input.isLeapMonth ? ' 윤달' : ''}` : '양력');
  badges.push(input.unknownTime ? '삼주 모드 (시주 없음)' : `시주 포함 ${pad(input.hour)}:${pad(input.minute)}`);
  badges.push(input.trueSolarTime ? `진태양시 ON · ${place.name} ${place.lon.toFixed(3)}°` : '진태양시 OFF (표준시 그대로)');
  // 삼주 모드에서는 시주가 없어 일 경계(야자시) 관법이 쓰이지 않으므로 배지를 띄우지 않습니다.
  if (!input.unknownTime) badges.push(DAY_BOUNDARY_LABEL[input.dayBoundary]);
  if (input.trueSolarTime) badges.push('서머타임 자동 반영');

  // 경계 경고: ±3분 재계산으로 기둥이 바뀌는지 확인
  const warnings: string[] = [];
  if (!input.unknownTime) {
    const variants = [-3, 3].map((delta) => {
      const total = input.hour * 60 + input.minute + delta;
      const h = ((Math.floor(total / 60) % 24) + 24) % 24;
      const m = ((total % 60) + 60) % 60;
      const r = calculateFourPillars({ ...birthInfo, hour: h, minute: m });
      return { delta, year: r.yearString, month: r.monthString, day: r.dayString, hour: r.hourString };
    });
    const changed = variants.filter(
      (v) => v.year !== detail.yearString || v.month !== detail.monthString || v.day !== detail.dayString || v.hour !== detail.hourString,
    );
    if (changed.length > 0) {
      warnings.push('출생 시각이 절입·시진 경계와 3분 이내로 가깝습니다. 1~2분 차이로 기둥이 달라질 수 있으니, 출생 기록을 한 번 더 확인해 보세요.');
    }
  }
  const year = solar.year;
  if (year >= 1954 && year <= 1961) {
    warnings.push('1954~1961년 출생은 당시 표준자오선(동경 127.5°)이 지금과 달랐습니다. 진태양시 보정을 켜면 그 차이가 자동 반영됩니다.');
  }
  const DST_RANGES: Array<[string, string, number]> = [
    ['1987-05-10', '1987-10-11', 1987], ['1988-05-08', '1988-10-09', 1988],
  ];
  const solarStr = `${solar.year}-${pad(solar.month)}-${pad(solar.day)}`;
  if (DST_RANGES.some(([s, e]) => solarStr >= s && solarStr <= e)) {
    warnings.push('서머타임 기간(1987·1988년 5~10월) 출생입니다. 진태양시 보정을 켜면 1시간 차이가 자동 반영됩니다.');
  }
  if (input.unknownTime) {
    warnings.push('시각을 모르는 삼주 모드입니다. 연·월 경계는 정오 기준으로 판정했고, 시주에 따른 해석(말년·자녀 등)은 빠져 있습니다.');
  }

  const ruleNotes: string[] = [
    '4기둥 계산: manseryeok 2.0.0 (한국천문연구원 절입표 내장, 1800~2300년 분 단위)',
    `연주·월주: 절입 순간 기준 / 일주: ${input.unknownTime ? '정오 기준 날짜' : '자정(00:00) 기준 날짜'} / 시주: 12시진`,
    input.trueSolarTime
      ? `시주 시간: 진태양시 보정(경도 ${place.lon}°, 균시차, 과거 표준시·서머타임 반영)`
      : '시주 시간: 보정 없음(입력한 벽시계 시각 = 표준시)',
    `일 경계 관법: ${input.unknownTime ? '해당 없음(삼주)' : DAY_BOUNDARY_LABEL[input.dayBoundary]}`,
    '지장간·12운성·신살: 앱 자체 규칙표(포태법 양간 순행·음간 역행, 삼합 기준 신살)',
    '오행 분포: 천간 4 + 지지 4 = 8글자 기준(지장간 제외)',
  ];

  return {
    input,
    solar,
    lunar,
    pillars,
    hourPillar,
    dayMaster: dayStem,
    dayMasterElement: STEM_ELEMENT[dayStem],
    elementCounts,
    totalChars,
    tenGodCounts,
    groupCounts,
    voidBranches,
    luck,
    badges,
    warnings,
    ruleNotes,
  };
}

/** 오늘의 일진 (한국 시간 기준 날짜의 일주) */
export function getDayPillar(date = todayInSeoul()): { stem: Stem; branch: Branch; hanja: string; korean: string } {
  const r = calculateFourPillars({ year: date.year, month: date.month, day: date.day, hour: 12, minute: 0 });
  return {
    stem: r.day.heavenlyStem as Stem,
    branch: r.day.earthlyBranch as Branch,
    hanja: `${STEMS_HANJA[r.day.heavenlyStem as Stem]}${BRANCHES_HANJA[r.day.earthlyBranch as Branch]}`,
    korean: r.dayString,
  };
}

/** 명식 안의 지지 관계 목록 (합·충·형·파·해) */
export function internalRelations(pillars: PillarView[]): Array<{ a: string; b: string; type: string; label: string }> {
  const out: Array<{ a: string; b: string; type: string; label: string }> = [];
  for (let i = 0; i < pillars.length; i++) {
    for (let j = i + 1; j < pillars.length; j++) {
      const rel = branchRelation(pillars[i].branch, pillars[j].branch);
      if (rel) out.push({ a: pillars[i].label, b: pillars[j].label, type: rel.type, label: `${pillars[i].label} ${pillars[i].branch} · ${pillars[j].label} ${pillars[j].branch} ${rel.type}` });
    }
  }
  return out;
}

/** 명식 안의 천간합 */
export function internalStemCombines(pillars: PillarView[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < pillars.length; i++) {
    for (let j = i + 1; j < pillars.length; j++) {
      const c = STEM_COMBINE.find((x) => x.pair.includes(pillars[i].stem) && x.pair.includes(pillars[j].stem));
      if (c) out.push(`${pillars[i].label} ${pillars[i].stem} · ${pillars[j].label} ${pillars[j].stem} 합 → ${c.to}`);
    }
  }
  return out;
}

/** 오늘 일진과 명식의 관계 해석 */
export interface DailyRelation {
  label: string;
  detail: string;
  weight: number;
  kind: '천간' | '지지' | '삼합' | '신살' | '기본';
}

export interface DailyFortune {
  dateLabel: string;
  dayPillar: { stem: Stem; branch: Branch; hanja: string; korean: string };
  dayStemElement: Element;
  todayTenGod: string;
  score: number;
  band: { label: string; tone: string };
  headline: string;
  /** 점수 카드의 한 줄 결론 */
  conclusion: string;
  /** 점수 옆 근거 3단 배지: 일진 → 내 일간 → 십성·관계 */
  basis: [string, string, string];
  themes: string;
  relations: DailyRelation[];
  lucky: { element: Element; color: string; colors: string[]; direction: string; directionDetail: string; reason: string };
  /** 화면에 보이는 조언 문장 (최대 2개) */
  advice: string[];
  /** 조언의 태그 — 서로 상충하는 태그가 한 화면에 나오지 않도록 합니다. */
  adviceItems: AdviceItem[];
  evidence: string[];
}

export type AdviceTag =
  | 'people-up'
  | 'people-down'
  | 'out'
  | 'rest'
  | 'focus'
  | 'care'
  | 'money'
  | 'expression';

export interface AdviceItem {
  text: string;
  tags: AdviceTag[];
}

/** 같은 화면에 함께 나오면 말이 엇갈리는 태그 쌍 */
export const ADVICE_CONFLICTS: Array<[AdviceTag, AdviceTag]> = [
  ['people-up', 'people-down'],
  ['out', 'rest'],
];

export function adviceConflicts(a: AdviceTag[], b: AdviceTag[]): boolean {
  return ADVICE_CONFLICTS.some(
    ([x, y]) => (a.includes(x) && b.includes(y)) || (a.includes(y) && b.includes(x)),
  );
}

/** 십성별 오늘의 기본 조언에 붙는 태그 */
const ADVICE_TAG_OF_TEN_GOD: Record<string, AdviceTag[]> = {
  비견: ['focus'],
  겁재: ['money'],
  식신: ['rest'],
  상관: ['expression'],
  편재: ['money', 'care'],
  정재: ['focus'],
  편관: ['care'],
  정관: ['focus'],
  편인: ['people-down', 'rest'],
  정인: ['people-up'],
};

const ADVICE_LIMIT = 2;

interface AdviceCandidate extends AdviceItem {
  priority: number;
  source: string;
}

/**
 * 오늘의 조언 — 규칙별 문장을 그대로 이어 붙이던 곳을 대체합니다.
 * 우선순위(가장 강한 관계 → 신살 → 십성)대로 고르고, 상충 태그가 겹치면 뒤 문장을 버리며, 최대 2개만 남깁니다.
 */
export function buildAdvice(input: {
  tenGodAdvice: string;
  tenGod: string;
  strongest: { weight: number } | null;
  sals: string[];
  isVoid: boolean;
  /** '오늘'이 아닌 날짜를 골랐을 때는 그 날짜로 바꿔 씁니다 */
  dayWord?: string;
}): AdviceItem[] {
  const candidates: AdviceCandidate[] = [
    {
      source: '십성',
      priority: 50,
      text: input.tenGodAdvice,
      tags: ADVICE_TAG_OF_TEN_GOD[input.tenGod] ?? [],
    },
  ];

  if (input.strongest && input.strongest.weight >= 6) {
    candidates.push({
      source: '강한 관계',
      priority: 100 + input.strongest.weight,
      text: '오늘은 미뤄 둔 연락이나 부탁을 꺼내기 좋습니다. 먼저 다가가 보세요.',
      tags: ['people-up', 'out'],
    });
  }
  if (input.strongest && input.strongest.weight <= -4) {
    candidates.push({
      source: '강한 관계',
      priority: 100 + Math.abs(input.strongest.weight),
      text: '중요한 약속은 시간을 여유 있게 잡고, 감정이 올라오면 하루 뒤에 답해도 늦지 않습니다.',
      tags: ['care', 'people-down'],
    });
  }
  if (input.sals.includes('역마')) {
    candidates.push({
      source: '신살',
      priority: 70,
      text: '가까운 곳이라도 나가 보세요. 움직이는 자리에 기회가 붙습니다.',
      tags: ['out'],
    });
  }
  if (input.sals.includes('도화')) {
    candidates.push({
      source: '신살',
      priority: 66,
      text: '사람을 만나는 자리에서 인상이 좋습니다. 표정과 말투를 조금만 신경 써 보세요.',
      tags: ['people-up'],
    });
  }
  if (input.isVoid) {
    candidates.push({
      source: '신살',
      priority: 64,
      text: '기대를 크게 걸지 말고, 오늘은 정리와 비우기에 집중해 보세요.',
      tags: ['rest', 'focus'],
    });
  }

  // 우선순위가 같으면 먼저 만든 후보가 앞에 오도록 안정 정렬합니다.
  const sorted = candidates
    .map((c, i) => ({ c, i }))
    .sort((a, b) => b.c.priority - a.c.priority || a.i - b.i)
    .map(({ c }) => c);

  const picked: AdviceItem[] = [];
  for (const c of sorted) {
    if (picked.length >= ADVICE_LIMIT) break;
    if (picked.some((p) => p.text === c.text)) continue;
    if (picked.some((p) => adviceConflicts(p.tags, c.tags))) continue;
    picked.push({ text: c.text, tags: c.tags });
  }
  if (picked.length === 0) {
    picked.push({ text: '서두르기보다 평소 페이스대로 움직이면 흐름이 이어집니다.', tags: [] });
  }
  const dayWord = input.dayWord && input.dayWord !== '오늘' ? input.dayWord : null;
  return dayWord ? picked.map((p) => ({ ...p, text: p.text.replace(/오늘/g, dayWord) })) : picked;
}

const ELEMENT_GENERATES_LOCAL: Record<Element, Element> = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };

/** 오늘의 운세 — 같은 입력이면 언제나 같은 결과(난수 없음) */
export function computeDailyFortune(chart: ChartResult, date = todayInSeoul()): DailyFortune {
  const today = getDayPillar(date);
  const dayMaster = chart.dayMaster;
  const dmElement = chart.dayMasterElement;
  const todayTenGod = getTenGod(dayMaster, today.stem);
  const nowInSeoul = todayInSeoul();
  const isToday = nowInSeoul.year === date.year && nowInSeoul.month === date.month && nowInSeoul.day === date.day;
  /** 다른 날짜를 골랐을 때 '오늘'로 잘못 읽히지 않도록 쓰는 말 */
  const dayWord = isToday ? '오늘' : `${date.month}월 ${date.day}일`;

  const relations: DailyRelation[] = [];

  // 천간: 오늘 천간이 내게 어떤 십성인가
  relations.push({
    kind: '천간',
    label: `${dayWord} 천간 ${today.stem}(${STEM_ELEMENT[today.stem]}) · 나에게 '${plainTenGod(todayTenGod)}'`,
    detail: `내 중심 글자 ${dayMaster}(${dmElement}) 기준으로 보면, ${dayWord}의 천간 ${today.stem}${josa(today.stem, '은/는')} 나에게 '${plainTenGod(todayTenGod)}' 결이에요.`,
    weight: 0,
  });

  // 천간 오행 생극 관계
  const tElem = STEM_ELEMENT[today.stem];
  if (tElem === dmElement) {
    relations.push({ kind: '천간', label: '같은 오행 — 비화(比和)', detail: `${dayWord}의 ${tElem} 기운이 내 일간의 ${dmElement}${josa(dmElement, '과/와')} 같은 결이라, 내 페이스가 그대로 이어집니다.`, weight: 2 });
  } else if (ELEMENT_GENERATES_LOCAL[tElem] === dmElement) {
    relations.push({ kind: '천간', label: '상생 — 일진이 나를 생함', detail: `${dayWord}의 ${tElem} 기운이 내 ${dmElement}${josa(dmElement, '을/를')} 생해 줍니다. 도움과 여유가 따르는 흐름입니다.`, weight: 5 });
  } else if (ELEMENT_GENERATES_LOCAL[dmElement] === tElem) {
    relations.push({ kind: '천간', label: '상생 — 내가 일진을 생함', detail: `내 ${dmElement} 기운이 ${dayWord}의 ${tElem}${josa(tElem, '을/를')} 생합니다. 에너지가 밖으로 나가는 날이라, 쓰는 만큼 피로가 올 수 있습니다.`, weight: 1 });
  } else if (todayTenGod === '편재' || todayTenGod === '정재') {
    relations.push({ kind: '천간', label: '상극 — 내가 일진을 누름', detail: `내 ${dmElement} 기운이 ${dayWord}의 ${tElem}${josa(tElem, '을/를')} 누르는 날이에요. 성과를 챙기기 좋지만, 그만큼 힘이 들어요.`, weight: 3 });
  } else {
    relations.push({ kind: '천간', label: '상극 — 일진이 나를 누름', detail: `${dayWord}의 ${tElem} 기운이 내 ${dmElement}${josa(dmElement, '을/를')} 누르는 날이에요. 압박과 긴장이 생기기 쉬워요.`, weight: -5 });
  }

  // 지지: 오늘 지지 vs 명식의 지지들
  for (const p of chart.pillars) {
    const rel = branchRelation(today.branch, p.branch);
    if (!rel) continue;
    const weightMap: Record<string, number> = { 육합: 6, 충: -8, 형: -4, 파: -3, 해: -2 };
    relations.push({
      kind: '지지',
      label: `${dayWord} ${today.branch} · ${p.label} ${p.branch} ${rel.type}`,
      detail:
        rel.type === '충'
          ? `${dayWord}의 지지 ${today.branch}${josa(today.branch, '이/가')} ${p.label}의 ${p.branch}${josa(p.branch, '과/와')} 부딪히는 자리예요. 갑작스러운 일정 변경이나 말다툼이 생기기 쉬워요.`
          : rel.type === '육합'
            ? `${dayWord}의 지지 ${today.branch}${josa(today.branch, '이/가')} ${p.label}의 ${p.branch}${josa(p.branch, '과/와')} 잘 맞는 자리예요. 사람과 일이 부드럽게 이어져요.`
            : rel.type === '형'
              ? `${dayWord}의 지지 ${today.branch}${josa(today.branch, '이/가')} ${p.label}의 ${p.branch}${josa(p.branch, '과/와')} 예민하게 엮이는 자리예요. 일이 꼬일 수 있으니 서두르지 마세요.`
              : rel.type === '파'
                ? `${dayWord}의 지지 ${today.branch}${josa(today.branch, '이/가')} ${p.label}의 ${p.branch}${josa(p.branch, '과/와')} 어긋나기 쉬운 자리예요. 작은 약속일수록 한 번 더 확인하세요.`
                : `${dayWord}의 지지 ${today.branch}${josa(today.branch, '이/가')} ${p.label}의 ${p.branch}${josa(p.branch, '과/와')} 오해가 생기기 쉬운 자리예요. 생기면 바로 푸는 게 좋아요.`,
      weight: weightMap[rel.type] ?? 0,
    });
  }

  // 삼합: 오늘 지지가 명식 두 지지와 삼합을 이루는가
  const chartBranches = chart.pillars.map((p) => p.branch);
  for (const g of SAMHAP_GROUPS) {
    if (!g.branches.includes(today.branch)) continue;
    const others = g.branches.filter((b) => b !== today.branch);
    const have = others.filter((b) => chartBranches.includes(b));
    if (have.length === 2 && g.branches.every((b) => b === today.branch || chartBranches.includes(b))) {
      relations.push({
        kind: '삼합',
        label: `${dayWord} ${today.branch} + 명식 ${have.join('·')} → ${g.name}`,
        detail: `${dayWord}의 지지가 내 명식의 ${have.join('·')}${josa(have[have.length - 1], '과/와')} 만나 힘을 키우는 날이에요. ${g.to} 기운이 크게 살아나요.`,
        weight: 8,
      });
    } else if (have.length === 1) {
      relations.push({
        kind: '삼합',
        label: `${dayWord} ${today.branch} + 명식 ${have[0]} → ${g.name} 반합`,
        detail: `${dayWord}의 지지가 내 명식의 ${have[0]}${josa(have[0], '과/와')} 살짝 힘을 합쳐요. ${g.to} 기운이 조금 도와줘요.`,
        weight: 3,
      });
    }
  }

  // 신살: 오늘 지지가 내 명식 기준 어떤 신살 자리인가
  const salWeightMap: Record<string, number> = { 천을귀인: 8, 문창귀인: 3, 도화: 3, 역마: 2, 화개: 1, 양인: -2, 홍염: 1 };
  const todaySals = salOfBranch(today.branch, [chart.pillars[0].branch, chart.pillars[chart.pillars.length > 2 ? 2 : 0].branch], dayMaster);
  for (const s of todaySals) {
    relations.push({ kind: '신살', label: `${dayWord}의 자리 — ${plainSal(s)}`, detail: `${dayWord}의 지지가 나에게 '${plainSal(s)}' 자리로 들어와요.`, weight: salWeightMap[s] ?? 0 });
  }
  if (chart.voidBranches.includes(today.branch)) {
    relations.push({ kind: '신살', label: `${dayWord}의 자리 — 빈자리`, detail: `${dayWord}의 지지가 내 빈자리에 걸려요. 기대를 비우고 가볍게 움직이는 편이 좋아요.`, weight: -5 });
  }

  // 점수: 기본 50 + 가중치 합, 0~100으로 제한
  const total = relations.reduce((sum, r) => sum + r.weight, 0) + (TEN_GOD_READING[todayTenGod]?.score ?? 0);
  const score = Math.max(0, Math.min(100, 50 + total));

  const band = score >= 80 ? { label: '아주 좋은 날', tone: 'good' }
    : score >= 65 ? { label: '좋은 날', tone: 'good' }
      : score >= 50 ? { label: '무난한 날', tone: 'calm' }
        : score >= 38 ? { label: '조심스러운 날', tone: 'care' }
          : { label: '쉬어 가는 날', tone: 'care' };

  const reading = TEN_GOD_READING[todayTenGod];
  const headline = `${band.label} — ${reading.title}`;

  // 근거 3단: 오늘 일진 → 내 일간 → 십성·생극 관계
  const flowWord = relations.find((r) => r.kind === '천간' && r.weight !== 0)?.label.split(' — ')[0] ?? '같은 결';
  const basis: [string, string, string] = [
    `일진 ${today.korean}(${today.hanja})`,
    `내 중심 ${dayMaster}(${dmElement})`,
    `${plainTenGod(todayTenGod)} · ${flowWord}`,
  ];

  // 강한 관계 하나 골라 근거 문장 만들기 (가중치 절댓값 최대)
  const strongest = [...relations].filter((r) => r.kind !== '천간' || r.weight !== 0).sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight))[0];

  const luckyElementValue = (Object.keys(ELEMENT_GENERATES_LOCAL) as Element[]).find((e) => ELEMENT_GENERATES_LOCAL[e] === dmElement) as Element;
  const meta = ELEMENT_META[luckyElementValue];

  const isVoid = todaySals.includes('공망') || chart.voidBranches.includes(today.branch);
  const adviceItems = buildAdvice({
    tenGodAdvice: reading.advice,
    tenGod: todayTenGod,
    strongest: strongest ? { weight: strongest.weight } : null,
    sals: todaySals,
    isVoid,
    dayWord,
  });
  const advice = adviceItems.map((a) => a.text);

  // 한 줄 결론은 그날 가장 크게 작용한 자리 하나로만 말합니다.
  // (십성 제목과 관계 판단이 서로 다른 말을 하던 문제를 없앴습니다)
  const conclusion = strongest
    ? strongest.weight >= 6
      ? '먼저 다가가면 흐름이 열리는 하루예요.'
      : strongest.weight <= -4
        ? '서두르지 말고 한 박자 쉬어 가는 하루예요.'
        : '내 페이스대로 정리하기 좋은 하루예요.'
    : '무리 없이 흘려보내기 좋은 하루예요.';

  const evidence: string[] = [
    `${dayWord} 일진: ${date.label} — ${today.korean}(${today.hanja})일`,
    `내 일간: ${dayMaster}(${dmElement}) · ${dayWord} 천간 ${today.stem}(${tElem}) → ${todayTenGod} (십성)`,
    strongest ? `가장 크게 작용한 관계: ${strongest.label}` : '특별히 강하게 작용하는 합·충은 없습니다.',
    `점수 산식: 기본 50 + 관계 가중치 ${total >= 0 ? '+' : ''}${total} → ${score}점 (0~100 범위로 제한)`,
  ];

  return {
    dateLabel: date.label,
    dayPillar: today,
    dayStemElement: tElem,
    todayTenGod,
    score,
    band,
    headline,
    conclusion,
    basis,
    themes: reading.theme,
    relations,
    lucky: {
      element: luckyElementValue,
      color: meta.weekdayColor,
      colors: meta.luckyColors,
      direction: meta.direction,
      directionDetail: meta.directionDetail,
      reason: `내 일간 ${dayMaster}(${dmElement})${josa(`${dayMaster}(${dmElement})`, '을/를')} 생하는 ${luckyElementValue} 기운을 보완하는 쪽입니다.`,
    },
    advice,
    adviceItems,
    evidence,
  };
}



/** 오행 분포 해설 */
export interface ElementInsight {
  element: Element;
  count: number;
  ratio: number;
  status: '과다' | '부족' | '균형';
  text: string;
  basis: string;
}

export function elementInsights(chart: ChartResult): ElementInsight[] {
  const total = chart.totalChars;
  return ELEMENTS.map((el) => {
    const count = chart.elementCounts[el];
    const ratio = count / total;
    const expected = total / 5;
    let status: ElementInsight['status'] = '균형';
    if (ratio >= 0.3) status = '과다';
    else if (ratio <= 0.13) status = '부족';
    const text =
      status === '과다' ? ELEMENT_BALANCE[el].excess
        : status === '부족' ? ELEMENT_BALANCE[el].lacking
          : ELEMENT_BALANCE[el].balanced;
    return {
      element: el,
      count,
      ratio,
      status,
      text,
      basis: `${total}글자 중 ${el} ${count}개 (${Math.round(ratio * 100)}%) · 5분의 1인 ${expected.toFixed(1)}개를 기준으로 봄`,
    };
  });
}


/** 일간·오행·십성·일지·신살 기반 성향/일/관계 풀이 */
export interface NarrativeBlock {
  title: string;
  body: string;
  evidence: string[];
}

export function buildNarratives(chart: ChartResult): { personality: NarrativeBlock; work: NarrativeBlock; relation: NarrativeBlock } {
  const dm = DAY_MASTER[chart.dayMaster];
  const dominantElement = (Object.entries(chart.elementCounts) as Array<[Element, number]>).sort((a, b) => b[1] - a[1])[0][0];
  const lackingElement = (Object.entries(chart.elementCounts) as Array<[Element, number]>).sort((a, b) => a[1] - b[1])[0][0];
  const dominantGroup = (Object.entries(chart.groupCounts) as Array<[string, number]>).sort((a, b) => b[1] - a[1])[0][0];
  const dayBranch = chart.pillars.find((p) => p.key === 'day')!.branch;
  const allSals = Array.from(new Set(chart.pillars.flatMap((p) => p.sals)));

  const personality: NarrativeBlock = {
    title: `일간 ${chart.dayMaster} — ${dm.title}`,
    body: `${dm.summary}\n\n강점은 ${dm.strength} 반대로 ${dm.shadow}`,
    evidence: [
      `일간: ${chart.dayMaster}(${dm.symbol})`,
      `가장 강한 오행: ${dominantElement} ${chart.elementCounts[dominantElement]}개`,
      `가장 적은 오행: ${lackingElement} ${chart.elementCounts[lackingElement]}개`,
    ],
  };

  const work: NarrativeBlock = {
    title: GROUP_READING[dominantGroup].title,
    body: GROUP_READING[dominantGroup].body,
    evidence: [
      `십성 분포(천간+지지 본기): ${Object.entries(chart.groupCounts).filter(([, c]) => c > 0).map(([g, c]) => `${g} ${c}`).join(' · ')}`,
      `가장 많은 계열: ${dominantGroup}`,
    ],
  };

  const relation: NarrativeBlock = {
    title: `일지 ${dayBranch} — 관계의 자리`,
    body: `${DAY_BRANCH_READING[dayBranch]}\n\n${dm.relation}`,
    evidence: [
      `일지(배우자궁): ${dayBranch}(${BRANCH_ELEMENT[dayBranch]})`,
      allSals.length > 0 ? `명식 신살: ${allSals.join(', ')}` : '명식에 잡히는 주요 신살은 없습니다.',
    ],
  };

  return { personality, work, relation };
}


/** 현재 나이(만 나이, 한국 시간 기준) */
export function currentAge(birth: { year: number; month: number; day: number }, now = new Date()): number {
  const t = todayInSeoul(now);
  let age = t.year - birth.year;
  if (t.month < birth.month || (t.month === birth.month && t.day < birth.day)) age -= 1;
  return age;
}
