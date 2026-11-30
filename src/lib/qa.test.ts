/**
 * QA(P0·P1) 회귀 테스트 — 2026-11-30 점검 리포트에서 지적된 문제가 다시 생기지 않게 고정합니다.
 */
import { describe, expect, it } from 'vitest';
import { computeChart, computeDailyFortune, adviceConflicts, type BirthInput } from './engine';
import {
  compatibility,
  compatTierOf,
  dailyForecast,
  groupByMonth,
  hourlyFlow,
  SIJIN_HOURS,
  slotRange,
} from './forecast';
import { APP_VERSION, RULESET_VERSION } from './version';
import { josa, withJosa, hasBatchim } from './text';

const base: BirthInput = {
  name: '테스트',
  gender: 'female',
  calendar: 'solar',
  isLeapMonth: false,
  year: 1990,
  month: 5,
  day: 15,
  hour: 14,
  minute: 30,
  unknownTime: false,
  placeId: 'seoul',
  trueSolarTime: true,
  dayBoundary: 'midnight',
};

/** P0-2 재현에 쓰인 프로필 (QA 리포트의 '테스트') */
const qaProfile = computeChart(base);
const partner = computeChart({ ...base, name: '지인', year: 1988, month: 9, day: 3, unknownTime: true });
const qaDay = { year: 2026, month: 11, day: 30, label: '2026년 11월 30일 (월)' };

const INTERNAL_IDS = /DAY_MASTER|GROUP_READING|midnight|splitJasi|jasi|일 경계: 미적용/;

describe('P1-1 조사(와/과·은/는·을/를·으로/로)', () => {
  it('받침에 따라 조사를 고른다', () => {
    expect(hasBatchim('지인')).toBe(true);
    expect(hasBatchim('테스트')).toBe(false);
    expect(withJosa('지인', '은/는')).toBe('지인은');
    expect(josa('지인', '은/는')).toBe('은');
    expect(josa('테스트', '은/는')).toBe('는');
    expect(josa('진', '과/와')).toBe('과');
    expect(josa('테스트', '과/와')).toBe('와');
    expect(josa('목', '을/를')).toBe('을');
    expect(josa('화', '을/를')).toBe('를');
  });

  it('으로/로는 ㄹ 받침을 따로 처리한다', () => {
    expect(josa('서울', '으로/로')).toBe('로');
    expect(josa('금', '으로/로')).toBe('으로');
    expect(josa('화', '으로/로')).toBe('로');
  });

  it('궁합 요약·근거에 조사가 맞게 붙는다', () => {
    const r = compatibility(qaProfile, partner, '테스트', '지인');
    expect(r.summary.startsWith('테스트와 지인은')).toBe(true);
    expect(r.summary).not.toMatch(/지인는|테스트과/);
    const text = [r.summary, ...r.evidence, ...r.chemistry.map((c) => c.label + c.detail)].join(' ');
    expect(text).not.toMatch(/목를|지인가|진와|테스트과/);
  });

  it('지지·오행 뒤의 조사가 받침과 맞는다 (생성 문장 전체 검사)', () => {
    const PAIR_OF: Record<string, Parameters<typeof josa>[1]> = {
      은: '은/는', 는: '은/는', 이: '이/가', 가: '이/가',
      을: '을/를', 를: '을/를', 과: '과/와', 와: '과/와', 으로: '으로/로', 로: '으로/로',
    };
    const PARTICLE = /([자축인묘진사오미신유술해목화토금수])(은|는|이|가|을|를|과|와|으로|로)/g;
    const wrongIn = (text: string) =>
      [...text.matchAll(PARTICLE)]
        .filter(([, word, particle]) => josa(word, PAIR_OF[particle]) !== particle)
        .map(([s]) => s);

    const texts: string[] = [];
    for (const d of dailyForecast(qaProfile, 30, qaDay)) texts.push(d.topRelation, d.headline);
    const f = computeDailyFortune(qaProfile, qaDay);
    texts.push(...f.relations.map((r) => r.label + ' ' + r.detail), ...f.advice, f.lucky.reason);
    const r = compatibility(qaProfile, partner, '테스트', '지인');
    texts.push(r.summary, ...r.evidence, ...r.chemistry.map((c) => c.label + ' ' + c.detail));

    expect(wrongIn(texts.join(' '))).toEqual([]);
  });
});

describe('P0-2 오늘의 조언 — 상충 문구 차단', () => {
  it('조언은 최대 2개이고, 상충 태그가 함께 나오지 않는다', () => {
    const profiles = [
      base,
      { ...base, year: 1988, month: 9, day: 3, unknownTime: true },
      { ...base, gender: 'male' as const, year: 1972, month: 1, day: 9, hour: 7, minute: 5 },
      { ...base, year: 2001, month: 7, day: 30, hour: 23, minute: 40, dayBoundary: 'jasi' as const },
      { ...base, year: 1965, month: 3, day: 2, hour: 5, minute: 20, trueSolarTime: false },
    ].map((input) => computeChart(input));

    for (const chart of profiles) {
      const days = dailyForecast(chart, 45, { year: 2026, month: 11, day: 1, label: '2026년 11월 1일 (일)' });
      for (const d of days) {
        const f = computeDailyFortune(chart, d);
        expect(f.advice.length).toBeGreaterThan(0);
        expect(f.advice.length).toBeLessThanOrEqual(2);
        for (let i = 0; i < f.adviceItems.length; i += 1) {
          for (let j = i + 1; j < f.adviceItems.length; j += 1) {
            expect(adviceConflicts(f.adviceItems[i].tags, f.adviceItems[j].tags)).toBe(false);
          }
        }
      }
    }
  });

  it('QA 재현 날짜(2026-11-30)에 사람 만나기 ↑·↓ 조언이 동시에 나오지 않는다', () => {
    const f = computeDailyFortune(qaProfile, qaDay);
    const tags = f.adviceItems.flatMap((a) => a.tags);
    expect(tags.includes('people-up') && tags.includes('people-down')).toBe(false);
    expect(tags.includes('out') && tags.includes('rest')).toBe(false);
    expect(f.advice.join(' ')).not.toMatch(/사람을 만나는 약속은 줄이고[\s\S]*먼저 다가가/);
  });
});

