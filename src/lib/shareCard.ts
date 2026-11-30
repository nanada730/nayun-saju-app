/**
 * v3.1 — 인스타 공유 카드 3종의 '내용' 생성 (순수 함수, DOM 없음).
 *
 * 카드 3종
 * ① 오늘 카드   1080×1920 (스토리)
 * ② 일간 캐릭터 1080×1350 (피드)
 * ③ 궁합 카드   1080×1350 (피드 · DM)
 *
 * 원칙
 * - 생년월일시는 **기본 마스킹**. 카드에 개인정보가 새지 않습니다.
 * - 이름은 사용자가 켜야만 표시합니다(showName).
 * - 하단 고정 문구: 해무리 · 같은 사주엔 같은 답 · 광고 없음
 * - 같은 입력이면 같은 카드가 나옵니다(난수 없음).
 */
import type { BirthInput, ChartResult, DailyFortune } from './engine';
import type { CompatibilityResult } from './forecast';
import type { CompatHints } from './voice';
import { DAY_MASTER } from './readings';
import { characterHeadline } from './character';
import { josa } from './text';

export type ShareCardKind = 'today' | 'person' | 'compat';

export const SHARE_FOOTER = '해무리 · @haemuri.saju · 같은 사주엔 같은 답';
/** 카드에 박는 인스타 핸들 — 한 곳에서만 바꿉니다(가칭). */
export const SHARE_HANDLE = '@haemuri.saju';
/** 궁합 카드에서 상대 이름을 가릴 때 쓰는 표기 */
export const PARTNER_MASK = 'OO';
export const SHARE_SIZE: Record<ShareCardKind, { width: number; height: number }> = {
  today: { width: 1080, height: 1920 },
  person: { width: 1080, height: 1350 },
  compat: { width: 1080, height: 1350 },
};

export interface ShareCardModel {
  kind: ShareCardKind;
  width: number;
  height: number;
  /** 위쪽 작은 라벨 */
  eyebrow: string;
  /** 큰 제목 (한 줄) */
  title: string;
  subtitle: string;
  /** 0~100 — 없으면 null */
  score: number | null;
  scoreSuffix: string;
  /** 본문 2~3줄 */
  lines: string[];
  chips: string[];
  /** 마스킹된 생년월일 표기 */
  meta: string;
  /** 이름 (표시를 켰을 때만) */
  name: string | null;
  /** 궁합 카드의 두 사람 중심 글자(갑·정 등) — 원 안에 표시 */
  badges?: [string, string];
  /** 카드 가운데 여백을 채우는 한 줄 정보 (오늘: 행운의 색·방향) */
  extra?: { label: string; value: string } | null;
  /** 카드에 박는 인스타 핸들 */
  handle: string;
  footer: string;
}

export interface ShareCardOptions {
  /** 내 이름 표시 — 기본 꺼짐 */
  showName?: boolean;
  /** 궁합 카드에서 상대 이름 표시 — 기본 꺼짐(가림) */
  showPartnerName?: boolean;
}

/** '1990.05.15' + 시각 → '19••.••.•• · 시각 비공개' — 카드에 날짜가 새지 않게 */
export function maskBirth(input: BirthInput): string {
  const y = `${String(input.year).slice(0, 2)}••`;
  const time = input.unknownTime ? '시각 모름' : '시각 비공개';
  return `${y}.••.•• · ${time}`;
}

/** 이름을 켜지 않으면 카드에 이름이 들어가지 않습니다. */
function nameOf(input: BirthInput, opts: ShareCardOptions): string | null {
  return opts.showName && input.name.trim() ? input.name.trim() : null;
}

export function todayCardModel(
  chart: ChartResult,
  fortune: DailyFortune,
  opts: ShareCardOptions = {},
): ShareCardModel {
  const size = SHARE_SIZE.today;
  return {
    kind: 'today',
    ...size,
    eyebrow: `오늘의 운세 · ${fortune.dateLabel}`,
    title: fortune.band.label,
    subtitle: `${fortune.dayPillar.korean}일 · ${fortune.dayStemElement} 기운의 날`,
    score: fortune.score,
    scoreSuffix: '/100',
    lines: [fortune.conclusion, fortune.advice[0] ?? '무리하지 않고 내 속도로 가면 돼요.'],
    chips: [...fortune.basis],
    extra: { label: '오늘의 행운', value: `${fortune.lucky.color} · ${fortune.lucky.direction}` },
    meta: maskBirth(chart.input),
    name: nameOf(chart.input, opts),
    handle: SHARE_HANDLE,
    footer: SHARE_FOOTER,
  };
}

