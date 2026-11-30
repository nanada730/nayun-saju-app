import { describe, expect, it } from 'vitest';
import {
  computeChart,
  computeDailyFortune,
  getDayPillar,
  internalRelations,
  type BirthInput,
} from './engine';
import { branchRelation, salOfBranch, twelveStage } from './data';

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

describe('만세력 4기둥 (manseryeok 2.0.0 검증값과 대조)', () => {
  it('2000-01-01은 무오일이다 (60갑자 기준일)', () => {
    const chart = computeChart({ ...base, year: 2000, month: 1, day: 1, hour: 12, minute: 0 });
    const day = chart.pillars.find((p) => p.key === 'day')!;
    expect(`${day.stem}${day.branch}`).toBe('무오');
  });

  it('음력 1992-09-29 05:30은 임신년 경술월 계유일 을묘시', () => {
    const chart = computeChart({
      ...base,
      calendar: 'lunar',
      year: 1992,
      month: 9,
      day: 29,
      hour: 5,
      minute: 30,
      trueSolarTime: false,
    });
    expect(chart.pillars.map((p) => `${p.stem}${p.branch}`)).toEqual(['임신', '경술', '계유', '을묘']);
  });

  it('1990-05-15 07:05 서울 진태양시 보정 전후로 시주가 갈린다 (경진시 → 기묘시)', () => {
    const noCorrection = computeChart({ ...base, hour: 7, minute: 5, trueSolarTime: false });
    const corrected = computeChart({ ...base, hour: 7, minute: 5, trueSolarTime: true });
    expect(noCorrection.pillars[3].stem + noCorrection.pillars[3].branch).toBe('경진');
    expect(corrected.pillars[3].stem + corrected.pillars[3].branch).toBe('기묘');
    // 보정은 시주만 바꾸고 연·월·일은 그대로여야 한다.
    expect(corrected.pillars.slice(0, 3).map((p) => p.stem + p.branch)).toEqual(
      noCorrection.pillars.slice(0, 3).map((p) => p.stem + p.branch),
    );
  });

  it('2026-11-30은 병오년 기해월 무신일', () => {
    const chart = computeChart({ ...base, year: 2026, month: 11, day: 30, hour: 12, minute: 0 });
    expect(chart.pillars.slice(0, 3).map((p) => `${p.stem}${p.branch}`)).toEqual(['병오', '기해', '무신']);
    // 음력 표시도 함께 계산된다 (2026-11-30 = 음력 10/22)
    expect(chart.lunar).toMatchObject({ year: 2026, month: 10, day: 22 });
  });

  it('야자시 세 관법이 2024-03-10 23:30에서 실제로 갈린다', () => {
    const mk = (dayBoundary: BirthInput['dayBoundary']) =>
      computeChart({ ...base, year: 2024, month: 3, day: 10, hour: 23, minute: 30, dayBoundary, trueSolarTime: false });
    const midnight = mk('midnight');
    const jasi = mk('jasi');
    const split = mk('splitJasi');
    expect(midnight.pillars[2].stem + midnight.pillars[2].branch).toBe('계유');
    expect(midnight.pillars[3].stem + midnight.pillars[3].branch).toBe('임자');
    expect(jasi.pillars[2].stem + jasi.pillars[2].branch).toBe('갑술');
    expect(split.pillars[2].stem + split.pillars[2].branch).toBe('계유');
    expect(split.pillars[3].stem + split.pillars[3].branch).toBe('갑자');
  });

  it('대운은 1990-05-15 14:30 남성 기준 순행·대운수 7·임오 시작', () => {
    const chart = computeChart({ ...base, gender: 'male', hour: 14, minute: 30, trueSolarTime: false });
    expect(chart.luck).not.toBeNull();
    expect(chart.luck!.forward).toBe(true);
    expect(chart.luck!.startAge).toBe(7);
    expect(chart.luck!.pillars[0].korean).toBe('임오');
  });

  it('삼주 모드는 시주를 만들지 않고 6글자로 분포를 센다', () => {
    const chart = computeChart({ ...base, unknownTime: true });
    expect(chart.pillars).toHaveLength(3);
    expect(chart.hourPillar).toBeNull();
    expect(chart.totalChars).toBe(6);
    expect(chart.badges.some((b) => b.includes('삼주'))).toBe(true);
  });
});

