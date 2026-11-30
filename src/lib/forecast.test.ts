import { describe, expect, it } from 'vitest';
import { computeChart, type BirthInput } from './engine';
import {
  compatibility,
  dailyForecast,
  getYearPillar,
  hourlyFlow,
  luckTimeline,
  nextLuckDday,
  oneLineConclusion,
  scoreDelta,
  yearFortune,
} from './forecast';
import { computeDailyFortune } from './engine';

const base: BirthInput = {
  name: '나',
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

const other: BirthInput = {
  ...base,
  name: '엄마',
  year: 1965,
  month: 3,
  day: 2,
  unknownTime: true,
};

const chart = computeChart(base);
const chart2 = computeChart(other);
const today = { year: 2026, month: 11, day: 30, label: '2026년 11월 30일 월요일' };

describe('v2.0 — 시간대 흐름', () => {
  it('6구간(아침·오전·오후·저녁·밤·새벽)을 0~100점으로 돌려준다', () => {
    const f = computeDailyFortune(chart, today);
    const flow = hourlyFlow(chart, f);
    expect(flow.slots.map((s) => s.label)).toEqual(['아침', '오전', '오후', '저녁', '밤', '새벽']);
    for (const s of flow.slots) {
      expect(s.score).toBeGreaterThanOrEqual(0);
      expect(s.score).toBeLessThanOrEqual(100);
      expect(s.note.length).toBeGreaterThan(0);
    }
    expect(flow.best.score).toBeGreaterThanOrEqual(flow.worst.score);
  });

  it('같은 날짜에는 시간대 점수도 항상 같다 (난수 없음)', () => {
    const a = hourlyFlow(chart, computeDailyFortune(chart, today));
    const b = hourlyFlow(chart, computeDailyFortune(chart, today));
    expect(a).toEqual(b);
  });
});

describe('v2.0 — 30일 캘린더', () => {
  it('오늘부터 30일을 날짜별 점수와 함께 만든다', () => {
    const days = dailyForecast(chart, 30, today);
    expect(days).toHaveLength(30);
    expect(days[0]).toMatchObject({ year: 2026, month: 11, day: 30 });
    expect(days[29]).toMatchObject({ year: 2026, month: 12, day: 29 });
    for (const d of days) {
      expect(d.score).toBeGreaterThanOrEqual(0);
      expect(d.score).toBeLessThanOrEqual(100);
      expect(['good', 'calm', 'care']).toContain(d.band.tone);
      expect(d.dayPillar.korean.length).toBe(2);
    }
    const keys = new Set(days.map((d) => `${d.year}-${d.month}-${d.day}`));
    expect(keys.size).toBe(30);
  });

  it('어제 대비 변화량은 숫자로 나온다', () => {
    const delta = scoreDelta(chart, today);
    expect(Number.isFinite(delta)).toBe(true);
    expect(Math.abs(delta)).toBeLessThanOrEqual(100);
  });
});

describe('v2.0 — 대운 D-day · 올해 세운', () => {
  it('현재 대운과 다음 대운 전환 D-day를 계산한다', () => {
    const now = new Date('2026-11-30T05:00:00Z');
    const tl = luckTimeline(chart, now);
    expect(tl).not.toBeNull();
    expect(tl!.current).not.toBeNull();
    expect(tl!.age).toBe(36);
    expect(tl!.progress).toBeGreaterThanOrEqual(0);
    expect(tl!.progress).toBeLessThanOrEqual(1);

    const dday = nextLuckDday(chart, now);
    expect(dday).not.toBeNull();
    expect(dday!.nextAge).toBeGreaterThan(tl!.current!.age);
    expect(dday!.korean.length).toBe(2);
    expect(Number.isFinite(dday!.days)).toBe(true);
  });

  it('세운 연주는 2026년 병오년으로 계산된다', () => {
    const p = getYearPillar(2026);
    expect(p.korean).toBe('병오');
    expect(p.hanja).toBe('丙午');
    const y = yearFortune(chart, 2026);
    expect(y.year).toBe(2026);
    expect(y.score).toBeGreaterThanOrEqual(0);
    expect(y.score).toBeLessThanOrEqual(100);
    expect(y.evidence.length).toBeGreaterThanOrEqual(3);
  });

  it('한 줄 결론은 명식에 따라 다르고 비어 있지 않다', () => {
    const a = oneLineConclusion(chart);
    const b = oneLineConclusion(chart2);
    expect(a.length).toBeGreaterThan(10);
    expect(a).not.toBe(b);
  });
});

describe('v2.0 — 궁합', () => {
  it('점수·판정·케미·갈등을 돌려준다', () => {
    const r = compatibility(chart, chart2, '나', '엄마');
    expect(r.score).toBeGreaterThanOrEqual(5);
    expect(r.score).toBeLessThanOrEqual(99);
    expect(['잘 맞춰 가는 편', '노력이 필요한 편', '결이 다른 편']).toContain(r.tier);
    expect(r.summary).toContain('나');
    expect(r.summary).toContain('엄마');
    expect(r.evidence.length).toBeGreaterThanOrEqual(3);
    expect(Array.isArray(r.chemistry)).toBe(true);
    expect(Array.isArray(r.tension)).toBe(true);
  });

  it('같은 명식끼리는 정해진 점수가 나오고 단정 표현이 없다', () => {
    const r = compatibility(chart, chart, '나', '나');
    expect(r.score).toBeGreaterThanOrEqual(5);
    expect(r.score).toBeLessThanOrEqual(99);
    expect(['잘 맞춰 가는 편', '노력이 필요한 편', '결이 다른 편']).toContain(r.tier);
    expect(r.summary).not.toMatch(/반드시|결혼 날짜/);
  });
});