export function personCardModel(chart: ChartResult, opts: ShareCardOptions = {}): ShareCardModel {
  const size = SHARE_SIZE.person;
  const dm = DAY_MASTER[chart.dayMaster];
  const c = characterHeadline(chart);
  return {
    kind: 'person',
    ...size,
    eyebrow: '내 사주 한 줄 캐릭터',
    title: `${c.emoji} ${c.name}`,
    subtitle: `중심 글자 ${chart.dayMaster}(${chart.dayMasterElement}) · ${dm.keywords.join(' · ')}`,
    score: null,
    scoreSuffix: '',
    lines: [c.oneLine, `강점 — ${dm.strength}`, `그림자 — ${c.shadow}`, `한 마디 — ${dm.note}`],
    chips: dm.keywords,
    meta: maskBirth(chart.input),
    name: nameOf(chart.input, opts),
    handle: SHARE_HANDLE,
    footer: SHARE_FOOTER,
  };
}

export function compatCardModel(
  a: { name: string; chart: ChartResult },
  b: { name: string; chart: ChartResult },
  result: CompatibilityResult,
  hints: CompatHints,
  opts: ShareCardOptions = {},
): ShareCardModel {
  const size = SHARE_SIZE.compat;
  // 상대 이름은 기본으로 가리고, 내 이름도 '내 이름 표시'를 켜기 전에는 '나'로 씁니다.
  const selfLabel = opts.showName && a.name.trim() ? a.name.trim() : '나';
  const partnerLabel = opts.showPartnerName && b.name.trim() ? b.name.trim() : PARTNER_MASK;
  // 궁합 요약의 앞부분(이름·점수)은 카드에 맞게 다시 씁니다 — 조사가 틀어지지 않게.
  const [, ...summaryBody] = result.summary.split(' — ');
  const cardSummary = `${selfLabel}${josa(selfLabel, '과/와')} ${partnerLabel}${josa(partnerLabel, '은/는')} ${result.score}점 — ${summaryBody.join(' — ')}`;
  return {
    kind: 'compat',
    ...size,
    eyebrow: '두 사람의 궁합 · 참고 지수',
    title: `${selfLabel} × ${partnerLabel}`,
    subtitle: `${DAY_MASTER[a.chart.dayMaster].title} × ${DAY_MASTER[b.chart.dayMaster].title}`,
    score: result.score,
    scoreSuffix: '/100',
    lines: [cardSummary, hints.tempo],
    chips: [`${a.chart.dayMaster}(${a.chart.dayMasterElement}) × ${b.chart.dayMaster}(${b.chart.dayMasterElement})`],
    badges: [a.chart.dayMaster, b.chart.dayMaster],
    meta: '두 사람 생년월일시 비공개',
    name: nameOf(a.chart.input, opts),
    handle: SHARE_HANDLE,
    footer: SHARE_FOOTER,
  };
}

/** 저장 파일 이름 — 날짜가 들어가 같은 카드를 여러 번 저장해도 겹치지 않습니다. */
export function shareFileName(kind: ShareCardKind, date = new Date()): string {
  const kst = new Date(date.getTime() + 9 * 3600 * 1000);
  const stamp = `${kst.getUTCFullYear()}${String(kst.getUTCMonth() + 1).padStart(2, '0')}${String(kst.getUTCDate()).padStart(2, '0')}`;
  return `haemuri-${kind}-${stamp}.png`;
}

/** 카드에 개인정보(생년월일·시각)가 남아 있는지 검사 — 테스트와 검수에 씁니다. */
export function cardLeaksBirth(model: ShareCardModel, input: BirthInput): boolean {
  const all = [model.eyebrow, model.title, model.subtitle, ...model.lines, ...model.chips, model.meta].join(' ');
  const pads = [
    String(input.year),
    `${input.year}.${String(input.month).padStart(2, '0')}.${String(input.day).padStart(2, '0')}`,
    `${String(input.month).padStart(2, '0')}.${String(input.day).padStart(2, '0')}`,
  ];
  return pads.some((p) => all.includes(p));
}
