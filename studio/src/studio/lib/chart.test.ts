import { describe, expect, it } from 'vitest';
import { computeChart, currentAge, type BirthInput } from '../lib/engine';
import { computeSummary } from '../lib/chart';
import { bannedIn } from '../lib/text-rules';
import type { CategoryId } from '../lib/types';

const base: BirthInput = {
  name: '', gender: 'female', calendar: 'solar', isLeapMonth: false,
  year: 1990, month: 5, day: 15, hour: 14, minute: 30, unknownTime: false,
  placeId: 'seoul', trueSolarTime: false, dayBoundary: 'midnight',
};

const CATS: CategoryId[] = ['love', 'family', 'work', 'money', 'newyear'];

describe('맞춤 사주 계산', () => {
  it('일주가 엔진 계산과 같다', () => {
    const chart = computeChart(base);
    const s = computeSummary(base, 'love');
    expect(s.dayPillar).toBe(`${chart.dayMaster}${chart.pillars[2].branch}일주`);
    expect(s.pillars).toHaveLength(4);
  });

  it('시각을 몰라도(삼주 모드) 계산된다', () => {
    const s = computeSummary({ ...base, unknownTime: true }, 'money');
    expect(s.pillars).toHaveLength(3);
    expect(s.dayPillar.length).toBeGreaterThan(1);
  });

  it('음력 입력도 계산된다', () => {
    const s = computeSummary({ ...base, calendar: 'lunar', isLeapMonth: false }, 'family');
    expect(s.dayPillar).toMatch(/[가-힣]{2}일주/);
  });

  it('카테고리마다 문장 3개가 나오고 금지어가 없다', () => {
    for (const c of CATS) {
      const s = computeSummary(base, c);
      expect(s.lines).toHaveLength(3);
      for (const line of s.lines) {
        expect(line.length).toBeGreaterThan(15);
        expect(bannedIn(line), line).toEqual([]);
        expect(line.trim().endsWith('요.'), line).toBe(true);
      }
    }
  });

  it('오행 합계가 글자 수와 같다', () => {
    const chart = computeChart(base);
    const s = computeSummary(base, 'love');
    const sum = s.elementLine.split(' · ').reduce((n, part) => n + Number(part.split(' ')[1]), 0);
    expect(sum).toBe(chart.totalChars);
  });

  it('사람이 다르면 문장도 달라진다', () => {
    const a = computeSummary({ ...base, year: 1990, month: 5, day: 15 }, 'love');
    const b = computeSummary({ ...base, year: 1985, month: 11, day: 3, hour: 6 }, 'love');
    const c = computeSummary({ ...base, year: 1996, month: 2, day: 27, hour: 9 }, 'love');
    const joined = new Set([a.lines.join('|'), b.lines.join('|'), c.lines.join('|')]);
    expect(joined.size).toBe(3);
  });

  it('대운 나이는 만 나이 기준으로 잡힌다', () => {
    const chart = computeChart(base);
    const age = currentAge(chart.solar, new Date('2026-12-01T00:00:00+09:00'));
    expect(age).toBe(36);
    const s = computeSummary(base, 'work', new Date('2026-12-01T00:00:00+09:00'));
    expect(s.luckLine).toMatch(/대운/);
  });
});