describe('P1-4 시간대 6구간과 지지', () => {
  it('구간 이름과 시진·시간 범위가 서로 맞는다', () => {
    const flow = hourlyFlow(qaProfile, computeDailyFortune(qaProfile, qaDay));
    const expected: Array<[string, string, string]> = [
      ['아침', '인·묘', '03–07'],
      ['오전', '진·사', '07–11'],
      ['오후', '오·미', '11–15'],
      ['저녁', '신·유', '15–19'],
      ['밤', '술·해', '19–23'],
      ['새벽', '자·축', '23–03'],
    ];
    expect(flow.slots.map((s) => [s.label, s.zhi, s.range])).toEqual(expected);
  });

  it('시진별 시간 표가 모든 지지를 덮는다', () => {
    const branches = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'] as const;
    for (const b of branches) expect(SIJIN_HOURS[b]).toMatch(/^\d{2}–\d{2}$/);
    expect(slotRange(['인', '묘'])).toBe('03–07');
    expect(slotRange(['자', '축'])).toBe('23–03');
  });
});

describe('P1-2·P1-3 30일 캘린더', () => {
  const days = dailyForecast(qaProfile, 30, qaDay);

  it('달이 바뀌는 지점을 나눠 준다 (11월 1일 → 12월 29일)', () => {
    const months = groupByMonth(days);
    expect(months).toHaveLength(2);
    expect(months[0]).toMatchObject({ month: 11, startIndex: 0 });
    expect(months[0].days).toHaveLength(1);
    expect(months[1]).toMatchObject({ month: 12, startIndex: 1 });
    expect(months[1].days).toHaveLength(29);
  });

  it('고른 날짜의 운세는 오늘 것과 다르고, 그날 일진으로 계산된다', () => {
    const picked = computeDailyFortune(qaProfile, days[11]);
    const today = computeDailyFortune(qaProfile, days[0]);
    expect(picked.dayPillar.korean).not.toBe(today.dayPillar.korean);
    expect(picked.dateLabel).toContain('12월');
    // 미래 날짜에는 '오늘'이라는 말 대신 그 날짜로 표시한다
    expect(picked.relations.every((r) => !r.label.startsWith('오늘'))).toBe(true);
  });
});

describe('P0-1 궁합 구간은 점수와 한 곳에서만 정한다', () => {
  it('result.tier는 점수 구간과 항상 같다', () => {
    for (const score of [5, 20, 51, 52, 62, 65, 66, 77, 90, 99]) {
      const tier = compatTierOf(score);
      const r = compatibility(
        { ...qaProfile, dayMasterElement: qaProfile.dayMasterElement },
        qaProfile,
        '가',
        '나',
      );
      expect(['잘 맞춰 가는 편', '노력이 필요한 편', '결이 다른 편']).toContain(tier);
      expect(r.tier).toBe(compatTierOf(r.score));
    }
  });

  it('실측 분포의 중앙값(68점)이 "잘 맞춰 가는 편"에 온다', () => {
    expect(compatTierOf(68)).toBe('잘 맞춰 가는 편');
    expect(compatTierOf(66)).toBe('잘 맞춰 가는 편');
    expect(compatTierOf(62)).toBe('노력이 필요한 편');
    expect(compatTierOf(52)).toBe('노력이 필요한 편');
    expect(compatTierOf(51)).toBe('결이 다른 편');
  });
});

describe('P1-7·P1-8 버전 표기와 내부 식별자', () => {
  it('앱 버전은 한 곳(version.ts)에서 4.0.0으로 관리된다', () => {
    expect(APP_VERSION).toBe('4.0.0');
    expect(RULESET_VERSION).toBe('2.2');
  });

  it('화면 문구에 내부 식별자가 남아 있지 않다', () => {
    const f = computeDailyFortune(qaProfile, qaDay);
    const r = compatibility(qaProfile, partner, '테스트', '지인');
    const text = [
      ...f.advice,
      ...f.relations.map((x) => x.label + x.detail),
      ...f.evidence,
      f.lucky.reason,
      r.summary,
      ...r.evidence,
    ].join(' ');
    expect(INTERNAL_IDS.test(text)).toBe(false);
  });

  it('삼주 모드에는 쓰지 않는 야자시 관법 배지를 달지 않는다', () => {
    const chart = computeChart({ ...base, unknownTime: true });
    expect(chart.badges.some((b) => b.includes('일 경계'))).toBe(false);
    expect(chart.badges.some((b) => b.includes('삼주'))).toBe(true);
  });
});