describe('오행·십성·12운성·신살 규칙', () => {
  it('오행 분포의 합은 글자 수와 같다', () => {
    const chart = computeChart(base);
    const sum = Object.values(chart.elementCounts).reduce((a, b) => a + b, 0);
    expect(sum).toBe(chart.totalChars);
    expect(chart.totalChars).toBe(8);
  });

  it('지장간은 모든 지지에서 채워지고 십성이 붙는다', () => {
    const chart = computeChart(base);
    for (const p of chart.pillars) {
      expect(p.hidden.length).toBeGreaterThanOrEqual(2);
      for (const h of p.hidden) expect(h.tenGod).not.toBe('');
    }
  });

  it('12운성 — 갑목은 해에서 장생, 묘에서 제왕', () => {
    expect(twelveStage('갑', '해')).toBe('장생');
    expect(twelveStage('갑', '묘')).toBe('제왕');
    expect(twelveStage('을', '오')).toBe('장생');
    expect(twelveStage('신', '자')).toBe('장생');
  });

  it('신살 — 인오술 년지면 묘가 도화, 갑일간이면 축·미가 천을귀인', () => {
    expect(salOfBranch('묘', ['인'], '병')).toContain('도화');
    expect(salOfBranch('신', ['인'], '병')).toContain('역마');
    expect(salOfBranch('축', ['인'], '갑')).toContain('천을귀인');
    expect(salOfBranch('사', ['인'], '갑')).toContain('문창귀인');
  });

  it('지지 관계 — 자오충, 자축육합, 인사형', () => {
    expect(branchRelation('자', '오')?.type).toBe('충');
    expect(branchRelation('자', '축')?.type).toBe('육합');
    expect(branchRelation('인', '사')?.type).toBe('형');
    expect(branchRelation('자', '미')?.type).toBe('해');
  });

  it('명식 내부 관계를 기둥 라벨과 함께 돌려준다', () => {
    const chart = computeChart(base);
    const rels = internalRelations(chart.pillars);
    expect(Array.isArray(rels)).toBe(true);
    for (const r of rels) {
      expect(r.label).toContain(r.a);
      expect(['육합', '충', '형', '파', '해']).toContain(r.type);
    }
  });
});

describe('오늘의 운세', () => {
  it('같은 입력·같은 날짜면 항상 같은 결과 (난수 없음)', () => {
    const chart = computeChart(base);
    const date = { year: 2026, month: 11, day: 30, label: '2026년 11월 30일 월요일' };
    const a = computeDailyFortune(chart, date);
    const b = computeDailyFortune(chart, date);
    expect(a).toEqual(b);
    expect(a.score).toBeGreaterThanOrEqual(0);
    expect(a.score).toBeLessThanOrEqual(100);
    expect(a.basis).toHaveLength(3);
    expect(a.conclusion.length).toBeGreaterThan(0);
  });

  it('오늘 일진은 만세력으로 계산한다 (2026-11-30 = 무신일)', () => {
    const p = getDayPillar({ year: 2026, month: 11, day: 30, label: '' });
    expect(`${p.stem}${p.branch}`).toBe('무신');
    expect(p.hanja).toBe('戊申');
  });

  it('날짜가 바뀌면 운세도 달라진다', () => {
    const chart = computeChart(base);
    const d1 = computeDailyFortune(chart, { year: 2026, month: 11, day: 30, label: 'A' });
    const d2 = computeDailyFortune(chart, { year: 2026, month: 12, day: 1, label: 'B' });
    expect(d1.dayPillar.korean).not.toBe(d2.dayPillar.korean);
    expect(d1.evidence.length).toBeGreaterThan(2);
  });

  it('행운 색·방향과 근거가 함께 나온다', () => {
    const chart = computeChart(base);
    const f = computeDailyFortune(chart, { year: 2026, month: 11, day: 30, label: 'A' });
    expect(f.lucky.colors.length).toBeGreaterThan(0);
    expect(f.lucky.direction).toBeTruthy();
    expect(f.lucky.reason).toContain('일간');
    expect(f.advice.length).toBeGreaterThan(0);
  });
});

describe('입력 검증', () => {
  it('존재하지 않는 양력 날짜는 던진다', () => {
    expect(() => computeChart({ ...base, year: 2023, month: 2, day: 30 })).toThrow();
  });

  it('음력 윤달 입력이 양력으로 정상 변환된다', () => {
    const chart = computeChart({ ...base, calendar: 'lunar', isLeapMonth: true, year: 2020, month: 4, day: 15 });
    expect(chart.solar.year).toBe(2020);
    expect(chart.lunar.isLeapMonth).toBe(true);
  });
});
